"use client";

import { Check, Search } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { cn } from "@/lib/cn";
import type { Wilaya } from "@/lib/types";
import { filterWilayas } from "@/lib/wilayaSearch";
import { wilayaLabel } from "./WilayaSelect";

/**
 * Inline, searchable list of the 69 wilayas (French + Arabic names), for forms with room
 * for it (onboarding, settings). Native radios: one tab stop, arrows move the choice.
 */
export function WilayaList({
  wilayas,
  value,
  onChange,
  label,
  filterLabel,
  noMatch,
  error,
}: {
  wilayas: readonly Wilaya[];
  value: number | null;
  onChange: (id: number) => void;
  label: string;
  filterLabel: string;
  noMatch: string;
  error?: string;
}) {
  const { language, t } = useLocale();
  const [query, setQuery] = useState("");
  const name = useId();
  const errorId = `${name}-error`;
  const list = useMemo(() => filterWilayas(wilayas, query), [wilayas, query]);

  return (
    <div>
      <label className="relative block">
        <span className="sr-only">{filterLabel}</span>
        <Search
          className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-navy/50"
          aria-hidden
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={filterLabel}
          className="h-12 w-full rounded-[16px] border border-navy/15 bg-white ps-11 pe-4 text-[15px] text-navy placeholder:text-navy/60 transition hover:border-primary/50 focus-visible:border-primary"
        />
      </label>

      <fieldset
        aria-describedby={error ? errorId : undefined}
        className="mt-3 max-h-[min(50dvh,360px)] overflow-y-auto overscroll-contain rounded-[18px] border border-navy/10 bg-white p-1.5"
      >
        <legend className="sr-only">{label}</legend>
        {list.length === 0 ? (
          <p className="px-3 py-8 text-center text-sm text-navy/70">{noMatch}</p>
        ) : (
          <div className="grid gap-1 sm:grid-cols-2">
            {list.map((w) => {
              const checked = w.id === value;
              return (
                <label
                  key={w.id}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-[14px] px-3 py-2 text-sm transition",
                    "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent",
                    checked ? "bg-light" : "hover:bg-light/60",
                  )}
                >
                  <input
                    type="radio"
                    name={name}
                    value={w.id}
                    checked={checked}
                    onChange={() => onChange(w.id)}
                    className="sr-only"
                  />
                  <span className="w-6 shrink-0 text-xs font-bold tabular-nums text-navy/60">
                    {w.code !== null ? String(w.code).padStart(2, "0") : ""}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold text-navy">
                      {wilayaLabel(w, language)}
                    </span>
                    <span
                      className="block truncate text-xs text-navy/70"
                      lang={language === "ar" ? "fr" : "ar"}
                    >
                      {language === "ar" ? w.name_fr : w.name_ar}
                    </span>
                  </span>
                  {w.is_new_2026 ? (
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-deep">
                      {t.wilayaSelect.newBadge}
                    </span>
                  ) : null}
                  {checked ? <Check className="size-4 shrink-0 text-primary" aria-hidden /> : null}
                </label>
              );
            })}
          </div>
        )}
      </fieldset>
      {error ? (
        <p id={errorId} role="alert" className="mt-2 text-sm font-bold text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
