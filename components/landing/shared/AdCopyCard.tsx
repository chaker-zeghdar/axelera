"use client";

import { Check, Copy, MapPin, Tag } from "lucide-react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { IllustrativeTag } from "@/components/ui/Tag";
import type { AdSample } from "@/content/samples";
import { cn } from "@/lib/cn";
import { easeBrand } from "@/lib/motion";
import { useTypewriter } from "@/lib/useTypewriter";

export interface AdCopyLabels {
  title: string;
  tabsLabel: string;
  /** The rest are only needed for the full (non-compact) card. */
  copy?: string;
  copied?: string;
  copyError?: string;
  priceLabel?: string;
  wilayasLabel?: string;
}

interface AdCopyCardProps {
  samples: AdSample[];
  labels: AdCopyLabels;
  illustrative: string;
  /** compact: no copy button or meta row (used inside step cards). */
  compact?: boolean;
  className?: string;
}

/**
 * Ad-copy demo with accessible language tabs (arrow keys, Home/End), a
 * typewriter re-type on tab change, and a real "Copy" button with a toast.
 */
export function AdCopyCard({
  samples,
  labels,
  illustrative,
  compact = false,
  className,
}: AdCopyCardProps) {
  const baseId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const inView = useInView(rootRef, { once: true, amount: 0.4 });
  const [active, setActive] = useState(0);
  const [toast, setToast] = useState<{ ok: boolean; key: number } | null>(null);
  const sample = samples[active];
  const { output, done } = useTypewriter(sample.text, inView);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  function select(index: number) {
    const next = (index + samples.length) % samples.length;
    setActive(next);
    tabRefs.current[next]?.focus();
  }

  function onTabKey(event: KeyboardEvent<HTMLButtonElement>) {
    const rtl = document.documentElement.dir === "rtl";
    const forward = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    if (event.key === forward) select(active + 1);
    else if (event.key === back) select(active - 1);
    else if (event.key === "Home") select(0);
    else if (event.key === "End") select(samples.length - 1);
    else return;
    event.preventDefault();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(sample.text);
      setToast({ ok: true, key: Date.now() });
    } catch {
      setToast({ ok: false, key: Date.now() });
    }
  }

  const panelId = `${baseId}-panel`;

  return (
    <div
      ref={rootRef}
      className={cn(
        "relative rounded-card border border-navy/[0.07] bg-white p-4 shadow-soft sm:p-5",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-bold text-navy">{labels.title}</p>
        <IllustrativeTag label={illustrative} />
      </div>

      <div
        role="tablist"
        aria-label={labels.tabsLabel}
        className="mt-3 inline-flex rounded-full bg-soft-white p-1"
      >
        {samples.map((s, i) => {
          const selected = i === active;
          return (
            <button
              key={s.language}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              id={`${baseId}-tab-${i}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={panelId}
              tabIndex={selected ? 0 : -1}
              lang={s.language === "arabic" ? "ar" : s.language === "french" ? "fr" : undefined}
              onClick={() => setActive(i)}
              onKeyDown={onTabKey}
              className={cn(
                "relative rounded-full px-3.5 py-1.5 text-[13px] font-bold transition-colors",
                selected ? "text-white" : "text-navy/70 hover:text-navy",
              )}
            >
              {selected && (
                <motion.span
                  layoutId={`${baseId}-pill`}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-primary"
                  transition={{ duration: 0.35, ease: easeBrand }}
                />
              )}
              <span className="relative">{s.label}</span>
            </button>
          );
        })}
      </div>

      <div
        id={panelId}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${active}`}
        tabIndex={0}
        className="mt-3 rounded-tile bg-light/60 p-4"
      >
        {/* Full text for assistive tech; the typed version is visual only. */}
        <p lang={sample.lang} dir={sample.dir} className="sr-only">
          {sample.text}
        </p>
        <p
          aria-hidden="true"
          lang={sample.lang}
          dir={sample.dir}
          className={cn(
            "min-h-[5.4em] text-[15px] font-medium leading-relaxed text-navy",
            sample.dir === "rtl" && "text-right",
          )}
        >
          {output}
          {inView && !done && (
            <span className="ms-0.5 inline-block h-[1.1em] w-[2px] translate-y-[0.2em] animate-pulse bg-primary" />
          )}
        </p>
      </div>

      {!compact && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-soft-white px-3 py-1.5 text-[12px] font-bold text-navy/70">
            <Tag aria-hidden className="size-3.5 text-primary" />
            {labels.priceLabel}: <span className="text-navy">{sample.suggestedPrice}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-soft-white px-3 py-1.5 text-[12px] font-bold text-navy/70">
            <MapPin aria-hidden className="size-3.5 text-primary" />
            {labels.wilayasLabel}: <span className="text-navy">{sample.targetWilayas}</span>
          </span>
          <button
            type="button"
            onClick={copy}
            className="ms-auto inline-flex h-10 items-center gap-2 rounded-full bg-navy px-4 text-sm font-bold text-white transition-colors hover:bg-deep"
          >
            <Copy aria-hidden className="size-4" />
            {labels.copy}
          </button>
        </div>
      )}

      {/* Toast */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none absolute inset-x-0 -bottom-5 flex justify-center"
      >
        <AnimatePresence>
          {toast && (
            <motion.span
              key={toast.key}
              initial={{ opacity: 0, y: 10, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.35, ease: easeBrand }}
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold shadow-lift",
                toast.ok ? "bg-navy text-white" : "bg-white text-navy",
              )}
            >
              {toast.ok && <Check aria-hidden className="size-4 text-accent" />}
              {toast.ok ? labels.copied : labels.copyError}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
