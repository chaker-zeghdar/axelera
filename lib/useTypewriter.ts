"use client";

import { useEffect, useState } from "react";
import { useReducedMotionSafe } from "./useReducedMotionSafe";

/**
 * Types `text` out character by character while `active` is true.
 * Restarts whenever `text` changes. Reduced motion: shows the full text at once.
 */
export function useTypewriter(
  text: string,
  active: boolean,
  speedMs = 22,
): { output: string; done: boolean } {
  const reduce = useReducedMotionSafe();
  const chars = Array.from(text); // keeps emoji and Arabic clusters intact
  const [count, setCount] = useState(0);
  const [prevText, setPrevText] = useState(text);

  if (prevText !== text) {
    setPrevText(text);
    setCount(0);
  }

  const instant = reduce;

  useEffect(() => {
    if (!active || instant || count >= chars.length) return;
    const id = window.setTimeout(() => setCount((c) => c + 1), speedMs);
    return () => window.clearTimeout(id);
  }, [active, instant, count, chars.length, speedMs]);

  const shown = instant ? chars.length : count;
  return { output: chars.slice(0, shown).join(""), done: shown >= chars.length };
}
