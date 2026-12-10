"use client";

import { useReducedMotionSafe } from "@/lib/useReducedMotionSafe";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { blurIn, fadeIn, stagger } from "@/lib/motion";

type RevealTag =
  "div" | "section" | "header" | "li" | "ul" | "ol" | "p" | "span" | "h2" | "h3" | "dl" | "tr";

interface RevealProps {
  children: ReactNode;
  as?: RevealTag;
  className?: string;
  /** Seconds before the reveal starts. */
  delay?: number;
  /** Treat as a stagger container: children should be <RevealItem>. */
  group?: boolean;
  /** Animate on mount instead of when scrolled into view. */
  onMount?: boolean;
  id?: string;
}

/** Blur-in reveal on scroll. Falls back to a plain fade for reduced motion. */
export function Reveal({
  children,
  as = "div",
  className,
  delay = 0,
  group = false,
  onMount = false,
  id,
}: RevealProps) {
  const reduce = useReducedMotionSafe();
  const MotionTag = motion[as];
  const variants = group ? stagger(delay) : reduce ? fadeIn : blurIn;

  const trigger = onMount
    ? { animate: "visible" as const }
    : { whileInView: "visible" as const, viewport: { once: true, amount: 0.25 } };

  return (
    <MotionTag
      id={id}
      className={className}
      variants={variants}
      custom={delay}
      initial="hidden"
      {...trigger}
    >
      {children}
    </MotionTag>
  );
}

/** A child of a `group` Reveal; inherits the stagger timing. */
export function RevealItem({
  children,
  as = "div",
  className,
}: {
  children: ReactNode;
  as?: RevealTag;
  className?: string;
}) {
  const reduce = useReducedMotionSafe();
  const MotionTag = motion[as];
  return (
    <MotionTag className={className} variants={reduce ? fadeIn : blurIn}>
      {children}
    </MotionTag>
  );
}
