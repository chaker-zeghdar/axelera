"use client";

import { useReducedMotionSafe } from "@/lib/useReducedMotionSafe";
import { motion, useScroll, useTransform } from "motion/react";
import { MotionLines } from "@/components/brand/MotionLines";

/** A soft cloud built from overlapping radial gradients (no blur filters → cheap to paint). */
function Cloud({ className, opacity = 0.7 }: { className: string; opacity?: number }) {
  return (
    <span aria-hidden="true" className={`absolute block ${className}`} style={{ opacity }}>
      <span className="absolute inset-0 rounded-[50%] bg-[radial-gradient(closest-side,#fff_0%,rgba(255,255,255,.75)_45%,rgba(255,255,255,0)_100%)]" />
      <span className="absolute -top-[30%] left-[18%] h-[90%] w-[48%] rounded-[50%] bg-[radial-gradient(closest-side,#fff_0%,rgba(255,255,255,.6)_50%,rgba(255,255,255,0)_100%)]" />
      <span className="absolute -top-[18%] left-[46%] h-[80%] w-[40%] rounded-[50%] bg-[radial-gradient(closest-side,#fff_0%,rgba(255,255,255,.55)_50%,rgba(255,255,255,0)_100%)]" />
    </span>
  );
}

/**
 * Hero atmosphere: sky gradient (primary → accent → light), a navy veil at the
 * top that keeps white text above AA contrast, clouds, faint grid and motion lines.
 */
export function HeroBackground() {
  const reduce = useReducedMotionSafe();
  const { scrollY } = useScroll();
  const slow = useTransform(scrollY, [0, 1000], [0, reduce ? 0 : 140]);
  const fast = useTransform(scrollY, [0, 1000], [0, reduce ? 0 : -90]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden [--solid:700px] sm:[--solid:640px] lg:[--solid:600px]"
      style={{
        background: [
          // Veil: deepens the top so white text stays readable.
          "linear-gradient(180deg, rgba(6,60,155,.62) 0px, rgba(6,60,155,.36) var(--solid), rgba(6,60,155,0) calc(var(--solid) + 220px))",
          // Sky: primary → accent → light → page ground.
          "linear-gradient(180deg, var(--primary) 0px, var(--primary) var(--solid), var(--accent) calc(var(--solid) + 260px), var(--light) calc(var(--solid) + 520px), var(--soft-white) calc(var(--solid) + 760px))",
        ].join(","),
      }}
    >
      {/* Faint grid, fading out towards the bottom */}
      <div className="bg-grid-light absolute inset-x-0 top-0 h-[1100px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_30%,#000_30%,transparent_80%)]" />

      {/* Motion lines */}
      <MotionLines
        className="absolute -right-10 top-10 h-[620px] w-[420px] opacity-90 rtl:-scale-x-100"
        count={8}
      />
      <MotionLines
        className="absolute -left-24 top-[38%] hidden h-[420px] w-[300px] opacity-60 md:block"
        count={5}
        opacity={0.12}
      />

      {/* Clouds: side banks near the top, a long bank where blue meets light */}
      <motion.div style={{ y: slow }} className="absolute inset-0">
        <Cloud className="-left-40 top-24 h-56 w-[30rem]" opacity={0.35} />
        <Cloud className="-right-44 top-56 h-64 w-[34rem]" opacity={0.3} />
      </motion.div>
      <motion.div style={{ y: fast }} className="absolute inset-0">
        <Cloud className="-left-32 top-[calc(var(--solid)+40px)] h-72 w-[40rem]" opacity={0.9} />
        <Cloud className="left-[30%] top-[calc(var(--solid)+150px)] h-64 w-[44rem]" opacity={0.7} />
        <Cloud className="-right-40 top-[calc(var(--solid)+20px)] h-80 w-[42rem]" opacity={0.85} />
      </motion.div>
    </div>
  );
}
