import { cn } from "@/lib/cn";

interface IllustrativeTagProps {
  label?: string;
  tone?: "light" | "dark";
  className?: string;
}

/**
 * Marks mockup numbers as illustrative. Every score, DA amount or bar shown
 * inside a product mockup must sit next to one of these.
 */
export function IllustrativeTag({
  label = "Illustrative",
  tone = "light",
  className,
}: IllustrativeTagProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.14em]",
        tone === "light" ? "bg-light text-deep" : "bg-white/15 text-white",
        className,
      )}
    >
      {label}
    </span>
  );
}
