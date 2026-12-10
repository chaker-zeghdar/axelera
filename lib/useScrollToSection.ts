"use client";

import { useLenis } from "lenis/react";
import { useCallback } from "react";
import { useReducedMotionSafe } from "./useReducedMotionSafe";

/** Offset that keeps section titles clear of the floating navbar. */
export const NAV_OFFSET = 96;

/**
 * Sections below the fold use `content-visibility: auto` (see globals.css), so until
 * they render their heights are estimates. Render them all before measuring a target;
 * once each has rendered, `contain-intrinsic-size: auto` remembers its real size.
 */
function renderAllSections() {
  const root = document.documentElement;
  root.classList.add("cv-all");
  return () => root.classList.remove("cv-all");
}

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

      const restore = renderAllSections();
      const focusTarget = () => {
        restore();
        if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      };

      if (lenis) {
        lenis.resize();
        lenis.scrollTo(target, {
          offset: -NAV_OFFSET,
          duration: 1.2,
          immediate: reduce,
          onComplete: focusTarget,
        });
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
