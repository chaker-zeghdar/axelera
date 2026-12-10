/**
 * Money and number formatting for the dashboard.
 * DA amounts are integers, formatted with Intl fr-DZ + " DA" in every language
 * (prompt §3). Supplier prices are USD; "≈ X DA" only when app_settings.usd_to_dzd is set.
 */

const daFormat = new Intl.NumberFormat("fr-DZ", { maximumFractionDigits: 0 });
const usdFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 3900 → "3 900 DA". */
export function formatDA(amount: number, { signed = false }: { signed?: boolean } = {}): string {
  const rounded = Math.round(amount);
  const sign = rounded < 0 ? "−" : signed && rounded > 0 ? "+" : "";
  return `${sign}${daFormat.format(Math.abs(rounded))} DA`;
}

/** 6.2 → "$6.20". */
export function formatUSD(amount: number): string {
  return usdFormat.format(amount);
}

/** USD → DA with the team's rate, or null when no rate is set. */
export function usdToDA(usd: number, rate: number | null): number | null {
  return rate && rate > 0 ? Math.round(usd * rate) : null;
}

/** "$6.20" or "$6.20 · ≈ 1 650 DA" when a rate is set. */
export function formatSupplierPrice(usd: number, rate: number | null): string {
  const da = usdToDA(usd, rate);
  return da === null ? formatUSD(usd) : `${formatUSD(usd)} · ≈ ${formatDA(da)}`;
}

/** 0.7912 → "79%". */
export function formatRate(rate: number, digits = 0): string {
  return `${(rate * 100).toFixed(digits)}%`;
}

/** Compact counts for plays and likes: 12500 → "12,5 k" (fr) / "12.5K" (en). */
export function formatCompact(value: number, localeTag: string): string {
  return new Intl.NumberFormat(localeTag, { notation: "compact", maximumFractionDigits: 1 }).format(
    value,
  );
}

/** A 0–1 similarity as a whole percentage: 0.873 → "87 %" (fr) / "87%" (en). */
export function formatPercentScore(score: number, localeTag: string): string {
  return new Intl.NumberFormat(localeTag, { style: "percent", maximumFractionDigits: 0 }).format(
    score,
  );
}

/** Small API costs keep their precision: 0.006 → "$0.006", 0.25 → "$0.25". */
export function formatUsdCost(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(amount);
}
