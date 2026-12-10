"use client";

import { motion } from "motion/react";
import { ProductArt } from "@/components/landing/hero/ProductArt";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { IllustrativeTag } from "@/components/ui/Tag";
import type { FeaturesContent } from "@/content/types";
import { easeBrand } from "@/lib/motion";
import { BentoCard } from "./BentoCard";

export function ScoreFeature({
  content,
  illustrative,
}: {
  content: FeaturesContent["score"];
  illustrative: string;
}) {
  return (
    <BentoCard title={content.title} text={content.text} className="md:col-span-2 lg:col-span-4">
      <div className="grid grid-cols-1 gap-5 rounded-tile bg-soft-white p-5 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-8">
        <div className="flex items-center gap-4">
          <span className="flex size-16 items-center justify-center rounded-2xl bg-white shadow-soft">
            <ProductArt kind="blender" className="size-12" />
          </span>
          <div>
            <p className="font-bold text-navy">{content.product}</p>
            <p className="text-[13px] text-navy/70">{content.meta}</p>
            <div className="mt-2">
              <IllustrativeTag label={illustrative} />
            </div>
          </div>
          <div className="ms-auto sm:ms-6">
            <ScoreRing value={content.score} size={96} stroke={8} label={content.scoreLabel} />
          </div>
        </div>
        <ul className="flex flex-col gap-3">
          {content.breakdown.map((item, i) => (
            <li
              key={item.label}
              className="grid grid-cols-[96px_1fr_32px] items-center gap-3 text-[13px]"
            >
              <span className="font-bold text-navy/70">{item.label}</span>
              <span className="h-2 overflow-hidden rounded-full bg-light">
                <motion.span
                  className="block h-full origin-left rounded-full bg-gradient-to-r from-accent to-primary rtl:origin-right"
                  style={{ width: `${item.value}%` }}
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true, amount: 0.8 }}
                  transition={{ duration: 1, delay: 0.2 + i * 0.12, ease: easeBrand }}
                />
              </span>
              <span className="text-end font-bold tabular-nums text-navy">{item.value}</span>
            </li>
          ))}
        </ul>
      </div>
    </BentoCard>
  );
}
