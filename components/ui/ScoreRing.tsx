"use client";

import { useReducedMotionSafe } from "@/lib/useReducedMotionSafe";
import { motion } from "motion/react";
import { useId } from "react";
import { CountUp } from "./CountUp";

interface ScoreRingProps {
  value: number;
  /** Diameter in px. */
  size?: number;
  stroke?: number;
  /** Seconds before the ring starts filling. */
  delay?: number;
  label?: string;
  /** Full accessible name, replacing the English "label: N out of 100" (dashboard i18n). */
  ariaLabel?: string;
}

/** Circular gauge (0–100) that fills and counts up when it enters the view. */
export function ScoreRing({
  value,
  size = 76,
  stroke = 7,
  delay = 0,
  label,
  ariaLabel,
}: ScoreRingProps) {
  const reduce = useReducedMotionSafe();
  const gradientId = `ring-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const r = (size - stroke) / 2;
  const progress = Math.max(0, Math.min(100, value)) / 100;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        role="img"
        aria-label={ariaLabel ?? (label ? `${label}: ${value} out of 100` : `${value} out of 100`)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--accent)" />
            <stop offset="1" stopColor="var(--primary)" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--light)"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          initial={{ pathLength: reduce ? progress : 0 }}
          whileInView={{ pathLength: progress }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 1.4, delay, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <span
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center font-bold tracking-tight text-navy"
        style={{ fontSize: size * 0.3 }}
      >
        <CountUp to={value} delay={delay} />
      </span>
    </div>
  );
}
