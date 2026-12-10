import { Check } from "lucide-react";
import { MotionLines } from "@/components/brand/MotionLines";
import { Eyebrow } from "@/components/ui/Pill";
import { Reveal } from "@/components/ui/Reveal";
import type { EarlyAccessContent } from "@/content/types";
import { WaitlistForm } from "./WaitlistForm";

export function EarlyAccess({ content }: { content: EarlyAccessContent }) {
  const card = content.card;
  return (
    <section id="early-access" aria-labelledby="early-title" className="relative py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-3 sm:px-8">
        <Reveal className="relative isolate overflow-hidden rounded-[36px] p-6 text-white shadow-lift sm:p-10 lg:p-14">
          <div
            aria-hidden
            className="absolute inset-0 -z-10"
            style={{ background: "var(--gradient-brand)" }}
          />
          <div
            aria-hidden
            className="bg-grid-light absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(ellipse_at_20%_30%,#000,transparent_70%)]"
          />
          <MotionLines
            className="absolute -left-10 top-0 -z-10 h-full w-[420px]"
            count={9}
            opacity={0.13}
          />

          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
            <div className="flex flex-col items-start gap-5">
              <Eyebrow tone="glass">{content.eyebrow}</Eyebrow>
              <h2
                id="early-title"
                className="text-[2.4rem] leading-[1.05] sm:text-5xl lg:text-[3.6rem]"
              >
                {content.title}
              </h2>
              <p className="max-w-md text-lg text-white/85">{content.text}</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {content.points.map((point) => (
                  <li
                    key={point}
                    className="glass-dark inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold"
                  >
                    <Check aria-hidden className="size-4 text-accent" strokeWidth={3} />
                    {point}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-card bg-white p-6 text-navy shadow-[0_40px_80px_-30px_rgba(16,27,115,.6)] sm:p-8">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-2xl">{card.title}</h3>
                <span className="rounded-full bg-light px-3 py-1 text-[12px] font-bold text-deep">
                  {card.badge}
                </span>
              </div>
              <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {card.checklist.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2.5 text-[14px] font-bold text-navy/80"
                  >
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                      <Check aria-hidden className="size-3" strokeWidth={3.5} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <div className="my-6 h-px bg-navy/[0.07]" />
              <WaitlistForm labels={card} />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
