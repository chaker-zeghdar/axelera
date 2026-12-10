/**
 * "Change since last visit" on the watchlist (prompt §5.7). The schema keeps no score
 * history, so the score you last saw is remembered in this browser (localStorage), per
 * product and wilaya. A new device starts with no baseline and shows no change.
 */

const KEY = "axl-watch-seen";

/** `${productId}:${wilayaId | "all"}` → the winning score you last saw. */
export type SeenScores = Record<string, number>;

export function seenKey(productId: string, wilayaId: number | null): string {
  return `${productId}:${wilayaId ?? "all"}`;
}

/** Parses stored JSON, keeping only finite numbers (anything else is ignored, not trusted). */
export function parseSeen(raw: string | null): SeenScores {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    const out: SeenScores = {};
    for (const [k, v] of Object.entries(value)) {
      if (typeof v === "number" && Number.isFinite(v)) out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

export function readSeen(): SeenScores {
  if (typeof window === "undefined") return {};
  try {
    return parseSeen(window.localStorage.getItem(KEY));
  } catch {
    return {};
  }
}

/** Remembers the scores on screen now, keeping other products and wilayas. */
export function rememberSeen(current: SeenScores): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...readSeen(), ...current }));
  } catch {
    // Private mode or a full quota: the change column just stays empty next time.
  }
}

/** Whole-point change, or null when there is no baseline or no score. */
export function scoreChange(previous: number | undefined, now: number | null): number | null {
  if (previous === undefined || now === null) return null;
  return Math.round(now) - Math.round(previous);
}
