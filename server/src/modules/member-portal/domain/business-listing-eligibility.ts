export const ANNUAL_MEMBERSHIP_FEE_MINOR = 25_000;

export interface AnnualMembershipCharge {
  amountMinor: number;
  currency: string;
  periodKey: string;
  feeCategory: string;
  payments: Array<{ kind: string; status: string; amountMinor: number; voidedAt: Date | null }>;
}

export function hasPaidAnnualMembershipFee(charges: AnnualMembershipCharge[], year: number): { paid: boolean; currency: string | null } {
  const periodKey = String(year);
  const charge = charges.find((item) => {
    if (item.feeCategory !== "membership" || item.amountMinor !== ANNUAL_MEMBERSHIP_FEE_MINOR || item.periodKey !== periodKey) return false;
    const paidMinor = item.payments.filter((payment) => payment.kind === "manual" && payment.status === "confirmed" && !payment.voidedAt).reduce((sum, payment) => sum + payment.amountMinor, 0);
    return paidMinor >= item.amountMinor;
  });
  return { paid: !!charge, currency: charge?.currency ?? null };
}

export function canSubmitBusinessListing(membershipStatus: string | null, charges: AnnualMembershipCharge[], year: number) {
  const fee = hasPaidAnnualMembershipFee(charges, year);
  return { eligible: membershipStatus?.toLowerCase() === "active" && fee.paid, annualFeePaid: fee.paid, feeCurrency: fee.currency };
}
