import assert from "node:assert/strict";
import test from "node:test";
import { adminBusinessCategoryWriteSchema, adminBusinessReviewSchema } from "./admin-businesses.dto.js";

test("reject and suspend decisions require a reason", () => {
  assert.equal(adminBusinessReviewSchema.safeParse({ status: "rejected" }).success, false);
  assert.equal(adminBusinessReviewSchema.safeParse({ status: "suspended", reason: " " }).success, false);
  assert.equal(adminBusinessReviewSchema.safeParse({ status: "rejected", reason: "Missing required details" }).success, true);
});

test("approval and restoration may include an optional reviewer note", () => {
  assert.equal(adminBusinessReviewSchema.safeParse({ status: "approved" }).success, true);
  assert.equal(adminBusinessReviewSchema.safeParse({ status: "approved", reason: "Verified" }).success, true);
});

test("business category names are required, trimmed and length limited", () => {
  assert.equal(adminBusinessCategoryWriteSchema.safeParse({ name: "  Food  " }).success, true);
  assert.equal(adminBusinessCategoryWriteSchema.safeParse({ name: " " }).success, false);
  assert.equal(adminBusinessCategoryWriteSchema.safeParse({ name: "a".repeat(151) }).success, false);
  assert.equal(adminBusinessCategoryWriteSchema.safeParse({ name: "Food", unexpected: true }).success, false);
});
