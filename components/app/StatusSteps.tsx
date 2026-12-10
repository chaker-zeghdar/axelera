"use client";

import { Check } from "lucide-react";
import { motion } from "motion/react";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { cn } from "@/lib/cn";

/**
 * The search progress: a list of steps, each done / current / upcoming. `current` is the
 * index of the step in progress; past the last index everything is done.
 */
export function StatusSteps({
  steps,
  current,
  className,
}: {
  steps: readonly string[];
  current: number;
  className?: string;
}) {
  const { t } = useLocale();
  return (
    <ol aria-label={t.search.steps.label} className={cn("flex flex-col gap-1", className)}>
      {steps.map((label, i) => {
        const state = i < current ? "done" : i === current ? "current" : "upcoming";
        return (
          <li
            key={i}
            aria-current={state === "current" ? "step" : undefined}
            className="flex items-center gap-3 py-1.5"
          >
            <span className="relative grid size-7 shrink-0 place-items-center">
              {state === "current" ? (
                <motion.span
                  aria-hidden
                  className="absolute inset-0 rounded-full bg-primary/20"
                  animate={{ scale: [1, 1.35, 1], opacity: [0.8, 0, 0.8] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                />
              ) : null}
              <motion.span
                aria-hidden
                layout
                className={cn(
                  "relative grid size-7 place-items-center rounded-full border-2 transition-colors duration-300",
                  state === "done" && "border-deep bg-deep text-white",
                  state === "current" && "border-primary bg-white",
                  state === "upcoming" && "border-navy/15 bg-white",
                )}
              >
                {state === "done" ? (
                  <motion.span
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.25 }}
                  >
                    <Check className="size-4" strokeWidth={3} />
                  </motion.span>
                ) : state === "current" ? (
                  <span className="size-2.5 rounded-full bg-primary" />
                ) : null}
              </motion.span>
            </span>
            <span
              className={cn(
                "text-[15px] transition-colors duration-300",
                state === "upcoming" ? "text-navy/60" : "font-bold text-navy",
              )}
            >
              {label}
              <span className="sr-only"> ({t.search.steps.state[state]})</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
