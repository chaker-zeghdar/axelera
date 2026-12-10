"use client";

import { ArrowDown, RotateCcw } from "lucide-react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";
import { MotionLines } from "@/components/brand/MotionLines";
import { Icon } from "@/components/ui/Icon";
import { Reveal, RevealItem } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { FlowStep, OldWayContent } from "@/content/types";
import { cn } from "@/lib/cn";
import { useReducedMotionSafe } from "@/lib/useReducedMotionSafe";

/** One step of the guessing game: fades and desaturates as the reader scrolls past it. */
function OldStep({
  step,
  index,
  total,
  progress,
}: {
  step: FlowStep;
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const reduce = useReducedMotionSafe();
  const start = index / (total + 1);
  const end = (index + 1.4) / (total + 1);
  const opacity = useTransform(progress, [start, end], [1, reduce ? 1 : 0.38]);
  const filter = useTransform(
    progress,
    [start, end],
    ["grayscale(0)", reduce ? "grayscale(0)" : "grayscale(1)"],
  );

  return (
    <motion.li style={{ opacity, filter }} className="relative">
      <div
        className={cn(
          "flex items-center gap-3 rounded-tile border bg-white px-4 py-3.5",
          step.warn ? "border-amber-200 bg-amber-50/60" : "border-navy/[0.07]",
        )}
      >
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-xl",
            step.warn ? "bg-amber-100 text-amber-700" : "bg-soft-white text-navy/70",
          )}
        >
          <Icon name={step.icon} className="size-4" />
        </span>
        <span className="text-[15px] font-bold text-navy/80">{step.text}</span>
      </div>
      {index < total - 1 && <ArrowDown aria-hidden className="mx-auto my-1 size-4 text-navy/25" />}
    </motion.li>
  );
}

export function OldWay({ content }: { content: OldWayContent }) {
  const listRef = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: listRef, offset: ["start 0.75", "end 0.35"] });

  return (
    <section aria-labelledby="old-way-title" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading head={content} id="old-way-title" />

        <div className="mt-14 grid gap-6 lg:mt-20 lg:grid-cols-2 lg:gap-8">
          {/* The guessing game */}
          <Reveal className="rounded-card border border-navy/[0.06] bg-[#f1f3f8] p-6 sm:p-8">
            <h3 className="text-xl text-navy/80">{content.old.label}</h3>
            <p className="mt-1 text-sm text-navy/70">{content.old.caption}</p>
            <ol ref={listRef} className="mt-6 flex flex-col">
              {content.old.steps.map((step, i) => (
                <OldStep
                  key={step.text}
                  step={step}
                  index={i}
                  total={content.old.steps.length}
                  progress={scrollYProgress}
                />
              ))}
            </ol>
            <p className="mt-4 flex items-center justify-center gap-2 text-sm font-bold text-amber-700">
              <RotateCcw aria-hidden className="size-4" />
              {content.old.loop}
            </p>
          </Reveal>

          {/* With AXELERA */}
          <Reveal
            delay={0.1}
            className="relative isolate flex flex-col overflow-hidden rounded-card p-6 text-white shadow-lift sm:p-8"
          >
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10"
              style={{ background: "var(--gradient-brand)" }}
            />
            <MotionLines
              className="absolute -right-16 top-0 -z-10 h-full w-80"
              count={7}
              opacity={0.14}
            />
            <h3 className="text-xl">{content.next.label}</h3>
            <p className="mt-1 text-sm text-white/75">{content.next.caption}</p>
            <Reveal as="ol" group delay={0.2} className="my-auto flex flex-col gap-3 pt-6">
              {content.next.steps.map((step, i) => (
                <RevealItem as="li" key={step.text}>
                  <div className="flex items-center gap-3 rounded-tile border border-white/20 bg-white/10 px-4 py-3.5 backdrop-blur-sm">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-primary">
                      <Icon name={step.icon} className="size-4" />
                    </span>
                    <span className="text-[15px] font-bold">{step.text}</span>
                    <span className="ms-auto text-xs font-bold text-accent">0{i + 1}</span>
                  </div>
                </RevealItem>
              ))}
            </Reveal>
          </Reveal>
        </div>

        <Reveal
          as="p"
          className="mx-auto mt-12 max-w-2xl text-center text-lg font-bold text-navy sm:text-xl"
        >
          {content.footnote}
        </Reveal>
      </div>
    </section>
  );
}
