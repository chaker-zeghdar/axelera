import { describe, expect, it } from "vitest";
import type { KeptSupplier } from "@/lib/data/sourcing";
import type { LocalSupplierPriceWithSupplier, OutcomeLog, SupplierOffer } from "@/lib/types";
import { median, PROFIT_FALLBACK, profitDefaults, type ProfitDefaultsInput } from "./productProfit";

const base: ProfitDefaultsInput = {
  kept: [],
  localPrices: [],
  logs: [],
  wilayaDeliveryFee: null,
  scoreDeliveredRate: null,
  usdToDzd: null,
};

const kept = (over: Partial<KeptSupplier>): KeptSupplier => ({
  id: "k",
  user_id: "u",
  product_id: "p",
  supplier_offer_id: null,
  local_supplier_id: null,
  is_preferred: false,
  note: null,
  created_at: "2026-12-01T00:00:00Z",
  offer: null,
  local: null,
  localPrice: null,
  ...over,
});

const price = (price_da: number) =>
  ({ price_da, local_supplier_id: "l", product_id: "p" }) as LocalSupplierPriceWithSupplier;

const log = (over: Partial<OutcomeLog>) =>
  ({ delivered: 0, returned: 0, sell_price_da: null, ...over }) as OutcomeLog;

describe("median", () => {
  it("handles empty, odd and even lists", () => {
    expect(median([])).toBeNull();
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4000, 3500, 3900, 3800])).toBe(3850);
  });
});

describe("profitDefaults", () => {
  it("falls back to the landing calculator's example values", () => {
    const { values, sources } = profitDefaults(base);
    expect(values).toEqual(PROFIT_FALLBACK);
    expect(Object.values(sources).every((s) => s === "example")).toBe(true);
  });

  it("takes the buy price from the preferred local supplier", () => {
    const { values, sources } = profitDefaults({
      ...base,
      kept: [
        kept({ is_preferred: true, localPrice: { price_da: 1700 } as KeptSupplier["localPrice"] }),
      ],
      localPrices: [price(1500)],
    });
    expect(values.buyPrice).toBe(1700);
    expect(sources.buy).toBe("preferred");
  });

  it("converts a preferred China offer only when a rate is set", () => {
    const offer = { price_usd: 6 } as SupplierOffer;
    const preferred = kept({ is_preferred: true, offer });
    expect(profitDefaults({ ...base, kept: [preferred], usdToDzd: 250 }).values.buyPrice).toBe(
      1500,
    );
    // No rate: the China price can't become DA, so the cheapest local price is used.
    const noRate = profitDefaults({
      ...base,
      kept: [preferred],
      localPrices: [price(1800), price(1600)],
    });
    expect(noRate.values.buyPrice).toBe(1600);
    expect(noRate.sources.buy).toBe("cheapest_local");
  });

  it("uses the median of your logged sell prices and the wilaya's fee", () => {
    const { values, sources } = profitDefaults({
      ...base,
      logs: [
        log({ sell_price_da: 3900 }),
        log({ sell_price_da: 4200 }),
        log({ sell_price_da: 3700 }),
      ],
      wilayaDeliveryFee: 600,
    });
    expect(values.sellPrice).toBe(3900);
    expect(values.deliveryFee).toBe(600);
    expect(sources.sell).toBe("logs");
    expect(sources.delivery).toBe("wilaya");
  });

  it("estimates refusals from your settled parcels, else from the score", () => {
    const fromLogs = profitDefaults({
      ...base,
      logs: [log({ delivered: 70, returned: 30 }), log({ delivered: 80, returned: 20 })],
      scoreDeliveredRate: 0.9,
    });
    expect(fromLogs.values.refusalRate).toBe(0.25);
    expect(fromLogs.sources.refusal).toBe("logs");

    const fromScore = profitDefaults({ ...base, scoreDeliveredRate: 0.784 });
    expect(fromScore.values.refusalRate).toBe(0.22);
    expect(fromScore.sources.refusal).toBe("score");
  });
});
