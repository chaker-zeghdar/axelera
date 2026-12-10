"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { qk } from "@/hooks/queryKeys";
import { useViewer } from "@/hooks/useViewer";
import { updateProfile } from "@/lib/data/session";
import type { Language } from "@/lib/types";
import { directionOf, getMessages, LANGUAGE_COOKIE, LOCALE_TAG, type Messages } from "@/messages";

interface LocaleContextValue {
  language: Language;
  /** Typed UI strings for the current language. */
  t: Messages;
  dir: "ltr" | "rtl";
  /** BCP-47 tag for Intl (fr-DZ, ar-DZ, en-GB). */
  localeTag: string;
  setLanguage: (language: Language) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function writeCookie(language: Language) {
  document.cookie = `${LANGUAGE_COOKIE}=${language}; path=/; max-age=31536000; samesite=lax`;
}

/**
 * Dashboard language. Order: the cookie (an explicit choice, read on the server), then the
 * profile's `language`, then French. Sets `lang` and `dir` on <html> so Arabic renders RTL;
 * the shell also carries `dir`, so the server HTML is already laid out the right way.
 */
export function LocaleProvider({
  cookieLanguage,
  children,
}: {
  cookieLanguage: Language | null;
  children: ReactNode;
}) {
  const client = useQueryClient();
  const viewer = useViewer();
  const [chosen, setChosen] = useState<Language | null>(cookieLanguage);
  const language: Language = chosen ?? viewer.data?.profile.language ?? "fr";
  const dir = directionOf(language);

  useLayoutEffect(() => {
    const html = document.documentElement;
    html.lang = language;
    html.dir = dir;
  }, [language, dir]);

  // Leaving the dashboard (e.g. back to the landing page) restores its defaults.
  useEffect(
    () => () => {
      document.documentElement.lang = "en";
      document.documentElement.dir = "ltr";
    },
    [],
  );

  const setLanguage = useCallback(
    (next: Language) => {
      setChosen(next);
      writeCookie(next);
      // Remember it on the profile too, so it follows the user to other devices.
      updateProfile({ language: next })
        .then(() => client.invalidateQueries({ queryKey: qk.viewer }))
        .catch(() => {
          // The cookie already holds the choice; the profile can catch up later.
        });
    },
    [client],
  );

  const value = useMemo<LocaleContextValue>(
    () => ({
      language,
      t: getMessages(language),
      dir,
      localeTag: LOCALE_TAG[language],
      setLanguage,
    }),
    [language, dir, setLanguage],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const value = useContext(LocaleContext);
  if (!value) throw new Error("useLocale must be used inside <LocaleProvider>.");
  return value;
}
