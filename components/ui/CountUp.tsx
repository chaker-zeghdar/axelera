"use client";

import { useReducedMotionSafe } from "@/lib/useReducedMotionSafe";
import { animate, useInView } from "motion/react";
import { useEffect, useRef } from "react";

interface CountUpProps {
  to: number;
  /** Seconds. */
  duration?: number;
  delay?: number;
  format?: (value: number) => string;
  className?: string;
}

const defaultFormat = (value: number) => Math.round(value).toString();

/**
 * Counts from 0 to `to` when scrolled into view. Server/no-JS render shows the
 * final value; writes to the DOM directly so React does not re-render per frame.
 */
export function CountUp({
  to,
  duration = 1.4,
  delay = 0,
  format = defaultFormat,
  className,
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotionSafe();

  useEffect(() => {
    const node = ref.current;
    if (!node || !inView || reduce) return;
    const controls = animate(0, to, {
      duration,
      delay,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (value) => {
        node.textContent = format(value);
      },
    });
    return () => controls.stop();
  }, [inView, reduce, to, duration, delay, format]);

  return (
    <span ref={ref} className={className}>
      {format(to)}
    </span>
  );
}
