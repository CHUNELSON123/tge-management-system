import test from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import express from "express";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { once } from "node:events";
import { resolve } from "node:path";
import { prisma } from "database";
import { LoginUseCase } from "./application/use-cases/login.usecase.js";
import { PrismaUserRepository } from "./infrastructure/repositories/prisma-user.repository.js";
import { JwtService } from "../../common/services/jwt.service.js";
import { authenticate } from "../../common/middleware/authenticate.middleware.js";
import { requirePermission } from "../../common/middleware/require-role.middleware.js";
import { createAuthRouter } from "./presentation/controllers/auth.controller.js";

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

  const app = express();
  app.use(express.json());
  app.use("/auth", createAuthRouter(new LoginUseCase(new PrismaUserRepository(), new JwtService()), { sendEmail: async () => undefined } as never));
  app.get("/protected/users", authenticate, requirePermission("users.manage"), (_req, res) => res.status(200).json({ allowed: true }));
  app.get("/protected/roles", authenticate, requirePermission("roles.manage"), (_req, res) => res.status(200).json({ allowed: true }));
  app.get("/protected/mentorship", authenticate, requirePermission("mentorship.manage"), (_req, res) => res.status(200).json({ allowed: true }));
  app.get("/protected/profile", authenticate, requirePermission("profile.manage"), (_req, res) => res.status(200).json({ allowed: true }));

  const server = createServer(app);
  server.listen(0);
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Test server did not bind.");
  const base = `http://127.0.0.1:${address.port}`;

  try {
    const tokens = new Map<string, string>();
    for (const { roleName, user } of accounts) {
      const response = await fetch(`${base}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user.email, password }),
      });
      assert.equal(response.status, 200, `${roleName} test account should be able to sign in.`);
      const body = await response.json() as { data: { accessToken: string } };
      assert.ok(body.data.accessToken);
      tokens.set(roleName, body.data.accessToken);
    }

    const check = async (roleName: string, path: string, expected: number) => {
      const response = await fetch(`${base}${path}`, {
        headers: { Authorization: `Bearer ${tokens.get(roleName)}` },
      });
      assert.equal(response.status, expected, `${roleName} access to ${path} should return HTTP ${expected}.`);
    };

    await check("System Administrator", "/protected/users", 200);
    await check("System Administrator", "/protected/roles", 200);
    await check("System Administrator", "/protected/mentorship", 200);
    await check("System Administrator", "/protected/profile", 403);

    await check("Mentor", "/protected/users", 403);
    await check("Mentor", "/protected/roles", 403);
    await check("Mentor", "/protected/mentorship", 200);
    await check("Mentor", "/protected/profile", 403);

    await check("Member", "/protected/users", 403);
    await check("Member", "/protected/roles", 403);
    await check("Member", "/protected/mentorship", 403);
    await check("Member", "/protected/profile", 200);

    const anonymous = await fetch(`${base}/protected/users`);
    assert.equal(anonymous.status, 401);
  } finally {
    server.close();
    const userIds = accounts.map(({ user }) => user.id);
    await prisma.auditLog.deleteMany({ where: { actorUserId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  }
});
