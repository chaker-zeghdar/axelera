import type { Transition, Variants } from "motion/react";

/** Brand easing: fast start, calm landing. */
export const easeBrand = [0.22, 1, 0.36, 1] as const;

export const transitionBrand: Transition = { duration: 0.7, ease: easeBrand };

/**
 * Headings and cards arrive from a soft blur. Pass a delay (s) via `custom`.
 * The filter is removed once the reveal ends: a leftover `blur(0px)` keeps descendant
 * animations off the compositor and makes Chrome re-layerize the page every frame.
 */
export const blurIn: Variants = {
  hidden: { opacity: 0, y: 24, filter: "blur(12px)" },
  visible: (delay: number = 0) => ({
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { ...transitionBrand, delay },
    transitionEnd: { filter: "none" },
  }),
};

/**
 * Like blurIn, but the element is painted from the first frame (soft and faint, never
 * invisible). Use it for the largest above-the-fold text, so LCP is not held back by
 * the entrance animation.
 */
export const focusIn: Variants = {
  hidden: { opacity: 0.3, y: 10, filter: "blur(8px)" },
  visible: (delay: number = 0) => ({
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { ...transitionBrand, delay },
    transitionEnd: { filter: "none" },
  }),
};

/** Reduced-motion fallback: a simple fade, no movement or blur. */
export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: (delay: number = 0) => ({
    opacity: 1,
    transition: { duration: 0.4, ease: "linear", delay },
  }),
};

/** Parent container that staggers its children. */
export const stagger = (delayChildren = 0, staggerChildren = 0.08): Variants => ({
  hidden: {},
  visible: { transition: { delayChildren, staggerChildren } },
});

/** 3D tilt-in: perspective container + rotateX range (degrees). */
export const TILT_PERSPECTIVE = 1200;
export const TILT_FROM_DEG = 28;

/** Idle float for tags and satellites: bob amplitude in px and duration in s. */
export function idleFloat(
  amplitude: number,
  duration: number,
  delay: number,
): {
  animate: { y: number[] };
  transition: Transition;
} {
  return {
    animate: { y: [0, -amplitude, 0] },
    transition: { duration, delay, repeat: Infinity, ease: "easeInOut" },
  };
}

/** Dashboard variants: same blur-in as the landing page, but faster (it's a work tool). */
export const appBlurIn: Variants = {
  hidden: { opacity: 0, y: 12, filter: "blur(8px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.4, ease: easeBrand },
    transitionEnd: { filter: "none" },
  },
};

export const appStagger: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
};
