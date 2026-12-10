import { describe, expect, it } from "vitest";
import type { OutcomeLog } from "@/lib/types";
import { ordersByWilaya, outcomeTotals, weekStart, weeklyDeliveredRate } from "./outcomeStats";

const log = (over: Partial<OutcomeLog>) =>
  ({
    wilaya_id: 16,
    period_start: "2026-12-01",
    period_end: "2026-12-07",
    orders_total: 10,
    delivered: 8,
    returned: 2,
    ...over,
  }) as OutcomeLog;

describe("outcome stats", () => {
  it("totals logs, with no rate when there are no orders", () => {
    expect(outcomeTotals([])).toEqual({ orders: 0, delivered: 0, returned: 0, rate: null });
    const totals = outcomeTotals([log({}), log({ orders_total: 30, delivered: 22, returned: 5 })]);
    expect(totals).toMatchObject({ orders: 40, delivered: 30, returned: 7 });
    expect(totals.rate).toBeCloseTo(0.75);
  });

  it("finds the Monday of a week", () => {
    expect(weekStart("2026-12-10")).toBe("2026-12-07"); // Thursday
    expect(weekStart("2026-12-07")).toBe("2026-12-07"); // Monday
    expect(weekStart("2026-12-13")).toBe("2026-12-07"); // Sunday
    expect(weekStart("2027-01-01")).toBe("2026-12-28");
  });

  it("groups by the week the period ends, oldest first, skipping empty weeks", () => {
    const points = weeklyDeliveredRate([
      log({ period_end: "2026-12-09", orders_total: 10, delivered: 9 }),
      log({ period_end: "2026-12-10", orders_total: 10, delivered: 5 }),
      log({ period_end: "2026-11-20", orders_total: 4, delivered: 3 }),
    ]);
    expect(points.map((p) => p.week)).toEqual(["2026-11-16", "2026-12-07"]);
    expect(points[1]).toMatchObject({ orders: 20, delivered: 14 });
    expect(points[1].rate).toBeCloseTo(0.7);
  });

  it("keeps only the latest weeks", () => {
    const logs = ["2026-10-01", "2026-11-01", "2026-12-01"].map((d) => log({ period_end: d }));
    expect(weeklyDeliveredRate(logs, 2).map((p) => p.week)).toEqual(["2026-10-26", "2026-11-30"]);
  });

  it("sums orders per wilaya, most first", () => {
    const rows = ordersByWilaya([
      log({ wilaya_id: 31, orders_total: 5, delivered: 4 }),
      log({ wilaya_id: 16, orders_total: 20, delivered: 15 }),
      log({ wilaya_id: 31, orders_total: 25, delivered: 20 }),
    ]);
    expect(rows.map((r) => [r.wilayaId, r.orders])).toEqual([
      [31, 30],
      [16, 20],
    ]);
    expect(rows[0].rate).toBeCloseTo(0.8);
  });
});
