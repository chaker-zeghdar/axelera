"use client";

import { useLocale } from "@/components/app/providers/LocaleProvider";
import { cn } from "@/lib/cn";
import { LANGUAGES } from "@/lib/types";

/** FR / عربي / EN segmented switch. Arabic flips the whole dashboard to RTL. */
export function LanguageSwitch({
  onDark = false,
  className,
}: {
  onDark?: boolean;
  className?: string;
}) {
  const { language, setLanguage, t } = useLocale();
  return (
    <div
      role="radiogroup"
      aria-label={t.language.label}
      className={cn(
        "grid grid-cols-3 gap-1 rounded-full p-1",
        onDark ? "bg-white/10" : "bg-light",
        className,
      )}
    >
      {LANGUAGES.map((lang) => {
        const checked = lang === language;
        return (
          <button
            key={lang}
            type="button"
            role="radio"
            aria-checked={checked}
            lang={lang}
            aria-label={t.language.full[lang]}
            onClick={() => setLanguage(lang)}
            className={cn(
              "h-8 rounded-full text-xs font-bold transition",
              checked
                ? onDark
                  ? "bg-white text-navy shadow-sm"
                  : "bg-white text-navy shadow-sm"
                : onDark
                  ? "text-white/80 hover:bg-white/10 hover:text-white"
                  : "text-navy/70 hover:text-navy",
            )}
          >
            {t.language.names[lang]}
          </button>
        );
      })}
    </div>
  );
}
