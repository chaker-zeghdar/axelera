import type { Wilaya } from "@/lib/types";

/** "Sétif" → "setif", so typing without accents still matches. */
export function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/['’\-]/g, " ")
    .toLowerCase()
    .trim();
}

/**
 * Wilayas matching a query on the French name, the Arabic name or the official number.
 * Names that start with the query come first ("set" → Sétif before Tamanrasset).
 */
export function filterWilayas(wilayas: readonly Wilaya[], query: string): Wilaya[] {
  const q = fold(query);
  const raw = query.trim();
  const rank = (w: Wilaya) => (q && !fold(w.name_fr).startsWith(q) ? 1 : 0);
  return [...wilayas]
    .sort((a, b) => rank(a) - rank(b) || a.id - b.id)
    .filter((w) => {
      if (!q) return true;
      return (
        fold(w.name_fr).includes(q) ||
        w.name_ar.includes(raw) ||
        (/^\d+$/.test(q) &&
          w.code !== null &&
          (String(w.code).startsWith(q) || String(w.code).padStart(2, "0").startsWith(q)))
      );
    });
}
