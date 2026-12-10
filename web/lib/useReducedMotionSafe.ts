"use client";

import { useMediaQuery } from "./useMediaQuery";

/**
 * `prefers-reduced-motion`, hydration-safe: false on the server and during
 * hydration, then the real value.
 */
export function useReducedMotionSafe(): boolean {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}
