import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface BentoCardProps {
  title: string;
  text: string;
  children: ReactNode;
  className?: string;
  /** Visual first (above the text) or after it. */
  visualFirst?: boolean;
}

/** A bento tile: title + one line, and a live mini-UI. Lifts on hover. */
export function BentoCard({
  title,
  text,
  children,
  className,
  visualFirst = false,
}: BentoCardProps) {
  const copy = (
    <div>
      <h3 className="text-xl text-navy">{title}</h3>
      <p className="mt-1.5 max-w-md text-[15px] text-navy/70">{text}</p>
    </div>
  );
  return (
    <article
      className={cn(
        "group flex flex-col gap-6 overflow-hidden rounded-card border border-navy/[0.06] bg-white p-6 shadow-soft sm:p-7",
        "transition-[transform,box-shadow] duration-500 ease-brand hover:-translate-y-1 hover:shadow-lift",
        className,
      )}
    >
      {visualFirst ? (
        <>
          <div className="flex flex-1 flex-col justify-center">{children}</div>
          {copy}
        </>
      ) : (
        <>
          {copy}
          <div className="flex flex-1 flex-col justify-end">{children}</div>
        </>
      )}
    </article>
  );
}
