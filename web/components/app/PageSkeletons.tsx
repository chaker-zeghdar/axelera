import { cn } from "@/lib/cn";

/** A shimmering placeholder block. Decorative: screen readers get the region's aria-busy. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-2xl bg-navy/[0.07]", className)} />;
}

export function CardGridSkeleton({ count = 6, className }: { count?: number; className?: string }) {
  return (
    <div
      aria-busy="true"
      className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3", className)}
    >
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="rounded-[28px] bg-white p-4 shadow-soft">
          <Skeleton className="aspect-[4/3] w-full rounded-[20px]" />
          <Skeleton className="mt-4 h-4 w-2/3" />
          <Skeleton className="mt-2 h-3 w-1/3" />
        </div>
      ))}
    </div>
  );
}

export function ListSkeleton({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div aria-busy="true" className={cn("flex flex-col gap-3", className)}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="size-10 shrink-0 rounded-xl" />
          <div className="flex-1">
            <Skeleton className="h-3.5 w-3/5" />
            <Skeleton className="mt-2 h-3 w-2/5" />
          </div>
          <Skeleton className="h-7 w-12 rounded-full" />
        </div>
      ))}
    </div>
  );
}

/** Mirrors the dashboard shell while the first render streams in. */
export function ShellSkeleton() {
  return (
    <div aria-busy="true" className="flex min-h-dvh bg-soft-white">
      <div className="hidden w-[264px] shrink-0 bg-navy lg:block" />
      <div className="flex-1">
        <div className="h-[72px] border-b border-navy/[0.06] bg-white/80" />
        <div className="mx-auto max-w-[1280px] p-4 sm:p-6 lg:p-8">
          <Skeleton className="h-8 w-56" />
          <CardGridSkeleton className="mt-6" />
        </div>
      </div>
    </div>
  );
}
