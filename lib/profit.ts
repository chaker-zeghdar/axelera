/**
 * Cash-on-delivery profit maths for the landing-page calculator.
 *
 * Assumption: refused parcels come back and the stock is resold, so the buy
 * price only counts on delivered units. Ad cost is paid on every order;
 * delivery fee on every delivered order; return fee on every refused order.
 */

export interface ProfitInputs {
  /** Cost of one unit, DA. */
  buyPrice: number;
  /** Price the buyer pays at the door, DA. */
  sellPrice: number;
  /** Ad spend per order (confirmed order, delivered or not), DA. */
  adCostPerOrder: number;
  /** Delivery fee per delivered parcel, DA. */
  deliveryFee: number;
  /** Share of orders refused at the door, 0–1. */
  refusalRate: number;
  /** Fee per refused (returned) parcel, DA. */
  returnFee: number;
}

export interface ProfitResult {
  orders: number;
  delivered: number;
  revenue: number;
  costs: number;
  /** Profit for `orders` orders after refusals. */
  profit: number;
  /** Total profit spread over delivered orders (NaN-safe: 0 when nothing is delivered). */
  profitPerDelivered: number;
  /** Refusal rate (0–1) at which profit is exactly zero, clamped to 0–1. */
  breakEvenRefusalRate: number;
}

export type Verdict = "good" | "thin" | "loss";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Replaces non-finite or negative inputs with 0 and clamps the refusal rate to 0–1. */
export function sanitize(inputs: ProfitInputs): ProfitInputs {
  const safe = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
  return {
    buyPrice: safe(inputs.buyPrice),
    sellPrice: safe(inputs.sellPrice),
    adCostPerOrder: safe(inputs.adCostPerOrder),
    deliveryFee: safe(inputs.deliveryFee),
    refusalRate: clamp(Number.isFinite(inputs.refusalRate) ? inputs.refusalRate : 0, 0, 1),
    returnFee: safe(inputs.returnFee),
  };
}

/**
 * Break-even refusal rate r where profit = 0:
 *   (1 − r)(S − B − D) − A − r·R = 0  ⇒  r = (S − B − D − A) / (S − B − D + R)
 * Clamped to 0–1. Returns 0 when the product loses money even with no refusals.
 */
export function breakEvenRefusalRate(i: ProfitInputs): number {
  const unitMargin = i.sellPrice - i.buyPrice - i.deliveryFee;
  const numerator = unitMargin - i.adCostPerOrder;
  const denominator = unitMargin + i.returnFee;
  if (numerator <= 0) return 0;
  if (denominator <= 0) return 0;
  return clamp(numerator / denominator, 0, 1);
}

export function computeProfit(raw: ProfitInputs, orders = 100): ProfitResult {
  const i = sanitize(raw);
  const delivered = orders * (1 - i.refusalRate);
  const refused = orders - delivered;
  const revenue = delivered * i.sellPrice;
  const costs =
    delivered * (i.buyPrice + i.deliveryFee) + orders * i.adCostPerOrder + refused * i.returnFee;
  const profit = revenue - costs;
  return {
    orders,
    delivered,
    revenue,
    costs,
    profit,
    profitPerDelivered: delivered > 0 ? profit / delivered : 0,
    breakEvenRefusalRate: breakEvenRefusalRate(i),
  };
}

/**
 * Verdict for the calculator chip:
 * - loss: profit ≤ 0 at the current refusal rate
 * - thin: profit per delivered order under 10% of the selling price
 * - good: otherwise
 */
export function verdictFor(result: ProfitResult, sellPrice: number): Verdict {
  if (result.profit <= 0) return "loss";
  if (result.profitPerDelivered < 0.1 * sellPrice) return "thin";
  return "good";
}
