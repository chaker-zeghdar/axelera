"use client";

import { Info, MapPin } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { MotionLines } from "@/components/brand/MotionLines";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { CalculatorContent } from "@/content/types";
import { cn } from "@/lib/cn";
import { formatDa } from "@/lib/format";
import { easeBrand } from "@/lib/motion";
import { computeProfit, verdictFor, type ProfitInputs, type Verdict } from "@/lib/profit";
import { NumberField } from "./calculator/NumberField";

const DEFAULT_WILAYA = "Sétif";

const verdictStyles: Record<Verdict, { chip: string; dot: string }> = {
  good: { chip: "bg-emerald-50 text-emerald-800", dot: "bg-emerald-500" },
  thin: { chip: "bg-amber-50 text-amber-800", dot: "bg-amber-500" },
  loss: { chip: "bg-red-50 text-red-800", dot: "bg-red-500" },
};

const formatSignedDa = (v: number) => formatDa(v, { signed: true });
const formatPct = (v: number) => `${Math.round(v * 100)}%`;

export function Calculator({ content }: { content: CalculatorContent }) {
  const selectId = useId();
  const defaultFee = content.wilayaFees.find((w) => w.name === DEFAULT_WILAYA)?.fee ?? 450;

  const [wilaya, setWilaya] = useState(DEFAULT_WILAYA);
  const [values, setValues] = useState({
    buyPrice: 1900,
    sellPrice: 3900,
    adCost: 450,
    deliveryFee: defaultFee,
    refusalPct: 20,
    returnFee: 250,
  });

  const set = useCallback(
    (key: keyof typeof values) => (v: number) => setValues((prev) => ({ ...prev, [key]: v })),
    [],
  );

  const inputs: ProfitInputs = {
    buyPrice: values.buyPrice,
    sellPrice: values.sellPrice,
    adCostPerOrder: values.adCost,
    deliveryFee: values.deliveryFee,
    refusalRate: values.refusalPct / 100,
    returnFee: values.returnFee,
  };
  const result = computeProfit(inputs, 100);
  const verdict = verdictFor(result, values.sellPrice);

  // Screen-reader summary, updated after the user pauses (not on every slider step).
  const summary = useMemo(
    () =>
      content.liveSummary
        .replace("{per100}", formatSignedDa(result.profit))
        .replace("{perDelivered}", formatSignedDa(result.profitPerDelivered))
        .replace("{breakEven}", formatPct(result.breakEvenRefusalRate))
        .replace("{verdict}", content.verdicts[verdict]),
    [content, result.profit, result.profitPerDelivered, result.breakEvenRefusalRate, verdict],
  );
  const [announced, setAnnounced] = useState(summary);
  useEffect(() => {
    const id = window.setTimeout(() => setAnnounced(summary), 700);
    return () => window.clearTimeout(id);
  }, [summary]);

  function chooseWilaya(name: string) {
    setWilaya(name);
    const fee = content.wilayaFees.find((w) => w.name === name)?.fee;
    if (fee !== undefined) setValues((prev) => ({ ...prev, deliveryFee: fee }));
  }

  const f = content.fields;

  return (
    <section
      id="calculator"
      aria-labelledby="calculator-title"
      className="bg-grid relative py-24 sm:py-32"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading head={content} id="calculator-title" />

        <div className="mt-14 grid gap-6 lg:mt-20 lg:grid-cols-[1.15fr_1fr] lg:items-start">
          {/* Inputs */}
          <Reveal className="rounded-card border border-navy/[0.06] bg-white p-6 shadow-soft sm:p-8">
            <h3 className="text-xl text-navy">{content.inputsTitle}</h3>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 sm:gap-x-8">
              <NumberField field={f.buyPrice} value={values.buyPrice} onChange={set("buyPrice")} />
              <NumberField
                field={f.sellPrice}
                value={values.sellPrice}
                onChange={set("sellPrice")}
              />
              <NumberField field={f.adCost} value={values.adCost} onChange={set("adCost")} />
              <NumberField
                field={f.refusalRate}
                value={values.refusalPct}
                onChange={set("refusalPct")}
              />

              <div className="flex flex-col gap-2.5 sm:col-span-2">
                <label htmlFor={selectId} className="text-[14px] font-bold text-navy">
                  {content.wilayaLabel}
                </label>
                <div className="relative">
                  <MapPin
                    aria-hidden
                    className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-primary"
                  />
                  <select
                    id={selectId}
                    value={wilaya}
                    onChange={(e) => chooseWilaya(e.target.value)}
                    className="h-12 w-full appearance-none rounded-full border border-navy/10 bg-soft-white pe-10 ps-11 text-[15px] font-bold text-navy outline-none focus:border-primary"
                  >
                    {content.wilayaFees.map((w) => (
                      <option key={w.name} value={w.name}>
                        {w.name} · {formatDa(w.fee)}
                      </option>
                    ))}
                  </select>
                  <span
                    aria-hidden
                    className="pointer-events-none absolute end-4 top-1/2 -translate-y-1/2 text-navy/70"
                  >
                    ▾
                  </span>
                </div>
              </div>

              <NumberField
                field={f.deliveryFee}
                value={values.deliveryFee}
                onChange={set("deliveryFee")}
                note={content.wilayaNote}
              />
              <NumberField
                field={f.returnFee}
                value={values.returnFee}
                onChange={set("returnFee")}
              />
            </div>
          </Reveal>

          {/* Results */}
          <Reveal
            delay={0.1}
            className="relative isolate overflow-hidden rounded-card p-6 text-white shadow-lift sm:p-8 lg:sticky lg:top-28"
          >
            <div
              aria-hidden
              className="absolute inset-0 -z-10"
              style={{ background: "var(--gradient-brand)" }}
            />
            <MotionLines
              className="absolute -right-10 top-0 -z-10 h-full w-72"
              count={7}
              opacity={0.12}
            />

            <div className="flex flex-col gap-6" aria-hidden="true">
              <div>
                <p className="label-caps text-white/80">{content.outputs.per100}</p>
                <p className="mt-2 text-[2.6rem] font-bold leading-none tracking-tight tabular-nums sm:text-5xl">
                  <AnimatedNumber value={result.profit} format={formatSignedDa} />
                </p>
                <p className="mt-2 text-[13px] text-white/70">{content.outputs.per100Note}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-tile bg-white/10 p-4">
                  <p className="text-[12px] font-bold text-white/75">
                    {content.outputs.perDelivered}
                  </p>
                  <p className="mt-1 text-2xl font-bold tabular-nums">
                    <AnimatedNumber value={result.profitPerDelivered} format={formatSignedDa} />
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-white/60">
                    {content.outputs.perDeliveredNote}
                  </p>
                </div>
                <div className="rounded-tile bg-white/10 p-4">
                  <p className="text-[12px] font-bold text-white/75">{content.outputs.breakEven}</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums">
                    <AnimatedNumber value={result.breakEvenRefusalRate} format={formatPct} />
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-white/60">
                    {content.outputs.breakEvenNote}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 min-h-11">
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={verdict}
                  initial={{ opacity: 0, y: 8, filter: "blur(6px)" }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    filter: "blur(0px)",
                    transitionEnd: { filter: "none" },
                  }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.35, ease: easeBrand }}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold",
                    verdictStyles[verdict].chip,
                  )}
                >
                  <span
                    aria-hidden
                    className={cn("size-2.5 rounded-full", verdictStyles[verdict].dot)}
                  />
                  {content.verdicts[verdict]}
                </motion.p>
              </AnimatePresence>
            </div>

            <p className="mt-6 flex gap-2 border-t border-white/15 pt-5 text-[12px] leading-relaxed text-white/70">
              <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
              {content.assumption}
            </p>

            <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
              {announced}
            </p>
          </Reveal>
        </div>

        <Reveal as="p" className="mx-auto mt-10 max-w-2xl text-center text-lg font-bold text-navy">
          {content.footer}
        </Reveal>
      </div>
    </section>
  );
}
