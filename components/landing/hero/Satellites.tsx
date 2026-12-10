"use client";

import { useReducedMotionSafe } from "@/lib/useReducedMotionSafe";
import { AlertTriangle, TrendingUp } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { CountUp } from "@/components/ui/CountUp";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { IllustrativeTag } from "@/components/ui/Tag";
import type { HeroContent } from "@/content/landing";
import { cn } from "@/lib/cn";
import { easeBrand } from "@/lib/motion";
import { ProductArt } from "./ProductArt";

type Satellites = HeroContent["satellites"];

function GlassCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "rounded-tile border border-white bg-white/95 p-4 shadow-[0_30px_60px_-28px_rgba(16,27,115,.5)] backdrop-blur-md",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function ProductSatellite({
  data,
  illustrative,
  delay,
}: {
  data: Satellites["product"];
  illustrative: string;
  delay: number;
}) {
  return (
    <GlassCard className="w-[200px] sm:w-[232px]">
      <div className="flex items-start justify-between gap-2">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-light to-white">
          <ProductArt kind="blender" className="size-11" />
        </span>
        <IllustrativeTag label={illustrative} />
      </div>
      <p className="mt-3 text-[15px] font-bold leading-tight text-navy">{data.name}</p>
      <p className="text-[11px] text-navy/70">{data.meta}</p>
      <div className="mt-3 flex items-center gap-3">
        <ScoreRing
          value={data.score}
          size={58}
          stroke={6}
          delay={delay + 0.4}
          label={data.scoreLabel}
        />
        <p className="text-[11px] font-bold uppercase leading-snug tracking-[0.14em] text-navy/70">
          {data.scoreLabel}
        </p>
      </div>
    </GlassCard>
  );
}

export function DeliveredSatellite({
  data,
  illustrative,
  delay,
}: {
  data: Satellites["delivered"];
  illustrative: string;
  delay: number;
}) {
  const reduce = useReducedMotionSafe();
  return (
    <GlassCard className="w-[214px]">
      <div className="flex items-center justify-between gap-2">
        <p className="whitespace-nowrap text-[12px] font-bold text-navy/70">{data.label}</p>
        <IllustrativeTag label={illustrative} />
      </div>
      <p className="mt-2 text-[30px] font-bold leading-none tracking-tight text-navy">
        <CountUp to={data.value} delay={delay + 0.3} />%
      </p>
      <div className="mt-3 flex gap-1" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <motion.span
            key={i}
            className={cn(
              "h-2 flex-1 rounded-full",
              i < Math.round(data.value / 10) ? "bg-primary" : "bg-light",
            )}
            initial={{ opacity: reduce ? 1 : 0.2, scaleY: reduce ? 1 : 0.4 }}
            animate={{ opacity: 1, scaleY: 1 }}
            transition={{ duration: 0.5, delay: delay + 0.4 + i * 0.06, ease: easeBrand }}
          />
        ))}
      </div>
      <p className="mt-2 text-[11px] leading-snug text-navy/70">{data.note}</p>
    </GlassCard>
  );
}

export function ProfitSatellite({
  data,
  illustrative,
}: {
  data: Satellites["profit"];
  illustrative: string;
}) {
  return (
    <GlassCard className="w-[196px] sm:w-[214px]">
      <div className="flex items-center justify-between gap-2">
        <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-white">
          <TrendingUp className="size-4" aria-hidden />
        </span>
        <IllustrativeTag label={illustrative} />
      </div>
      <p className="mt-3 text-[12px] font-bold text-navy/70">{data.label}</p>
      <p className="text-[26px] font-bold leading-tight tracking-tight text-navy">{data.value}</p>
      <p className="text-[11px] text-navy/70">{data.note}</p>
    </GlassCard>
  );
}

export function SaturationSatellite({
  data,
  illustrative,
}: {
  data: Satellites["saturation"];
  illustrative: string;
}) {
  return (
    <div className="glass flex max-w-[340px] items-center gap-3 rounded-full py-2 ps-2 pe-4 shadow-[0_24px_50px_-24px_rgba(16,27,115,.5)]">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600">
        <AlertTriangle className="size-4" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-navy/70">
            {data.label}
          </span>
          <IllustrativeTag label={illustrative} className="!px-1.5" />
        </span>
        <span className="block text-[13px] font-bold leading-snug text-navy">{data.text}</span>
      </span>
    </div>
  );
}
