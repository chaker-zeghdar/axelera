"use client";

import { Gauge } from "lucide-react";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { cn } from "@/lib/cn";

/** Shown when the worker answers 402: the monthly budget is used up. */
export function BudgetBanner({ className }: { className?: string }) {
  const { t } = useLocale();
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-3 rounded-[20px] border border-amber-300 bg-amber-50 px-4 py-3.5 text-amber-950",
        className,
      )}
    >
      <Gauge className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div>
        <p className="font-bold">{t.spend.limitReached}</p>
        <p className="mt-0.5 text-sm">{t.spend.limitBody}</p>
      </div>
    </div>
  );
}
