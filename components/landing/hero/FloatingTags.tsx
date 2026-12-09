"use client";

import type { HeroTag } from "@/content/landing";
import { cn } from "@/lib/cn";
import { Floating } from "./Floating";

/**
 * Desktop positions around the headline block (top/left/right as % of the block).
 * Indexed in the same order as the tags in content.
 */
const desktopSlots: {
  top: string;
  side: "left" | "right";
  offset: string;
  depth: number;
  period: number;
}[] = [
  { top: "4%", side: "left", offset: "7%", depth: -160, period: 5.2 }, // #DeliveredRate
  { top: "86%", side: "right", offset: "12%", depth: -90, period: 6.4 }, // #Oran
  { top: "34%", side: "left", offset: "2%", depth: -220, period: 4.6 }, // #Sétif
  { top: "0%", side: "right", offset: "9%", depth: -130, period: 5.8 }, // #Darija
  { top: "34%", side: "right", offset: "1%", depth: -200, period: 4.2 }, // #COD
  { top: "60%", side: "right", offset: "4%", depth: -110, period: 6.8 }, // #WinningScore
  { top: "70%", side: "left", offset: "8%", depth: -150, period: 5.5 }, // #Alger
];

function TagPill({ label, rotate, glassy }: { label: string; rotate: number; glassy: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex whitespace-nowrap rounded-full px-5 py-2.5 text-[15px] font-bold",
        glassy
          ? "glass-dark text-white"
          : "bg-white text-navy shadow-[0_18px_36px_-16px_rgba(16,27,115,.55)]",
      )}
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      {label}
    </span>
  );
}

/** Rotated hashtag pills that float around the headline (desktop ≥ 1280px). */
export function FloatingTagsDesktop({ tags }: { tags: HeroTag[] }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden xl:block">
      {tags.map((tag, i) => {
        const slot = desktopSlots[i % desktopSlots.length];
        return (
          <Floating
            key={tag.label}
            className="absolute"
            style={{ top: slot.top, [slot.side]: slot.offset }}
            depth={slot.depth}
            bob={6 + (i % 3) * 2}
            period={slot.period}
            delay={0.6 + i * 0.08}
          >
            <TagPill label={tag.label} rotate={tag.rotate} glassy={i % 3 === 1} />
          </Floating>
        );
      })}
    </div>
  );
}

/** On smaller screens only a couple of tags show, inline under the CTAs. */
export function FloatingTagsCompact({ tags }: { tags: HeroTag[] }) {
  const visible = tags.filter((t) => t.mobile);
  return (
    <div aria-hidden="true" className="mt-8 flex justify-center gap-4 xl:hidden">
      {visible.map((tag, i) => (
        <Floating key={tag.label} depth={-40} bob={6} period={4.5 + i} delay={0.9 + i * 0.1}>
          <TagPill label={tag.label} rotate={tag.rotate} glassy={i % 2 === 1} />
        </Floating>
      ))}
    </div>
  );
}
