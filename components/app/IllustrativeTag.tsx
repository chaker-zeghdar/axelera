"use client";

import { useLocale } from "@/components/app/providers/LocaleProvider";
import { cn } from "@/lib/cn";

/** Shown on anything with is_demo / is_illustrative: never present demo numbers as real. */
export function IllustrativeTag({
  className,
  onDark = false,
}: {
  className?: string;
  onDark?: boolean;
}) {
  const { t } = useLocale();
  return (
    <span
      title={t.common.illustrativeHint}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em]",
        onDark ? "bg-white/15 text-white" : "bg-light text-deep",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn("size-1.5 rounded-full", onDark ? "bg-accent" : "bg-primary")}
      />
      {t.common.illustrative}
    </span>
  );
}
