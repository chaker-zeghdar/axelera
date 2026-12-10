/** Pro plan prices and the maths the pricing section shows. Amounts in Algerian dinars. */

export const PRO_MONTHLY_DA = 4990;
export const PRO_YEARLY_DA = 55_000;
/** AI operations included in Pro each month. */
export const PRO_AI_OPERATIONS = 100;

export const BILLINGS = ["monthly", "yearly"] as const;
export type Billing = (typeof BILLINGS)[number];

export const PLANS = ["free", "pro"] as const;
export type PlanId = (typeof PLANS)[number];

/** What paying monthly for a year costs minus the yearly price: 12 × 4,990 − 55,000 = 4,880. */
export function yearlySaving(monthly = PRO_MONTHLY_DA, yearly = PRO_YEARLY_DA): number {
  return monthly * 12 - yearly;
}

/** The yearly price spread over 12 months, rounded down to the dinar: 55,000 / 12 → 4,583. */
export function monthlyEquivalent(yearly = PRO_YEARLY_DA): number {
  return Math.floor(yearly / 12);
}

const daFormat = new Intl.NumberFormat("fr-DZ", { maximumFractionDigits: 0 });

/** 4990 → "4 990 DA" (French grouping, as used in Algeria). */
export function formatPriceDa(value: number): string {
  return `${daFormat.format(Math.round(value))} DA`;
}

/** Where a plan's button sends the visitor. The plan itself is never stored from the browser. */
export function signupHref(plan: PlanId, billing: Billing): string {
  return plan === "free" ? "/signup?plan=free" : `/signup?plan=pro&billing=${billing}`;
}
