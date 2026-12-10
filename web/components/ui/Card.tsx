import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  /** Lift 4px with a stronger shadow on hover. */
  lift?: boolean;
  /** "card" = 28px radius, "tile" = 22px radius. */
  shape?: "card" | "tile";
}

export function Card({ children, lift = false, shape = "card", className, ...rest }: CardProps) {
  return (
    <div
      {...rest}
      className={cn(
        "border border-navy/[0.06] bg-white shadow-soft",
        shape === "card" ? "rounded-card" : "rounded-tile",
        lift &&
          "transition-[transform,box-shadow] duration-500 ease-brand hover:-translate-y-1 hover:shadow-lift",
        className,
      )}
    >
      {children}
    </div>
  );
}
