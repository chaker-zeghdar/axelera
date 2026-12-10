"use client";

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Skeleton } from "@/components/app/PageSkeletons";
import { cn } from "@/lib/cn";

/** One KPI: icon, label, a big value and a hint line. Loading shows a matching skeleton. */
export function KpiTile({
  icon: Icon,
  label,
  value,
  hint,
  loading = false,
  className,
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  loading?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-[24px] bg-white p-4 shadow-soft transition duration-300 ease-brand hover:-translate-y-0.5 sm:p-5",
        className,
      )}
    >
      <div className="flex items-center gap-2.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-light text-deep">
          <Icon className="size-4" aria-hidden />
        </span>
        <p className="min-w-0 text-sm font-bold leading-tight text-navy/75">{label}</p>
      </div>
      {loading ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-20" />
          <Skeleton className="h-3 w-28" />
        </div>
      ) : (
        <div className="min-w-0">
          <p className="text-[1.75rem] font-bold leading-none tabular-nums text-navy">{value}</p>
          {hint ? <p className="mt-2 text-xs text-navy/65">{hint}</p> : null}
        </div>
      )}
    </div>
  );
}
