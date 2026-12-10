"use client";

import { AlertTriangle } from "lucide-react";
import { motion } from "motion/react";
import { IllustrativeTag } from "@/components/ui/Tag";
import type { FeaturesContent } from "@/content/types";
import { cn } from "@/lib/cn";
import { easeBrand } from "@/lib/motion";
import { BentoCard } from "./BentoCard";

export function SaturationFeature({
  content,
  illustrative,
}: {
  content: FeaturesContent["saturation"];
  illustrative: string;
}) {
  const max = Math.max(...content.bars.map((b) => b.pages));
  return (
    <BentoCard title={content.title} text={content.text} className="lg:col-span-2" visualFirst>
      <div className="flex flex-col gap-4">
        <motion.div
          initial={{ opacity: 0, x: 48, filter: "blur(8px)" }}
          whileInView={{ opacity: 1, x: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
          viewport={{ once: true, amount: 0.8 }}
          transition={{ duration: 0.8, delay: 0.2, ease: easeBrand }}
          className="flex items-start gap-3 rounded-tile border border-amber-200 bg-amber-50 p-4"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
            <AlertTriangle aria-hidden className="size-4" />
          </span>
          <div>
            <p className="label-caps text-amber-800">{content.alertTitle}</p>
            <p className="mt-1 text-[14px] font-bold leading-snug text-navy">{content.alertText}</p>
          </div>
        </motion.div>
        <div className="rounded-tile bg-soft-white p-4">
          <div className="mb-3 flex justify-end">
            <IllustrativeTag label={illustrative} />
          </div>
          <ul className="flex flex-col gap-2.5">
            {content.bars.map((bar, i) => (
              <li
                key={bar.label}
                className="grid grid-cols-[64px_1fr_auto] items-center gap-3 text-[13px]"
              >
                <span className="font-bold text-navy/70">{bar.label}</span>
                <span className="h-2 overflow-hidden rounded-full bg-white">
                  <motion.span
                    className={cn(
                      "block h-full origin-left rounded-full rtl:origin-right",
                      i === 0 ? "bg-amber-400" : "bg-primary",
                    )}
                    style={{ width: `${(bar.pages / max) * 100}%` }}
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.9, delay: 0.4 + i * 0.15, ease: easeBrand }}
                  />
                </span>
                <span className="font-bold tabular-nums text-navy">
                  {bar.pages} {content.pagesLabel}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </BentoCard>
  );
}
