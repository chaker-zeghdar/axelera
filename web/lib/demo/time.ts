/** Date helpers for fixtures. Dates are relative to "now", so charts always show recent weeks. */

const DAY = 86_400_000;

/** An ISO timestamp `days` ago at `hour` UTC, never in the future (today's early hours). */
export function daysAgo(days: number, hour = 10): string {
  const d = new Date(Date.now() - days * DAY);
  d.setUTCHours(hour, 0, 0, 0);
  const latest = Date.now() - 25 * 60_000;
  return new Date(Math.min(d.getTime(), latest)).toISOString();
}

/** A `date` column value (YYYY-MM-DD), `days` before today. */
export function dateAgo(days: number): string {
  return daysAgo(days).slice(0, 10);
}

/** First day of the current month, as an ISO timestamp (what `date_trunc('month', …)` gives). */
export function monthStart(): string {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString();
}

/** Small deterministic PRNG (mulberry32): fixtures look varied but never change between loads. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}
