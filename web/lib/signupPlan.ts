import { BILLINGS, PLANS, type Billing, type PlanId } from "./pricing";

export interface SignupPlan {
  plan: PlanId;
  /** Only for Pro; null when missing or unknown. */
  billing: Billing | null;
}

const isPlan = (v: string | null): v is PlanId => PLANS.some((p) => p === v);
const isBilling = (v: string | null): v is Billing => BILLINGS.some((b) => b === v);

/**
 * Reads `?plan=free` or `?plan=pro&billing=monthly|yearly` from the sign-up URL.
 * Unknown values are ignored (null). This only picks the line shown above the form:
 * the plan is never stored from the browser (profiles.plan stays "beta").
 */
export function parseSignupPlan(params: Pick<URLSearchParams, "get">): SignupPlan | null {
  const plan = params.get("plan");
  if (!isPlan(plan)) return null;
  if (plan === "free") return { plan, billing: null };
  const billing = params.get("billing");
  return { plan, billing: isBilling(billing) ? billing : null };
}
