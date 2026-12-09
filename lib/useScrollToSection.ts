"use client";

import { useLenis } from "lenis/react";
import { useCallback } from "react";
import { useReducedMotionSafe } from "./useReducedMotionSafe";

/** Offset that keeps section titles clear of the floating navbar. */
export const NAV_OFFSET = 96;

/**
 * Smooth-scrolls to an element id with Lenis, falling back to native scrolling
 * (reduced motion, or Lenis not mounted). Moves focus to the target for
 * keyboard and screen-reader users.
 */
export function useScrollToSection() {
  const lenis = useLenis();
  const reduce = useReducedMotionSafe();

  return useCallback(
    (id: string) => {
      const target = document.getElementById(id);
      if (!target) return;

      const focusTarget = () => {
        if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      };

      if (lenis) {
        lenis.scrollTo(target, {
          offset: -NAV_OFFSET,
          duration: 1.2,
          immediate: reduce,
          onComplete: focusTarget,
        });
        if (reduce) focusTarget();
      } else {
        const top = target.getBoundingClientRect().top + window.scrollY - NAV_OFFSET;
        window.scrollTo({ top, behavior: "auto" });
        focusTarget();
      }
      history.replaceState(null, "", `#${id}`);
    },
    [lenis, reduce],
  );
}
