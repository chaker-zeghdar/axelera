"use client";

import { Check, ChevronDown } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { onMenuKeyDown } from "@/components/app/ui/menuKeys";
import { useDismiss } from "@/components/app/ui/useDismiss";
import { cn } from "@/lib/cn";
import { LANGUAGES, type Language } from "@/lib/types";

/** Order in the menu: Français, العربية, English. */
const ORDER: readonly Language[] = ["fr", "ar", "en"];

/** Compact language dropdown (EN ▾). Arabic flips the dashboard to RTL, as before. */
export function LanguageMenu({ className }: { className?: string }) {
  const { language, setLanguage, t } = useLocale();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, panelRef, triggerRef);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
  }, [open]);

  const choose = (lang: Language) => {
    setLanguage(lang);
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div className={cn("relative", className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${t.language.menu}: ${t.language.full[language]}`}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className="inline-flex h-10 items-center gap-1 rounded-full border border-navy/10 bg-white ps-3.5 pe-2.5 text-sm font-bold text-navy transition hover:border-navy/25"
      >
        <span lang={language}>{t.language.codes[language]}</span>
        <ChevronDown
          className={cn("size-4 text-navy/60 transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>

      {open ? (
        <div
          ref={panelRef}
          role="menu"
          aria-label={t.language.label}
          onKeyDown={(e) => onMenuKeyDown(e, panelRef.current)}
          className="absolute end-0 top-[calc(100%+8px)] z-50 w-48 rounded-[18px] border border-navy/[0.06] bg-white p-1.5 shadow-lift"
        >
          {ORDER.filter((lang) => LANGUAGES.includes(lang)).map((lang) => {
            const checked = lang === language;
            return (
              <button
                key={lang}
                type="button"
                role="menuitemradio"
                aria-checked={checked}
                lang={lang}
                onClick={() => choose(lang)}
                className={cn(
                  "flex h-10 w-full items-center justify-between gap-3 rounded-xl px-3 text-start text-sm font-bold transition",
                  checked
                    ? "bg-light text-navy"
                    : "text-navy/80 hover:bg-soft-white hover:text-navy",
                )}
              >
                {t.language.full[lang]}
                {checked ? <Check className="size-4 text-primary" aria-hidden /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
