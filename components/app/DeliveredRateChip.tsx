import { isolate } from "@/lib/bidi";
import { cn } from "@/lib/cn";
import { formatRate } from "@/lib/money";

/**
 * Delivered-rate chip: ≥ 80% filled deep, 60–79% deep outline, below grey.
 * The number is always written, so colour only reinforces it.
 */
export function DeliveredRateChip({ rate, className }: { rate: number; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex min-w-[3.25rem] justify-center rounded-full px-2 py-0.5 text-xs font-bold tabular-nums",
        rate >= 0.8
          ? "bg-deep text-white"
          : rate >= 0.6
            ? "border-[1.5px] border-deep text-deep"
            : "bg-slate-100 text-slate-700",
        className,
      )}
    >
      {isolate(formatRate(rate))}
    </span>
  );
}
