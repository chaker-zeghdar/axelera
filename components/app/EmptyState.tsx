import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** A friendly empty state: a calm brand illustration, one sentence, one clear action. */
export function EmptyState({
  title,
  body,
  action,
  className,
  compact = false,
}: {
  title: string;
  body?: string;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        compact ? "gap-3 px-4 py-8" : "gap-4 px-6 py-14",
        className,
      )}
    >
      <EmptyArt className={compact ? "h-16" : "h-24"} />
      <div className="max-w-sm">
        <p className="text-base font-bold text-navy">{title}</p>
        {body ? <p className="mt-1 text-sm text-navy/70">{body}</p> : null}
      </div>
      {action}
    </div>
  );
}

/** Two soft A-strokes on a light tile with motion lines: the mark, at rest. */
function EmptyArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 96" className={cn("w-auto", className)} aria-hidden="true">
      <defs>
        <linearGradient id="empty-tile" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#EAF4FF" />
          <stop offset="1" stopColor="#F7F9FC" />
        </linearGradient>
      </defs>
      <rect x="8" y="6" width="104" height="84" rx="24" fill="url(#empty-tile)" />
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M${70 + i * 9} 82 L${92 + i * 9} 20`}
          stroke="#5BB4F5"
          strokeOpacity={0.35}
          strokeWidth="2"
          strokeLinecap="round"
        />
      ))}
      <path
        d="M30 70 L46 30 L62 70"
        stroke="#101B73"
        strokeOpacity={0.25}
        strokeWidth="8"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M46 70 L62 30 L78 70"
        stroke="#087FD1"
        strokeWidth="8"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
