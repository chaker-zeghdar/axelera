"use client";

import { useLocale } from "@/components/app/providers/LocaleProvider";
import { cn } from "@/lib/cn";
import { isolate } from "@/lib/bidi";
import { formatUSD } from "@/lib/money";

/** This month's paid API spend vs `profiles.monthly_budget_usd`. */
export function SpendBar({
  spentUsd,
  budgetUsd,
  onDark = false,
  className,
}: {
  spentUsd: number;
  budgetUsd: number;
  onDark?: boolean;
  className?: string;
}) {
  const { t } = useLocale();
  const ratio = budgetUsd > 0 ? Math.min(1, spentUsd / budgetUsd) : 1;
  const reached = budgetUsd > 0 && spentUsd >= budgetUsd;
  const label = t.spend.of(isolate(formatUSD(spentUsd)), isolate(formatUSD(budgetUsd)));

  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className={cn("font-bold", onDark ? "text-white" : "text-navy")}>
          {t.spend.title}
        </span>
        <span className={cn("tabular-nums", onDark ? "text-white/75" : "text-navy/70")}>
          {label}
        </span>
      </div>
      <div
        role="meter"
        aria-label={t.spend.title}
        aria-valuemin={0}
        aria-valuemax={budgetUsd}
        aria-valuenow={Math.round(spentUsd * 100) / 100}
        aria-valuetext={reached ? `${label}. ${t.spend.limitReached}` : label}
        className={cn("mt-2 h-2 overflow-hidden rounded-full", onDark ? "bg-white/15" : "bg-light")}
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-700 ease-brand",
            reached
              ? "bg-amber-400"
              : "bg-gradient-to-r from-accent to-primary rtl:bg-gradient-to-l",
          )}
          style={{ width: `${Math.max(ratio * 100, 2)}%` }}
        />
      </div>
      {reached ? (
        <p
          className={cn(
            "mt-1.5 text-[11px] font-bold",
            onDark ? "text-amber-300" : "text-amber-700",
          )}
        >
          {t.spend.limitReached}
        </p>
      ) : null}
    </div>
  );
}
