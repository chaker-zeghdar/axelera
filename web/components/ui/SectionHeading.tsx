import type { RichTitle, SectionHead } from "@/content/types";
import { cn } from "@/lib/cn";
import { Icon } from "./Icon";
import { Eyebrow } from "./Pill";
import { Reveal } from "./Reveal";

/** Renders a title with its key phrase in brand blue and an optional inline icon tile. */
export function RichTitleText({
  title,
  tone = "light",
}: {
  title: RichTitle;
  tone?: "light" | "dark";
}) {
  const index = title.text.indexOf(title.highlight);
  if (index < 0) return <>{title.text}</>;
  const before = title.text.slice(0, index);
  const after = title.text.slice(index + title.highlight.length);
  return (
    <>
      {before}
      {title.icon && (
        <span
          aria-hidden="true"
          className={cn(
            "mx-[0.12em] inline-flex size-[0.92em] translate-y-[0.1em] items-center justify-center rounded-[0.26em] align-baseline shadow-[0_10px_24px_-10px_rgba(8,127,209,.8)]",
            tone === "light"
              ? "bg-gradient-to-br from-accent to-primary text-white"
              : "bg-white text-primary",
          )}
        >
          <Icon name={title.icon} className="size-[0.52em]" strokeWidth={2.4} />
        </span>
      )}
      <span className={tone === "light" ? "text-primary" : "text-accent"}>{title.highlight}</span>
      {after}
    </>
  );
}

interface SectionHeadingProps {
  head: SectionHead;
  id: string;
  tone?: "light" | "dark";
  align?: "center" | "start";
  className?: string;
}

/** Eyebrow pill + H2 (one key word in blue) + one line of muted sub-copy. */
export function SectionHeading({
  head,
  id,
  tone = "light",
  align = "center",
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-5",
        align === "center"
          ? "mx-auto max-w-3xl items-center text-center"
          : "items-start text-start",
        className,
      )}
    >
      <Reveal>
        <Eyebrow tone={tone === "light" ? "light" : "glass"}>{head.eyebrow}</Eyebrow>
      </Reveal>
      <Reveal
        as="h2"
        id={id}
        delay={0.08}
        className={cn(
          "text-[2rem] leading-[1.1] sm:text-[2.6rem] lg:text-[3.1rem]",
          tone === "light" ? "text-navy" : "text-white",
        )}
      >
        <RichTitleText title={head.title} tone={tone} />
      </Reveal>
      <Reveal
        as="p"
        delay={0.16}
        className={cn(
          "max-w-xl text-base sm:text-lg",
          tone === "light" ? "text-navy/70" : "text-white/85",
        )}
      >
        {head.sub}
      </Reveal>
    </div>
  );
}
