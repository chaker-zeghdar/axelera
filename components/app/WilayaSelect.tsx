"use client";

import { Check, ChevronDown, MapPin, Search } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { useDismiss } from "@/components/app/ui/useDismiss";
import { useWilayas } from "@/hooks/useReference";
import { cn } from "@/lib/cn";
import type { Wilaya } from "@/lib/types";

/** "Sétif" → "setif", so typing without accents still matches. */
function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/['’\-]/g, " ")
    .toLowerCase()
    .trim();
}

export function wilayaLabel(w: Wilaya, language: "fr" | "ar" | "en"): string {
  return language === "ar" ? w.name_ar : w.name_fr;
}

interface Option {
  id: number | null;
  primary: string;
  secondary: string | null;
  code: number | null;
  isNew: boolean;
}

/**
 * Searchable wilaya picker (all 69, French + Arabic names). A button opens a popover with
 * a combobox input and a listbox: arrows move, Enter picks, Escape closes.
 */
export function WilayaSelect({
  value,
  onChange,
  allowAll = false,
  label,
  compact = false,
  className,
  id,
}: {
  value: number | null;
  onChange: (id: number | null) => void;
  /** Offer "All of Algeria" (value null) as the first option. */
  allowAll?: boolean;
  /** Accessible name; shown visually unless `compact`. */
  label: string;
  compact?: boolean;
  className?: string;
  id?: string;
}) {
  const { t, language } = useLocale();
  const { data: wilayas = [] } = useWilayas();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const autoId = useId();
  const baseId = id ?? autoId;
  const listId = `${baseId}-list`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
  }, []);
  useDismiss(open, close, popRef, triggerRef);

  const options = useMemo<Option[]>(() => {
    const q = fold(query);
    // Names that start with the query come first ("set" → Sétif before Tamanrasset).
    const rank = (w: Wilaya) => (q && !fold(w.name_fr).startsWith(q) ? 1 : 0);
    const list: Option[] = [...wilayas]
      .sort((a, b) => rank(a) - rank(b) || a.id - b.id)
      .filter((w) => {
        if (!q) return true;
        return (
          fold(w.name_fr).includes(q) ||
          w.name_ar.includes(query.trim()) ||
          (/^\d+$/.test(q) &&
            w.code !== null &&
            (String(w.code).startsWith(q) || String(w.code).padStart(2, "0").startsWith(q)))
        );
      })
      .map((w) => ({
        id: w.id,
        primary: wilayaLabel(w, language),
        secondary: language === "ar" ? w.name_fr : w.name_ar,
        code: w.code,
        isNew: w.is_new_2026,
      }));
    if (allowAll && !q) {
      list.unshift({
        id: null,
        primary: t.common.allAlgeria,
        secondary: null,
        code: null,
        isNew: false,
      });
    }
    return list;
  }, [wilayas, query, language, allowAll, t]);

  const selected = value === null ? null : (wilayas.find((w) => w.id === value) ?? null);
  const display = selected
    ? wilayaLabel(selected, language)
    : allowAll
      ? t.common.allAlgeria
      : t.wilayaSelect.placeholder;

  // Open: focus the filter.
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  /** Opens the list with the current value active. */
  const openList = () => {
    const index = options.findIndex((o) => o.id === value);
    setActive(index >= 0 ? index : 0);
    setOpen(true);
  };

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const pick = (option: Option | undefined) => {
    if (!option) return;
    onChange(option.id);
    close();
    triggerRef.current?.focus();
  };

  const onInputKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((i) => Math.min(options.length - 1, i + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (event.key === "Home") {
      event.preventDefault();
      setActive(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActive(options.length - 1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      pick(options[active]);
    } else if (event.key === "Tab") {
      close();
    }
  };

  return (
    <div className={cn("relative", className)}>
      {!compact ? (
        <span id={`${baseId}-label`} className="mb-1.5 block text-sm font-bold text-navy">
          {label}
        </span>
      ) : null}
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={compact ? `${label}: ${display}` : undefined}
        aria-labelledby={compact ? undefined : `${baseId}-label ${baseId}-value`}
        onClick={() => (open ? close() : openList())}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            openList();
          }
        }}
        className={cn(
          "flex w-full items-center gap-2 rounded-full border border-navy/10 bg-white text-start text-sm font-bold text-navy transition hover:border-primary/50",
          compact ? "h-10 px-3" : "h-12 px-4",
        )}
      >
        <MapPin className="size-4 shrink-0 text-primary" aria-hidden />
        <span id={`${baseId}-value`} className="min-w-0 flex-1 truncate">
          {display}
        </span>
        <ChevronDown
          className={cn("size-4 shrink-0 text-navy/50 transition", open && "rotate-180")}
          aria-hidden
        />
      </button>

      {open ? (
        <div
          ref={popRef}
          role="dialog"
          aria-label={label}
          className="absolute end-0 top-[calc(100%+8px)] z-50 w-[min(320px,calc(100vw-2rem))] overflow-hidden rounded-[22px] border border-navy/[0.06] bg-white shadow-lift"
        >
          <div className="flex items-center gap-2 border-b border-navy/[0.06] px-3">
            <Search className="size-4 shrink-0 text-navy/50" aria-hidden />
            <input
              ref={inputRef}
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={options[active] ? `${baseId}-opt-${active}` : undefined}
              aria-label={t.wilayaSelect.filter}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onInputKey}
              placeholder={t.wilayaSelect.filter}
              className="h-12 w-full bg-transparent text-sm text-navy outline-none placeholder:text-navy/60"
            />
          </div>
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            aria-label={label}
            className="max-h-72 overflow-y-auto overscroll-contain p-1.5"
          >
            {options.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-navy/70">
                {t.wilayaSelect.noMatch}
              </li>
            ) : (
              options.map((o, i) => {
                const isSelected = o.id === value;
                return (
                  <li
                    key={o.id ?? "all"}
                    id={`${baseId}-opt-${i}`}
                    data-index={i}
                    role="option"
                    aria-selected={isSelected}
                    onPointerMove={() => setActive(i)}
                    onClick={() => pick(o)}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-[14px] px-3 py-2 text-sm",
                      i === active ? "bg-light" : "",
                    )}
                  >
                    <span className="w-6 shrink-0 text-xs font-bold tabular-nums text-navy/60">
                      {o.code !== null ? String(o.code).padStart(2, "0") : ""}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold text-navy">{o.primary}</span>
                      {o.secondary ? (
                        <span
                          className="block truncate text-xs text-navy/70"
                          lang={language === "ar" ? "fr" : "ar"}
                        >
                          {o.secondary}
                        </span>
                      ) : null}
                    </span>
                    {o.isNew ? (
                      <span className="rounded-full bg-light px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-deep">
                        {t.wilayaSelect.newBadge}
                      </span>
                    ) : null}
                    {isSelected ? (
                      <Check className="size-4 shrink-0 text-primary" aria-hidden />
                    ) : null}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
