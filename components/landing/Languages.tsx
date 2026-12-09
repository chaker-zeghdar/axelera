"use client";

import { Floating } from "@/components/landing/hero/Floating";
import { Eyebrow } from "@/components/ui/Pill";
import { Reveal } from "@/components/ui/Reveal";
import { RichTitleText } from "@/components/ui/SectionHeading";
import { adSamples } from "@/content/samples";
import type { LanguagesContent } from "@/content/types";
import { cn } from "@/lib/cn";
import { AdCopyCard } from "./shared/AdCopyCard";

type Hue = LanguagesContent["tags"][number]["hue"];

/** Glossy pill palettes. Mint, amber and coral are allowed in this section only. */
const hues: Record<Hue, { from: string; to: string; text: string; glow: string }> = {
  blue: { from: "#7cc4f7", to: "#087fd1", text: "text-white", glow: "rgba(8,127,209,.55)" },
  navy: { from: "#3b4bb3", to: "#101b73", text: "text-white", glow: "rgba(16,27,115,.55)" },
  accent: { from: "#d4ecfd", to: "#5bb4f5", text: "text-navy", glow: "rgba(91,180,245,.6)" },
  mint: { from: "#c9f5e3", to: "#3fcf9c", text: "text-navy", glow: "rgba(63,207,156,.5)" },
  amber: { from: "#ffe6ad", to: "#f5ad2f", text: "text-navy", glow: "rgba(245,173,47,.5)" },
  coral: { from: "#ffd0c4", to: "#f07a5e", text: "text-navy", glow: "rgba(240,122,94,.5)" },
};

/** Desktop slots around the headline (percent of the stage). */
const slots = [
  { top: "6%", left: "3%", depth: -110 },
  { top: "4%", right: "5%", depth: -140 },
  { top: "42%", left: "0%", depth: -80 },
  { top: "40%", right: "0%", depth: -100 },
  { top: "80%", left: "4%", depth: -60 },
  { top: "82%", right: "6%", depth: -70 },
];

function GlossyPill({ label, hue, rotate }: { label: string; hue: Hue; rotate: number }) {
  const c = hues[hue];
  return (
    <span
      className={cn(
        "relative inline-flex items-center rounded-full px-6 py-3 text-lg font-bold",
        c.text,
      )}
      style={{
        transform: `rotate(${rotate}deg)`,
        background: `radial-gradient(130% 160% at 28% 18%, ${c.from} 0%, ${c.to} 62%)`,
        boxShadow: `inset 0 2px 6px rgba(255,255,255,.75), inset 0 -8px 14px rgba(16,27,115,.16), 0 22px 40px -18px ${c.glow}`,
      }}
    >
      {/* specular highlight */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 top-1 h-[40%] rounded-full bg-gradient-to-b from-white/70 to-white/0"
      />
      <span className="relative">{label}</span>
    </span>
  );
}

export function Languages({
  content,
  illustrative,
}: {
  content: LanguagesContent;
  illustrative: string;
}) {
  return (
    <section aria-labelledby="languages-title" className="relative overflow-hidden py-24 sm:py-32">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-[680px] bg-[radial-gradient(60%_50%_at_50%_35%,rgba(91,180,245,.22),transparent_70%)]"
      />
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        {/* Headline stage with floating pills */}
        <div className="relative mx-auto max-w-6xl py-6 lg:py-28">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden lg:block">
            {content.tags.map((tag, i) => {
              const slot = slots[i % slots.length];
              const { depth, ...pos } = slot;
              return (
                <Floating
                  key={tag.label}
                  className="absolute"
                  style={pos}
                  depth={depth}
                  bob={8 + (i % 3) * 2}
                  period={4.6 + i * 0.5}
                  delay={0.1 * i}
                >
                  <GlossyPill label={tag.label} hue={tag.hue} rotate={tag.rotate} />
                </Floating>
              );
            })}
          </div>

          <div className="relative flex flex-col items-center gap-5 text-center">
            <Reveal>
              <Eyebrow>{content.eyebrow}</Eyebrow>
            </Reveal>
            <Reveal
              as="h2"
              id="languages-title"
              delay={0.08}
              className="max-w-3xl text-[2.4rem] leading-[1.05] text-navy sm:text-6xl lg:text-[4.4rem]"
            >
              <RichTitleText title={content.title} />
            </Reveal>
            <Reveal as="p" delay={0.16} className="max-w-xl text-base text-navy/70 sm:text-lg">
              {content.sub}
            </Reveal>
          </div>

          {/* Compact pill cloud on small screens */}
          <div aria-hidden="true" className="mt-10 flex flex-wrap justify-center gap-3 lg:hidden">
            {content.tags.map((tag, i) => (
              <Floating key={tag.label} depth={-30} bob={5} period={4 + (i % 3)} delay={0.08 * i}>
                <GlossyPill label={tag.label} hue={tag.hue} rotate={tag.rotate / 2} />
              </Floating>
            ))}
          </div>
        </div>

        <Reveal className="mx-auto mt-10 max-w-2xl lg:mt-4">
          <AdCopyCard samples={adSamples} labels={content.demo} illustrative={illustrative} />
        </Reveal>
      </div>
    </section>
  );
}
