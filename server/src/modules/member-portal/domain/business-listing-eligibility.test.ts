import assert from "node:assert/strict";
import test from "node:test";
import { canSubmitBusinessListing, hasPaidAnnualMembershipFee } from "./business-listing-eligibility.js";

const paidCharge = { amountMinor: 25_000, currency: "CAD", periodKey: "2026", feeCategory: "membership", payments: [{ kind: "manual", status: "confirmed", amountMinor: 25_000, voidedAt: null }] };

test("requires an active membership and a fully paid current-year annual fee", () => {
  assert.equal(canSubmitBusinessListing("active", [paidCharge], 2026).eligible, true);
  assert.equal(canSubmitBusinessListing("pending", [paidCharge], 2026).eligible, false);
  assert.equal(canSubmitBusinessListing("active", [{ ...paidCharge, periodKey: "2025" }], 2026).eligible, false);
  assert.equal(canSubmitBusinessListing("active", [{ ...paidCharge, payments: [{ ...paidCharge.payments[0], amountMinor: 24_999 }] }], 2026).eligible, false);
});

test("simulated, failed, and voided records do not pay the annual fee", () => {
  for (const payment of [
    { kind: "simulation", status: "confirmed", amountMinor: 25_000, voidedAt: null },
    { kind: "manual", status: "failed", amountMinor: 25_000, voidedAt: null },
    { kind: "manual", status: "confirmed", amountMinor: 25_000, voidedAt: new Date() },
  ]) assert.equal(hasPaidAnnualMembershipFee([{ ...paidCharge, payments: [payment] }], 2026).paid, false);
});
