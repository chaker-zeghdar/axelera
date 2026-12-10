/**
 * Starting values for the product page's profit calculator (prompt §5.5, section 6).
 * Pure, so it is tested without React or demo data.
 */
import type { KeptSupplier } from "@/lib/data/sourcing";
import type { ProfitInputs } from "@/lib/profit";
import type { LocalSupplierPriceWithSupplier, OutcomeLog } from "@/lib/types";
import { usdToDA } from "@/lib/money";

/** Same starting values as the landing calculator, for anything we have no data for. */
export const PROFIT_FALLBACK: ProfitInputs = {
  buyPrice: 1900,
  sellPrice: 3900,
  adCostPerOrder: 450,
  deliveryFee: 450,
  refusalRate: 0.2,
  returnFee: 250,
};

export type BuySource = "preferred" | "cheapest_local" | "example";
export type SellSource = "logs" | "example";
export type DeliverySource = "wilaya" | "example";
export type RefusalSource = "logs" | "score" | "example";

export interface ProfitDefaults {
  values: ProfitInputs;
  sources: {
    buy: BuySource;
    sell: SellSource;
    delivery: DeliverySource;
    refusal: RefusalSource;
  };
}

export interface ProfitDefaultsInput {
  kept: KeptSupplier[];
  /** Local prices for the product, cheapest first (getLocalSupplierPrices). */
  localPrices: LocalSupplierPriceWithSupplier[];
  logs: OutcomeLog[];
  /** The page wilaya's example_delivery_fee_da. */
  wilayaDeliveryFee: number | null;
  /** The product's delivered rate (0–1) for the page wilaya, from product_scores. */
  scoreDeliveredRate: number | null;
  usdToDzd: number | null;
}

/** Median of the numbers; null for an empty list. */
export function median(values: number[]): number | null {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (sorted.length === 0) return null;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** The buy price a kept supplier implies, DA: the local price, or the China price at the team's rate. */
export function keptSupplierPriceDA(kept: KeptSupplier, usdToDzd: number | null): number | null {
  if (kept.localPrice) return kept.localPrice.price_da;
  if (kept.offer?.price_usd != null) return usdToDA(kept.offer.price_usd, usdToDzd);
  return null;
}

export function profitDefaults(input: ProfitDefaultsInput): ProfitDefaults {
  const values = { ...PROFIT_FALLBACK };
  const sources: ProfitDefaults["sources"] = {
    buy: "example",
    sell: "example",
    delivery: "example",
    refusal: "example",
  };

  const preferred = input.kept.find((k) => k.is_preferred);
  const preferredPrice = preferred ? keptSupplierPriceDA(preferred, input.usdToDzd) : null;
  if (preferredPrice !== null) {
    values.buyPrice = preferredPrice;
    sources.buy = "preferred";
  } else if (input.localPrices.length > 0) {
    values.buyPrice = Math.min(...input.localPrices.map((p) => p.price_da));
    sources.buy = "cheapest_local";
  }

  const sell = median(
    input.logs.flatMap((l) => (l.sell_price_da != null ? [l.sell_price_da] : [])),
  );
  if (sell !== null) {
    values.sellPrice = Math.round(sell);
    sources.sell = "logs";
  }

  if (input.wilayaDeliveryFee != null) {
    values.deliveryFee = input.wilayaDeliveryFee;
    sources.delivery = "wilaya";
  }

  // Refusals: your own settled parcels first, then the product's delivered rate.
  const delivered = input.logs.reduce((sum, l) => sum + l.delivered, 0);
  const returned = input.logs.reduce((sum, l) => sum + l.returned, 0);
  if (delivered + returned > 0) {
    values.refusalRate = round2(returned / (delivered + returned));
    sources.refusal = "logs";
  } else if (input.scoreDeliveredRate != null) {
    values.refusalRate = round2(1 - input.scoreDeliveredRate);
    sources.refusal = "score";
  }

  return { values, sources };
}

const round2 = (n: number) => Math.round(n * 100) / 100;
