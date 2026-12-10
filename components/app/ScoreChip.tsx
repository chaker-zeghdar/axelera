import { cn } from "@/lib/cn";

/**
 * Winning score chip. ≥ 70 filled blue, 40–69 blue outline, < 40 grey. The number is always
 * shown, so colour is never the only signal. The fill is the deep token, not primary: white
 * on primary is 4.2:1, under AA for small text (same rule as the landing page).
 */
export function ScoreChip({
  score,
  className,
  label,
}: {
  score: number;
  className?: string;
  label?: string;
}) {
  const tier = score >= 70 ? "high" : score >= 40 ? "mid" : "low";
  return (
    <span
      aria-label={label ? `${label} ${score}` : undefined}
      className={cn(
        "inline-flex min-w-[2.75rem] items-center justify-center rounded-full px-2.5 py-1 text-sm font-bold tabular-nums",
        tier === "high" && "bg-deep text-white shadow-[0_6px_16px_-8px_rgba(8,127,209,0.9)]",
        tier === "mid" && "border-[1.5px] border-deep bg-white text-deep",
        tier === "low" && "bg-slate-100 text-slate-700",
        className,
      )}
    >
      {score}
    </span>
  );
}
