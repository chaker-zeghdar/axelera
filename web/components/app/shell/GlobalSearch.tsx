"use client";

import { Loader2, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useDeferredValue, useId, useRef, useState, type KeyboardEvent } from "react";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { useDismiss } from "@/components/app/ui/useDismiss";
import { useProductSearch } from "@/hooks/useProducts";
import { cn } from "@/lib/cn";

/** Top-bar product search (name ilike). Arrows + Enter open a product. */
export function GlobalSearch({
  className,
  autoFocus = false,
  shortcutHint,
}: {
  className?: string;
  autoFocus?: boolean;
  /** "⌘K" or "Ctrl K", shown inside the empty field on desktop. */
  shortcutHint?: string | null;
}) {
  const { t, language } = useLocale();
  const router = useRouter();
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const deferred = useDeferredValue(text);
  const { data: results = [], isFetching } = useProductSearch(deferred);

  const id = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, wrapRef);

  const ready = text.trim().length >= 2;
  const show = open && text.trim().length > 0;

  const go = (productId: string | undefined) => {
    if (!productId) return;
    setOpen(false);
    setText("");
    router.push(`/app/products/${productId}`);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(results[active]?.id);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div ref={wrapRef} className={cn("relative", className)}>
      <label htmlFor={`${id}-input`} className="sr-only">
        {t.topbar.searchLabel}
      </label>
      <div className="flex h-10 items-center gap-2 rounded-full border border-navy/10 bg-white px-3.5 transition focus-within:border-primary/60 focus-within:shadow-[0_0_0_4px_rgba(91,180,245,0.18)]">
        {isFetching && ready ? (
          <Loader2 className="size-4 shrink-0 animate-spin text-primary" aria-hidden />
        ) : (
          <Search className="size-4 shrink-0 text-navy/50" aria-hidden />
        )}
        <input
          id={`${id}-input`}
          role="combobox"
          aria-expanded={show}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={show && results[active] ? `${id}-opt-${active}` : undefined}
          autoComplete="off"
          data-global-search
          aria-keyshortcuts="Control+K Meta+K"
          // Only in the mobile search row the user just opened.
          autoFocus={autoFocus}
          value={text}
          placeholder={t.topbar.searchPlaceholder}
          onChange={(e) => {
            setText(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
          className="h-full w-full bg-transparent text-sm text-navy outline-none placeholder:text-navy/60"
        />
        {shortcutHint && text === "" ? (
          <kbd
            aria-hidden
            dir="ltr"
            className="shrink-0 rounded-md border border-navy/10 bg-soft-white px-1.5 py-0.5 font-sans text-[11px] font-bold text-navy/60"
          >
            {shortcutHint}
          </kbd>
        ) : null}
      </div>

      {show ? (
        <div className="absolute inset-x-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-[22px] border border-navy/[0.06] bg-white p-1.5 shadow-lift">
          {!ready ? (
            <p className="px-3 py-3 text-sm text-navy/70">{t.topbar.searchHint}</p>
          ) : results.length === 0 && !isFetching ? (
            <p className="px-3 py-3 text-sm text-navy/70">{t.topbar.searchEmpty}</p>
          ) : (
            <ul id={`${id}-list`} role="listbox" aria-label={t.topbar.searchLabel}>
              {results.map((p, i) => (
                <li
                  key={p.id}
                  id={`${id}-opt-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onPointerMove={() => setActive(i)}
                  onClick={() => go(p.id)}
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-3 rounded-[14px] px-3 py-2.5 text-sm",
                    i === active && "bg-light",
                  )}
                >
                  <span className="truncate font-bold text-navy">{p.name}</span>
                  {p.name_ar && language !== "ar" ? (
                    <span lang="ar" className="truncate text-xs text-navy/70">
                      {p.name_ar}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
