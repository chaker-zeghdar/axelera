"use client";

import { Search, X } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";
import { inputClasses } from "@/components/app/forms/Field";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { useProductSearch } from "@/hooks/useProducts";
import { cn } from "@/lib/cn";

/**
 * Product "search select" for the Log results form: a combobox over products by name
 * (≥ 2 letters, same search as the top bar). Arrows move, Enter picks, Escape closes.
 */
export function ProductPicker({
  value,
  valueName,
  onChange,
  label,
  error,
}: {
  value: string;
  /** Name of the picked product, shown when the input is not being edited. */
  valueName: string;
  onChange: (id: string, name: string) => void;
  label: string;
  error?: string;
}) {
  const { t, language } = useLocale();
  const o = t.outcome;
  const id = useId();
  const listId = `${id}-list`;
  const errorId = `${id}-error`;
  const [text, setText] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const query = text ?? "";
  const editing = text !== null;
  const results = useProductSearch(query);
  const options = editing && query.trim().length >= 2 ? (results.data ?? []) : [];
  const open = editing && query.trim().length > 0;

  const pick = (index: number) => {
    const p = options[index];
    if (!p) return;
    onChange(p.id, language === "ar" && p.name_ar ? p.name_ar : p.name);
    setText(null);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(options.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter" && open) {
      e.preventDefault();
      pick(active);
    } else if (e.key === "Escape" && editing) {
      e.preventDefault();
      setText(null);
    }
  };

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold text-navy">
        {label}
      </label>
      <div className="relative">
        <Search
          className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-navy/50"
          aria-hidden
        />
        <input
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && options[active] ? `${listId}-${active}` : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          autoComplete="off"
          value={editing ? query : valueName}
          placeholder={o.productPlaceholder}
          onChange={(e) => {
            setText(e.target.value);
            setActive(0);
          }}
          onFocus={(e) => e.currentTarget.select()}
          onBlur={() => window.setTimeout(() => setText(null), 150)}
          onKeyDown={onKeyDown}
          className={cn(inputClasses, "ps-11", value ? "pe-11" : "")}
        />
        {value && !editing ? (
          <button
            type="button"
            onClick={() => onChange("", "")}
            aria-label={t.common.close}
            className="absolute inset-y-0 end-1 my-auto grid size-10 place-items-center rounded-full text-navy/60 hover:bg-light hover:text-navy"
          >
            <X className="size-4" aria-hidden />
          </button>
        ) : null}
      </div>
      {open ? (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className="absolute inset-x-0 top-[calc(100%+6px)] z-50 max-h-64 overflow-y-auto rounded-[18px] border border-navy/[0.06] bg-white p-1.5 shadow-lift"
        >
          {query.trim().length < 2 ? (
            <li className="px-3 py-3 text-sm text-navy/65">{o.productHint}</li>
          ) : results.isPending ? (
            <li className="px-3 py-3 text-sm text-navy/65">{t.common.loading}</li>
          ) : options.length === 0 ? (
            <li className="px-3 py-3 text-sm text-navy/65">{o.productNoMatch}</li>
          ) : (
            options.map((p, index) => (
              <li
                key={p.id}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={p.id === value}
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(index);
                }}
                onMouseEnter={() => setActive(index)}
                className={cn(
                  "cursor-pointer rounded-[12px] px-3 py-2.5 text-sm font-bold text-navy",
                  index === active && "bg-light",
                )}
              >
                <bdi>{language === "ar" && p.name_ar ? p.name_ar : p.name}</bdi>
              </li>
            ))
          )}
        </ul>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="mt-1.5 text-sm font-bold text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
