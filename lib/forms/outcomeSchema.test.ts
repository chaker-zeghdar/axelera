import { describe, expect, it } from "vitest";
import { fr } from "@/messages/fr";
import {
  deliveredRatePreview,
  emptyOutcomeValues,
  lastSevenDays,
  outcomeSchema,
  outcomeValuesFromLog,
  type OutcomeFormValues,
} from "./outcomeSchema";

const v = fr.outcome.validation;
const schema = outcomeSchema(v);

const valid: OutcomeFormValues = {
  ...emptyOutcomeValues("p-1", 16, new Date(2026, 11, 10)),
  orders_total: "100",
  delivered: "77",
  returned: "15",
};

/** The first message for a field, or undefined when it passes. */
function errorFor(values: Partial<OutcomeFormValues>, field: string) {
  const result = schema.safeParse({ ...valid, ...values });
  return result.error?.issues.find((i) => i.path.join(".") === field)?.message;
}

describe("outcome form schema (mirrors outcome_logs checks)", () => {
  it("parses text into the insert shape, empty optionals as null", () => {
    const parsed = schema.parse({ ...valid, sell_price_da: "3 900", channel: "tiktok" });
    expect(parsed).toEqual({
      product_id: "p-1",
      wilaya_id: 16,
      period_start: "2026-12-04",
      period_end: "2026-12-10",
      orders_total: 100,
      delivered: 77,
      returned: 15,
      sell_price_da: 3900,
      buy_price_da: null,
      ad_spend_da: null,
      delivery_fee_da: null,
      return_fee_da: null,
      channel: "tiktok",
    });
  });

  it("treats empty delivered / returned as 0 and an empty channel as null", () => {
    const parsed = schema.parse({ ...valid, delivered: "", returned: "" });
    expect(parsed.delivered).toBe(0);
    expect(parsed.returned).toBe(0);
    expect(parsed.channel).toBeNull();
  });

  it("requires orders_total > 0", () => {
    expect(errorFor({ orders_total: "" }, "orders_total")).toBe(v.ordersRequired);
    expect(errorFor({ orders_total: "0" }, "orders_total")).toBe(v.ordersPositive);
  });

  it("rejects negatives and decimals on every count and amount", () => {
    for (const field of ["orders_total", "delivered", "returned", "sell_price_da", "ad_spend_da"]) {
      expect(errorFor({ [field]: "-5" }, field)).toBe(v.notNegative);
      expect(errorFor({ [field]: "2.5" }, field)).toBe(v.wholeNumber);
    }
  });

  it("rejects delivered + returned > orders_total, on the returned field", () => {
    expect(errorFor({ delivered: "90", returned: "11" }, "returned")).toBe(v.tooMany);
    expect(errorFor({ delivered: "90", returned: "10" }, "returned")).toBeUndefined();
  });

  it("rejects an end date before the start, on the end field", () => {
    expect(errorFor({ period_start: "2026-12-10", period_end: "2026-12-09" }, "period_end")).toBe(
      v.endBeforeStart,
    );
    expect(errorFor({ period_start: "2026-12-10", period_end: "2026-12-10" }, "period_end")).toBe(
      undefined,
    );
  });

  it("requires a product, a wilaya and dates", () => {
    expect(errorFor({ product_id: "" }, "product_id")).toBe(v.productRequired);
    expect(errorFor({ wilaya_id: null }, "wilaya_id")).toBe(v.wilayaRequired);
    expect(errorFor({ period_start: "" }, "period_start")).toBe(v.dateRequired);
  });
});

describe("outcome form helpers", () => {
  it("round-trips an existing log through the form for Edit", () => {
    const log = {
      id: 9,
      user_id: "u",
      product_id: "p-1",
      wilaya_id: 31,
      period_start: "2026-11-01",
      period_end: "2026-11-07",
      orders_total: 40,
      delivered: 31,
      returned: 6,
      sell_price_da: 3900,
      buy_price_da: null,
      ad_spend_da: 12000,
      delivery_fee_da: null,
      return_fee_da: null,
      channel: "facebook" as const,
      is_demo: true,
      created_at: "2026-11-08T10:00:00Z",
    };
    const values = outcomeValuesFromLog(log);
    expect(values.orders_total).toBe("40");
    expect(values.buy_price_da).toBe("");
    const { id: _id, user_id: _u, is_demo: _d, created_at: _c, ...input } = log;
    expect(schema.parse(values)).toEqual(input);
  });

  it("defaults to the last 7 days, today included", () => {
    expect(lastSevenDays(new Date(2026, 0, 3))).toEqual({ start: "2025-12-28", end: "2026-01-03" });
  });

  it("previews the delivered rate only when it makes sense", () => {
    expect(deliveredRatePreview("100", "77")).toBeCloseTo(0.77);
    expect(deliveredRatePreview("1 000", "500")).toBeCloseTo(0.5);
    expect(deliveredRatePreview("", "5")).toBeNull();
    expect(deliveredRatePreview("10", "")).toBeNull();
    expect(deliveredRatePreview("0", "0")).toBeNull();
    expect(deliveredRatePreview("10", "11")).toBeNull();
    expect(deliveredRatePreview("10", "-1")).toBeNull();
  });
});
