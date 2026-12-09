"use client";

import { ArrowDown, ImagePlus, Sparkles } from "lucide-react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { ProductArt } from "@/components/landing/hero/ProductArt";
import { IllustrativeTag } from "@/components/ui/Tag";
import { adSamples } from "@/content/samples";
import type { FeaturesContent } from "@/content/types";
import { easeBrand } from "@/lib/motion";
import { useReducedMotionSafe } from "@/lib/useReducedMotionSafe";
import { useTypewriter } from "@/lib/useTypewriter";
import { BentoCard } from "./BentoCard";

const sample = adSamples[0];

export function KitFeature({
  content,
  illustrative,
}: {
  content: FeaturesContent["kit"];
  illustrative: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotionSafe();
  const [stage, setStage] = useState(0); // 0 empty · 1 photo dropped · 2 detected + typing

  useEffect(() => {
    if (!inView) return;
    const t1 = window.setTimeout(() => setStage(1), reduce ? 0 : 400);
    const t2 = window.setTimeout(() => setStage(2), reduce ? 0 : 1300);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [inView, reduce]);

  const { output, done } = useTypewriter(sample.text, stage >= 2, 26);

  return (
    <BentoCard title={content.title} text={content.text} className="lg:col-span-3" visualFirst>
      <div ref={ref} className="flex flex-col items-stretch gap-2">
        <div className="relative flex h-24 items-center justify-center rounded-tile border-2 border-dashed border-primary/30 bg-light/50">
          <AnimatePresence mode="wait">
            {stage === 0 ? (
              <motion.span
                key="empty"
                exit={{ opacity: 0 }}
                className="flex items-center gap-2 text-sm font-bold text-primary/70"
              >
                <ImagePlus aria-hidden className="size-5" />
              </motion.span>
            ) : (
              <motion.span
                key="photo"
                initial={{ opacity: 0, y: -24, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.6, ease: easeBrand }}
                className="flex items-center gap-3 rounded-2xl bg-white px-3 py-2 shadow-soft"
              >
                <ProductArt kind="blender" className="size-10" />
                <span className="text-[13px] font-bold text-navy/70">{content.dropLabel}</span>
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <ArrowDown aria-hidden className="mx-auto size-4 text-navy/25" />
        <div className="rounded-tile bg-soft-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-[12px] font-bold text-white">
              <Sparkles aria-hidden className="size-3.5" />
              {content.detected}: {content.product}
            </span>
            <IllustrativeTag label={illustrative} />
          </div>
          <p className="sr-only" lang={sample.lang}>
            {sample.text}
          </p>
          <p
            aria-hidden="true"
            lang={sample.lang}
            dir={sample.dir}
            className="mt-3 min-h-[4.2em] text-right text-[14px] font-medium leading-relaxed text-navy"
          >
            {output}
            {stage >= 2 && !done && (
              <span className="ms-0.5 inline-block h-[1.1em] w-[2px] translate-y-[0.2em] animate-pulse bg-primary" />
            )}
          </p>
        </div>
      </div>
    </BentoCard>
  );
}
