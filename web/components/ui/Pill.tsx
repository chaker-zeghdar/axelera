import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface EyebrowProps {
  children: ReactNode;
  /** light: white pill on light grounds · glass: translucent pill on blue grounds. */
  tone?: "light" | "glass";
  className?: string;
}

/** Small uppercase label pill that opens every section. */
export function Eyebrow({ children, tone = "light", className }: EyebrowProps) {
  return (
    <span
      className={cn(
        "label-caps inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 max-sm:text-[10px] max-sm:tracking-[0.12em]",
        tone === "light" &&
          "border border-navy/10 bg-white text-navy shadow-[0_6px_18px_-10px_rgba(16,27,115,.35)]",
        tone === "glass" && "glass-dark text-white",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 rounded-full",
          tone === "light" ? "bg-primary" : "bg-accent shadow-[0_0_10px_2px_rgba(91,180,245,.8)]",
        )}
      />
      {children}
    </span>
  );
}
