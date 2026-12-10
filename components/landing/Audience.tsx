import { LogoMark } from "@/components/brand/Logo";
import { Icon } from "@/components/ui/Icon";
import { Reveal, RevealItem } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { AudienceContent } from "@/content/types";

export function Audience({ content }: { content: AudienceContent }) {
  return (
    <section aria-labelledby="audience-title" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading head={content} id="audience-title" />

        <div className="mt-14 grid gap-6 lg:mt-20 lg:grid-cols-[1fr_1.05fr]">
          <Reveal as="ul" group className="flex flex-col gap-4">
            {content.cards.map((card, i) => (
              <RevealItem as="li" key={card.title}>
                <div className="flex items-center gap-4 rounded-card border border-navy/[0.06] bg-white p-5 shadow-soft transition-[transform,box-shadow] duration-500 ease-brand hover:-translate-y-1 hover:shadow-lift sm:p-6">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-light text-primary">
                    <Icon name={card.icon} className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[17px] leading-snug text-navy">{card.title}</h3>
                    <p className="mt-0.5 text-[15px] text-navy/70">{card.text}</p>
                  </div>
                  {/* Decorative index, drawn by CSS so it stays out of the accessibility tree. */}
                  <span
                    aria-hidden="true"
                    data-index={`0${i + 1}`}
                    className="text-sm font-bold text-navy/30 after:content-[attr(data-index)]"
                  />
                </div>
              </RevealItem>
            ))}
          </Reveal>

          <Reveal
            delay={0.1}
            className="relative isolate flex min-h-[360px] flex-col justify-between overflow-hidden rounded-card bg-navy p-7 text-white shadow-lift sm:p-10"
          >
            <LogoMark
              variant="mono"
              size={340}
              className="absolute -bottom-16 -right-20 -z-10 text-white/[0.07] rtl:-left-20 rtl:right-auto"
            />
            <div>
              <p className="label-caps text-accent">{content.positioning.label}</p>
              <p className="mt-4 text-2xl font-bold leading-snug sm:text-[1.75rem]">
                {content.positioning.text}
              </p>
            </div>
            <p className="mt-8 max-w-md text-[15px] text-white/75">{content.positioning.sub}</p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
