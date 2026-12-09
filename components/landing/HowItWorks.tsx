"use client";

import { MapPin } from "lucide-react";
import { motion, useScroll, useSpring } from "motion/react";
import { useRef, useState, type ReactNode } from "react";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { IllustrativeTag } from "@/components/ui/Tag";
import { adSamples } from "@/content/samples";
import type { HowItWorksContent } from "@/content/types";
import { cn } from "@/lib/cn";
import { formatDa } from "@/lib/format";
import { easeBrand } from "@/lib/motion";
import { useReducedMotionSafe } from "@/lib/useReducedMotionSafe";
import { AdCopyCard } from "./shared/AdCopyCard";

/* ---------- Mini UIs ---------- */

function ChipGroup({
  label,
  options,
  icon,
}: {
  label: string;
  options: string[];
  icon?: ReactNode;
}) {
  const [selected, setSelected] = useState(0);
  return (
    <div role="group" aria-label={label}>
      <p className="label-caps text-navy/50">{label}</p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {options.map((option, i) => (
          <button
            key={option}
            type="button"
            aria-pressed={i === selected}
            onClick={() => setSelected(i)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-bold transition-colors duration-300",
              i === selected
                ? "border-primary bg-primary text-white shadow-[0_10px_20px_-12px_rgba(8,127,209,.9)]"
                : "border-navy/10 bg-white text-navy/70 hover:border-primary/40 hover:text-navy",
            )}
          >
            {icon}
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}

function PickUI({ content }: { content: HowItWorksContent["pick"] }) {
  return (
    <div className="flex flex-col gap-5 rounded-tile bg-white p-5 shadow-soft">
      <ChipGroup label={content.nicheLabel} options={content.niches} />
      <ChipGroup
        label={content.wilayaLabel}
        options={content.wilayas}
        icon={<MapPin aria-hidden className="size-3.5" />}
      />
    </div>
  );
}

function RankUI({
  content,
  illustrative,
}: {
  content: HowItWorksContent["rank"];
  illustrative: string;
}) {
  return (
    <div className="rounded-tile bg-white p-3 shadow-soft">
      <div className="flex justify-end px-2 pb-1 pt-1">
        <IllustrativeTag label={illustrative} />
      </div>
      <ol className="flex flex-col gap-1.5">
        {content.rows.map((row, i) => (
          <motion.li
            key={row.name}
            initial={{ opacity: 0, x: 16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 0.6, delay: 0.1 * i, ease: easeBrand }}
            className={cn(
              "flex items-center gap-3 rounded-2xl px-3 py-3",
              i === 0 ? "bg-light" : "bg-soft-white",
            )}
          >
            <span className="w-5 text-sm font-bold text-navy/40">{i + 1}</span>
            <span className="flex-1 truncate text-[14px] font-bold text-navy">{row.name}</span>
            <span
              className={cn(
                "rounded-full px-2.5 py-1 text-[13px] font-bold",
                i === 0 ? "bg-primary text-white" : "bg-white text-navy",
              )}
            >
              {row.score}
            </span>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}

function ProfitUI({
  content,
  illustrative,
}: {
  content: HowItWorksContent["profit"];
  illustrative: string;
}) {
  const total = content.lines.reduce((sum, line) => sum + line.amount, 0);
  return (
    <div className="relative rounded-tile bg-white p-5 shadow-soft">
      <div className="flex justify-end">
        <IllustrativeTag label={illustrative} />
      </div>
      <dl className="mt-2 flex flex-col gap-2 font-medium">
        {content.lines.map((line) => (
          <div key={line.label} className="flex items-baseline justify-between gap-4 text-[14px]">
            <dt className="text-navy/65">{line.label}</dt>
            <dd
              className={cn(
                "font-bold tabular-nums",
                line.amount < 0 ? "text-navy/80" : "text-navy",
              )}
            >
              {formatDa(line.amount)}
            </dd>
          </div>
        ))}
        <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-dashed border-navy/15 pt-3">
          <dt className="text-[14px] font-bold text-navy">{content.totalLabel}</dt>
          <dd className="text-xl font-bold tabular-nums text-primary">
            {formatDa(total, { signed: true })}
          </dd>
        </div>
      </dl>
    </div>
  );
}

/* ---------- Section ---------- */

export function HowItWorks({
  content,
  illustrative,
}: {
  content: HowItWorksContent;
  illustrative: string;
}) {
  const reduce = useReducedMotionSafe();
  const listRef = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: listRef, offset: ["start 0.65", "end 0.55"] });
  const fill = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.3 });

  const uis: ReactNode[] = [
    <PickUI key="pick" content={content.pick} />,
    <RankUI key="rank" content={content.rank} illustrative={illustrative} />,
    <ProfitUI key="profit" content={content.profit} illustrative={illustrative} />,
    <AdCopyCard
      key="launch"
      compact
      samples={adSamples}
      illustrative={illustrative}
      labels={{ title: content.launch.productLine, tabsLabel: content.steps[3].title }}
      className="shadow-soft"
    />,
  ];

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-title"
      className="bg-grid relative py-24 sm:py-32"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading head={content} id="how-title" />

        <div className="relative mt-14 lg:mt-20">
          {/* Scroll-linked progress line */}
          <div
            aria-hidden="true"
            className="absolute bottom-10 start-[19px] top-10 hidden w-[3px] rounded-full bg-navy/[0.07] md:block"
          >
            <motion.div
              className="h-full w-full origin-top rounded-full bg-gradient-to-b from-accent to-primary"
              style={{ scaleY: reduce ? 1 : fill }}
            />
          </div>

          <ol ref={listRef} className="flex flex-col gap-6 md:gap-8">
            {content.steps.map((step, i) => {
              const number = String(i + 1).padStart(2, "0");
              return (
                <li key={step.title} className="relative md:ps-16">
                  {/* Node on the line */}
                  <span
                    aria-hidden="true"
                    className="absolute start-[9px] top-10 hidden size-[23px] items-center justify-center rounded-full border-[3px] border-soft-white bg-primary md:flex"
                  />
                  <Reveal className="relative overflow-hidden rounded-card border border-navy/[0.06] bg-soft-white/80 p-6 backdrop-blur-sm sm:p-8">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-6 start-2 select-none text-[8rem] font-bold leading-none tracking-tighter text-navy/[0.05] sm:text-[10rem]"
                    >
                      {number}
                    </span>
                    <div className="relative grid items-center gap-8 lg:grid-cols-[1fr_1.1fr] lg:gap-12">
                      <div>
                        <span className="label-caps inline-flex rounded-full bg-primary px-3 py-1 text-white">
                          {content.stepLabel} {number}
                        </span>
                        <h3 className="mt-4 text-2xl text-navy sm:text-[1.75rem]">{step.title}</h3>
                        <p className="mt-2 max-w-sm text-navy/70">{step.text}</p>
                      </div>
                      <div>{uis[i]}</div>
                    </div>
                  </Reveal>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
