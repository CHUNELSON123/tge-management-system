import test from "node:test";
import assert from "node:assert/strict";
import { PrismaPublicBusinessesRepository, safePublicBusinessWebsite } from "./prisma-public-businesses.repository.js";

const year = new Date().getUTCFullYear();
const paidMember = {
  id: "m1", membershipStatus: "active", user: { status: "ACTIVE", deletedAt: null },
  charges: [{ amountMinor: 25_000, currency: "CAD", periodKey: String(year), fee: { category: "membership" }, payments: [{ kind: "provider", status: "confirmed", amountMinor: 25_000, voidedAt: null }] }],
};
const record = {
  id: "b1", slug: "green-business", name: "Green Business", nameFr: "Entreprise verte",
  description: "Description", descriptionFr: "Description FR", city: "Quebec City", country: "Canada", cityFr: "Québec", countryFr: "Canada",
  coOwnerName: null, coOwnerMember: null, businessStage: "operating", socialLinks: [{ platform: "LinkedIn", url: "https://example.org/profile" }],
  ownerNamePublic: true, descriptionPublic: true, addressPublic: true, socialLinksPublic: true, websiteUrlPublic: true, emailPublic: true, phonePublic: true,
  member: { user: { firstName: "Owner", lastName: "Name" } },
  categories: [{ category: { id: "c1", name: "Food", nameFr: "Alimentation" } }],
  websiteUrl: "https://example.org", email: "owner@example.org", phone: "+1 555 555 5555",
};

function makeDatabase(overrides: Record<string, unknown> = {}) {
  const visits: Array<Record<string, unknown>> = [];
  return {
    visits,
    member: { findMany: async () => [paidMember] },
    businessDirectoryVisit: { create: async ({ data }: { data: Record<string, unknown> }) => { visits.push(data); return data; } },
    business: {
      findMany: async () => [record],
      findFirst: async () => record,
      count: async () => 1,
    },
    businessCategory: {
      findMany: async () => [{ id: "c1", name: "Food", nameFr: "Alimentation", _count: { businesses: 1 } }],
    },
    $transaction: async (queries: Promise<unknown>[]) => Promise.all(queries),
    ...overrides,
  } as never;
}

test("public directory counts anonymous directory visits and localizes approved member listings", async () => {
  let listArgs: Record<string, unknown> | undefined;
  let countArgs: Record<string, unknown> | undefined;
  const database = makeDatabase({
    business: {
      findMany: async (args: Record<string, unknown>) => { listArgs = args; return [record]; },
      findFirst: async () => record,
      count: async (args: Record<string, unknown>) => { countArgs = args; return 1; },
    },
  });
  const repository = new PrismaPublicBusinessesRepository(database);
  const page = await repository.listApprovedBusinesses({ q: "green", categoryId: "c1", locale: "fr", page: 1, pageSize: 12 });
  assert.equal(page.total, 1);
  assert.equal(page.items[0].name, "Entreprise verte");
  assert.equal(page.items[0].description, "Description FR");
  assert.equal(page.items[0].address, "Québec, Canada");
  assert.deepEqual(page.items[0].categories, [{ id: "c1", name: "Alimentation" }]);
  assert.deepEqual(listArgs?.where, countArgs?.where);
  assert.deepEqual(listArgs?.skip, 0);
  assert.equal(JSON.stringify(listArgs?.select).includes("member"), true);
  assert.equal(JSON.stringify(listArgs?.where).includes("publicationStatus"), true);
  assert.equal((database as unknown as { visits: unknown[] }).visits.length, 1);
});

test("public categories only count businesses whose owners have a current paid membership", async () => {
  const repository = new PrismaPublicBusinessesRepository(makeDatabase() as never);
  const categories = await repository.listPublicCategories("fr");
  assert.deepEqual(categories, [{ id: "c1", name: "Alimentation", count: 1 }]);
});

test("business details hide direct contact fields, use city and country, and record a profile visit", async () => {
  const database = makeDatabase() as unknown as { visits: Array<Record<string, unknown>> };
  const repository = new PrismaPublicBusinessesRepository(database as never);
  const detail = await repository.findApprovedBusinessBySlug(record.slug, "en");
  assert.equal(detail?.address, "Quebec City, Canada");
  assert.equal(detail?.email, null);
  assert.equal(detail?.phone, null);
  assert.equal(detail?.websiteUrl, "https://example.org/");
  assert.deepEqual(database.visits, [{ businessId: record.id, visitType: "profile" }]);
});

test("expired membership hides its approved business profile", async () => {
  const database = makeDatabase({
    member: { findMany: async () => [{ ...paidMember, membershipStatus: "expired" }] },
    business: { findFirst: async () => null },
  });
  const result = await new PrismaPublicBusinessesRepository(database as never).findApprovedBusinessBySlug(record.slug, "en");
  assert.equal(result, null);
});


test("suspended or deleted owner accounts cannot expose approved businesses", async () => {
  for (const user of [
    { status: "SUSPENDED", deletedAt: null },
    { status: "DEACTIVATED", deletedAt: null },
    { status: "ACTIVE", deletedAt: new Date() },
  ]) {
    const database = makeDatabase({
      member: { findMany: async () => [{ ...paidMember, user }] },
      business: { findFirst: async () => null },
    });
    const result = await new PrismaPublicBusinessesRepository(database as never).findApprovedBusinessBySlug(record.slug, "en");
    assert.equal(result, null);
  }
});

test("unsafe public website destinations are removed", () => {
  assert.equal(safePublicBusinessWebsite("https://example.org/path"), "https://example.org/path");
  assert.equal(safePublicBusinessWebsite("https://user:password@example.org/"), null);
  assert.equal(safePublicBusinessWebsite("http://example.org/"), null);
});
