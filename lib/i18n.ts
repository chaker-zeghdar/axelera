/**
 * Locale setup. Only `en` ships today; `ar` is declared so that RTL support
 * (`dir="rtl"`) is wired end to end and can be switched on by adding copy.
 */
export const locales = ["en"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

/** Locales that render right-to-left. Add "ar" here when its copy exists. */
const rtlLocales: ReadonlySet<string> = new Set(["ar"]);

export type Direction = "ltr" | "rtl";

export function getDirection(locale: string): Direction {
  return rtlLocales.has(locale) ? "rtl" : "ltr";
}
