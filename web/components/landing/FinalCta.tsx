import { ArrowRight, Tag } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { ScrollLink } from "@/components/ui/ScrollLink";
import type { FinalCtaContent } from "@/content/types";

export function FinalCta({ content }: { content: FinalCtaContent }) {
  const index = content.title.indexOf(content.highlight);
  const lead = index >= 0 ? content.title.slice(0, index) : content.title;
  return (
    <section aria-labelledby="final-cta-title" className="relative overflow-hidden py-24 sm:py-32">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(50%_60%_at_50%_45%,rgba(91,180,245,.2),transparent_70%)]"
      />
      <div className="mx-auto flex max-w-4xl flex-col items-center px-5 text-center sm:px-8">
        <Reveal
          as="h2"
          id="final-cta-title"
          className="text-[2.2rem] leading-[1.08] text-navy sm:text-5xl lg:text-[3.6rem]"
        >
          {lead}
          {index >= 0 && <span className="text-primary">{content.highlight}</span>}
        </Reveal>
        <Reveal as="p" delay={0.1} className="mt-6 max-w-xl text-lg text-navy/70">
          {content.sub}
        </Reveal>
        <Reveal
          delay={0.18}
          className="mt-10 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row"
        >
          <Button
            href="/signup"
            variant="navy"
            size="lg"
            magnetic
            className="group w-full sm:w-auto"
          >
            {content.primary}
            <ArrowRight
              aria-hidden
              className="size-[18px] transition-transform group-hover:translate-x-1 rtl:-scale-x-100"
            />
          </Button>
          <ScrollLink
            to="pricing"
            variant="soft"
            size="lg"
            className="w-full border border-navy/10 sm:w-auto"
          >
            <Tag aria-hidden className="size-[18px] text-primary" />
            {content.secondary}
          </ScrollLink>
        </Reveal>
      </div>
    </section>
  );
}
