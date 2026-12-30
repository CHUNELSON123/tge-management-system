import test from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import type { Request, Response, NextFunction } from "express";
import { prisma } from "database";
import { LoginUseCase } from "./application/use-cases/login.usecase.js";
import { PrismaUserRepository } from "./infrastructure/repositories/prisma-user.repository.js";
import { JwtService } from "../../common/services/jwt.service.js";
import { authenticate } from "../../common/middleware/authenticate.middleware.js";
import { requirePermission } from "../../common/middleware/require-role.middleware.js";

type Middleware = (req: Request, res: Response, next: NextFunction) => unknown;

function runMiddleware(middleware: Middleware, request: Partial<Request> = {}) {
  let statusCode = 200;
  let responseBody: unknown;
  let nextCalled = false;
  const req = {
    headers: {},
    ...request,
  } as Request;
  const res = {
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(body: unknown) {
      responseBody = body;
      return this;
    },
  } as unknown as Response;
  const next: NextFunction = () => {
    nextCalled = true;
  };
  middleware(req, res, next);
  return { statusCode, responseBody, nextCalled, request: req };
}

test("seeded System Administrator, Mentor and Member accounts enforce server-side role permissions", async () => {
  dotenv.config({ path: resolve(process.cwd(), ".env") });
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is required by the authentication integration test.");

  const suffix = randomUUID();
  const password = "Role-test-password-2026!";
  const passwordHash = await bcrypt.hash(password, 4);
  const roleNames = ["System Administrator", "Mentor", "Member"] as const;
  const roles = await prisma.role.findMany({ where: { name: { in: [...roleNames] } }, select: { id: true, name: true } });
  assert.equal(roles.length, 3, "Seed roles before running role authorization tests.");
  const roleByName = new Map(roles.map((role) => [role.name, role]));
  const permissionCodes = ["users.manage", "roles.manage", "mentorship.manage", "profile.manage"];
  const permissions = await prisma.permission.findMany({ where: { code: { in: permissionCodes } }, select: { id: true, code: true } });
  assert.equal(permissions.length, permissionCodes.length, "Seed permissions before running role authorization tests.");

  const accounts = await Promise.all(roleNames.map(async (roleName) => {
    const role = roleByName.get(roleName);
    assert.ok(role);
    const user = await prisma.user.create({
      data: {
        roleId: role.id,
        email: `role-qa-${roleName.toLowerCase().replace(/[^a-z]+/g, "-")}-${suffix}@example.test`,
        passwordHash,
        firstName: "Automated",
        lastName: roleName.replace(/[^a-z]/gi, ""),
        status: "ACTIVE",
        emailVerifiedAt: new Date(),
      },
    });
    return { roleName, user };
  }));

  const repository = new PrismaUserRepository();
  const login = new LoginUseCase(repository, new JwtService());

  try {
    const principals = new Map<string, { userId: string; token: string }>();
    for (const { roleName, user } of accounts) {
      const result = await login.execute({ email: user.email, password });
      assert.ok(result.accessToken, `${roleName} test account should receive an access token.`);
      principals.set(roleName, { userId: user.id, token: result.accessToken });
    }

    const authorizationMiddleware = (permission: string): Middleware[] => [
      authenticate,
      requirePermission(permission),
    ];
    const check = (roleName: string, permission: string, expected: number) => {
      const principal = principals.get(roleName);
      assert.ok(principal);
      // Authentication is exercised using a token issued by the real login use case.
      // The middleware's request user is populated by authenticate from that JWT.
      const authResult = runMiddleware(authenticate, {
        headers: { authorization: `Bearer ${principal.token}` },
      });
      assert.equal(authResult.nextCalled, true, `${roleName} should authenticate.`);
      const permissionResult = runMiddleware(requirePermission(permission), {
        user: (authResult.request as Request & { user?: unknown }).user,
      });
      assert.equal(permissionResult.statusCode, expected, `${roleName} access to ${permission} should return HTTP ${expected}.`);
      if (expected === 200) assert.equal(permissionResult.nextCalled, true);
    };

    check("System Administrator", "users.manage", 200);
    check("System Administrator", "roles.manage", 200);
    check("System Administrator", "mentorship.manage", 200);
    check("System Administrator", "profile.manage", 403);

    check("Mentor", "users.manage", 403);
    check("Mentor", "roles.manage", 403);
    check("Mentor", "mentorship.manage", 200);
    check("Mentor", "profile.manage", 403);

    check("Member", "users.manage", 403);
    check("Member", "roles.manage", 403);
    check("Member", "mentorship.manage", 403);
    check("Member", "profile.manage", 200);

    const anonymous = runMiddleware(authenticate);
    assert.equal(anonymous.statusCode, 401);
  } finally {
    const userIds = accounts.map(({ user }) => user.id);
    await prisma.auditLog.deleteMany({ where: { actorUserId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  }
});
