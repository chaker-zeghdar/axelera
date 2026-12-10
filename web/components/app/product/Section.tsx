import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export const SECTION_IDS = [
  "score",
  "wilayas",
  "creatives",
  "stores",
  "suppliers",
  "profit",
  "ad-kit",
  "results",
] as const;
export type SectionId = (typeof SECTION_IDS)[number];

/**
 * One product-page section: an anchor target (scroll margin clears the sticky top bar
 * and section nav), a heading, an optional intro and actions on the end side.
 */
export function ProductSection({
  id,
  title,
  intro,
  actions,
  children,
  className,
}: {
  id: SectionId;
  title: string;
  intro?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const headingId = `${id}-title`;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cn(
        "scroll-mt-[calc(var(--topbar-h,72px)+4.5rem)] rounded-[28px] bg-white p-4 shadow-soft sm:p-6",
        className,
      )}
    >
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 max-w-2xl">
          <h2 id={headingId} className="text-xl font-bold text-navy sm:text-2xl">
            {title}
          </h2>
          {intro ? <p className="mt-1 text-sm text-navy/70">{intro}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {children}
    </section>
  );
}
