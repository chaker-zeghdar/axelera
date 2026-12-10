"use client";

import { useReducedMotionSafe } from "@/lib/useReducedMotionSafe";
import { motion, useInView, useScroll, useTransform } from "motion/react";
import { useRef, type CSSProperties, type ReactNode } from "react";
import { blurIn } from "@/lib/motion";

interface FloatingProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Parallax depth: px moved per 1000px scrolled (negative = rises faster). */
  depth?: number;
  /** Idle bob amplitude (px) and period (s). */
  bob?: number;
  period?: number;
  /** Entrance delay (s). */
  delay?: number;
  /** Slow rotation drift range in degrees, for 3D objects. */
  drift?: number;
  rotate?: number;
}

/**
 * Wraps a decorative element with three layers of motion:
 * blur-in entrance → scroll parallax → idle float.
 * Reduced motion: static, fade only. The idle float runs only while on screen:
 * an endless loop off screen costs main-thread frames for nothing.
 */
export function Floating({
  children,
  className,
  style,
  depth = -120,
  bob = 8,
  period = 5,
  delay = 0,
  drift = 0,
  rotate = 0,
}: FloatingProps) {
  const reduce = useReducedMotionSafe();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "120px" });
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 1000], [0, reduce ? 0 : depth]);
  const r = useTransform(scrollY, [0, 1000], [rotate, reduce ? rotate : rotate + drift]);

  return (
    <motion.div
      ref={ref}
      className={className}
      style={{ ...style, y, rotate: r }}
      variants={blurIn}
      custom={delay}
      initial="hidden"
      animate="visible"
    >
      <motion.div
        animate={reduce || !inView ? { y: 0 } : { y: [0, -bob, 0] }}
        transition={
          reduce || !inView
            ? { duration: 0.4 }
            : { duration: period, delay: delay + 0.8, repeat: Infinity, ease: "easeInOut" }
        }
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
