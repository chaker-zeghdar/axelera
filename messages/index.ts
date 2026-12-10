import type { Language } from "@/lib/types";
import { LANGUAGES } from "@/lib/types";
import { ar } from "./ar";
import { en } from "./en";
import { fr, type Messages } from "./fr";

export type { Messages };

const messages: Record<Language, Messages> = { fr, ar, en };

export function getMessages(language: Language): Messages {
  return messages[language];
}

export const DEFAULT_LANGUAGE: Language = "fr";

/** Cookie that remembers the dashboard language (read on the server for the first render). */
export const LANGUAGE_COOKIE = "axl-lang";

export function parseLanguage(value: string | null | undefined): Language | null {
  return LANGUAGES.find((l) => l === value) ?? null;
}

/** BCP-47 tags for Intl formatting and the `lang` attribute. */
export const LOCALE_TAG: Record<Language, string> = { fr: "fr-DZ", ar: "ar-DZ", en: "en-GB" };

export function directionOf(language: Language): "ltr" | "rtl" {
  return language === "ar" ? "rtl" : "ltr";
}
