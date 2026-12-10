"use client";

import { ReactLenis } from "lenis/react";
import { MotionConfig } from "motion/react";
import { useMemo, type ReactNode } from "react";
import { useReducedMotionSafe } from "@/lib/useReducedMotionSafe";

/**
 * Lenis smooth scrolling for the whole page, plus a global Motion config that
 * honours the user's reduced-motion setting. With reduced motion Lenis stays
 * mounted (so the tree never remounts) but scrolls natively, without easing.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const reduce = useReducedMotionSafe();
  const options = useMemo(
    () => ({ lerp: reduce ? 1 : 0.1, smoothWheel: !reduce, anchors: false }),
    [reduce],
  );
  return (
    <MotionConfig reducedMotion="user">
      <ReactLenis root options={options}>
        {children}
      </ReactLenis>
    </MotionConfig>
  );
}
