import { describe, expect, it } from "vitest";
import {
  breakEvenRefusalRate,
  computeProfit,
  sanitize,
  verdictFor,
  type ProfitInputs,
} from "./profit";

const base: ProfitInputs = {
  buyPrice: 1900,
  sellPrice: 3900,
  adCostPerOrder: 450,
  deliveryFee: 450,
  refusalRate: 0.2,
  returnFee: 250,
};

describe("computeProfit", () => {
  it("follows the documented formula for 100 orders", () => {
    const r = computeProfit(base);
    // delivered = 100 × 0.8 = 80
    expect(r.delivered).toBe(80);
    // revenue = 80 × 3900
    expect(r.revenue).toBe(312_000);
    // costs = 80 × (1900 + 450) + 100 × 450 + 20 × 250 = 188000 + 45000 + 5000
    expect(r.costs).toBe(238_000);
    expect(r.profit).toBe(74_000);
    expect(r.profitPerDelivered).toBe(925);
  });

  it("with no refusals, profit is the plain unit margin minus ads", () => {
    const r = computeProfit({ ...base, refusalRate: 0 });
    expect(r.profit).toBe(100 * (3900 - 1900 - 450 - 450));
  });

  it("when everything is refused, you pay ads and return fees only", () => {
    const r = computeProfit({ ...base, refusalRate: 1 });
    expect(r.delivered).toBe(0);
    expect(r.profit).toBe(-(100 * 450 + 100 * 250));
    expect(r.profitPerDelivered).toBe(0);
  });

  it("supports a custom order count", () => {
    expect(computeProfit(base, 10).profit).toBeCloseTo(7_400);
  });
});

describe("breakEvenRefusalRate", () => {
  it("is the refusal rate where profit is zero", () => {
    const r = breakEvenRefusalRate(base);
    // (3900 − 1900 − 450 − 450) / (3900 − 1900 − 450 + 250) = 1100 / 1800
    expect(r).toBeCloseTo(1100 / 1800, 10);
    expect(computeProfit({ ...base, refusalRate: r }).profit).toBeCloseTo(0, 6);
  });

  it("is 0 when the product loses money even with no refusals", () => {
    expect(breakEvenRefusalRate({ ...base, sellPrice: 2500 })).toBe(0);
  });

  it("is clamped to 1 at most", () => {
    const r = breakEvenRefusalRate({ ...base, adCostPerOrder: 0, returnFee: 0 });
    expect(r).toBe(1);
  });
});

describe("sanitize", () => {
  it("replaces bad numbers and clamps the refusal rate", () => {
    const s = sanitize({ ...base, buyPrice: Number.NaN, returnFee: -5, refusalRate: 1.7 });
    expect(s.buyPrice).toBe(0);
    expect(s.returnFee).toBe(0);
    expect(s.refusalRate).toBe(1);
  });
});

describe("verdictFor", () => {
  it("flags a loss", () => {
    const r = computeProfit({ ...base, refusalRate: 0.7 });
    expect(verdictFor(r, base.sellPrice)).toBe("loss");
  });

  it("flags a thin margin under 10% of the selling price", () => {
    const r = computeProfit({ ...base, adCostPerOrder: 1000 });
    expect(r.profit).toBeGreaterThan(0);
    expect(verdictFor(r, base.sellPrice)).toBe("thin");
  });

  it("says worth testing otherwise", () => {
    expect(verdictFor(computeProfit(base), base.sellPrice)).toBe("good");
  });
});
