/** Short date like "18 déc." in the dashboard language. */
export function shortDate(iso: string | null, localeTag: string): string {
  if (!iso) return "—";
  return new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString(localeTag, {
    day: "numeric",
    month: "short",
  });
}
