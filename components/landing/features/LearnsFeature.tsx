"use client";

import { Check, RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { IllustrativeTag } from "@/components/ui/Tag";
import type { FeaturesContent } from "@/content/types";
import { cn } from "@/lib/cn";
import { easeBrand } from "@/lib/motion";
import { BentoCard } from "./BentoCard";

type Outcome = "delivered" | "returned";

/** Toy demo: logging an outcome nudges the illustrative score up or down. */
export function LearnsFeature({
  content,
  illustrative,
}: {
  content: FeaturesContent["learns"];
  illustrative: string;
}) {
  const [score, setScore] = useState(content.startScore);
  const [log, setLog] = useState<{ id: number; outcome: Outcome }[]>([]);

  function record(outcome: Outcome) {
    setScore((s) => Math.min(99, Math.max(1, s + (outcome === "delivered" ? 1 : -1))));
    setLog((l) => [{ id: Date.now(), outcome }, ...l].slice(0, 3));
  }

  return (
    <BentoCard
      title={content.title}
      text={content.text}
      className="md:col-span-2 lg:col-span-3"
      visualFirst
    >
      <div className="grid grid-cols-1 gap-4 rounded-tile bg-soft-white p-4 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => record("delivered")}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-bold text-white transition-colors hover:bg-deep"
            >
              <Check aria-hidden className="size-4" />
              {content.delivered}
            </button>
            <button
              type="button"
              onClick={() => record("returned")}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-navy/10 bg-white px-4 text-sm font-bold text-navy transition-colors hover:border-amber-300"
            >
              <RotateCcw aria-hidden className="size-4 text-amber-600" />
              {content.returned}
            </button>
          </div>
          <ul className="flex min-h-8 flex-wrap gap-1.5" aria-label={content.logged}>
            <AnimatePresence initial={false}>
              {log.map((entry) => (
                <motion.li
                  key={entry.id}
                  layout
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.3, ease: easeBrand }}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[11px] font-bold",
                    entry.outcome === "delivered"
                      ? "bg-light text-primary"
                      : "bg-amber-50 text-amber-800",
                  )}
                >
                  {entry.outcome === "delivered" ? content.delivered : content.returned}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
        <div className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-soft sm:flex-col sm:items-end">
          <div className="text-end">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy/55">
              {content.scoreLabel}
            </p>
            <p className="text-3xl font-bold tabular-nums text-navy" aria-live="polite">
              <motion.span
                key={score}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="inline-block"
              >
                {score}
              </motion.span>
            </p>
          </div>
          <IllustrativeTag label={illustrative} />
        </div>
      </div>
    </BentoCard>
  );
}
