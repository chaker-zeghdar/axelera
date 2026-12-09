const NBSP = " ";
const MINUS = "−";

/** Groups thousands with non-breaking spaces: 12500 → "12 500". Deterministic on server and client. */
export function groupThousands(value: number): string {
  const rounded = Math.round(Math.abs(value)).toString();
  return rounded.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}

/**
 * Formats an amount in Algerian dinars: 1900 → "1 900 DA".
 * `signed` prefixes "+" for positive values; negatives always use a true minus sign.
 */
export function formatDa(value: number, { signed = false }: { signed?: boolean } = {}): string {
  const sign = value < 0 ? MINUS : signed && value > 0 ? "+" : "";
  return `${sign}${groupThousands(value)}${NBSP}DA`;
}

export function formatPercent(fraction: number, digits = 0): string {
  return `${(fraction * 100).toFixed(digits)}%`;
}
