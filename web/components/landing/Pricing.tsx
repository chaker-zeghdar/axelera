"use client";

import { Check, Mail, Sparkles } from "lucide-react";
import { useRef, useState, type KeyboardEvent } from "react";
import { MotionLines } from "@/components/brand/MotionLines";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { Button } from "@/components/ui/Button";
import { Reveal, RevealItem } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getPricing, type PlanFeature, type PricingContent } from "@/content/pricing";
import { cn } from "@/lib/cn";
import {
  BILLINGS,
  formatPriceDa,
  monthlyEquivalent,
  PRO_MONTHLY_DA,
  PRO_YEARLY_DA,
  signupHref,
  yearlySaving,
  type Billing,
} from "@/lib/pricing";
import type { Locale } from "@/lib/i18n";
import { contactEmail } from "@/lib/site";
import { WaitlistBlock, WholesalerBand } from "./PricingExtras";

/** Monthly / Yearly radiogroup with roving focus (arrow keys mirrored in RTL). */
function BillingToggle({
  content,
  value,
  onChange,
}: {
  content: PricingContent["billing"];
  value: Billing;
  onChange: (value: Billing) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const rtl = document.documentElement.dir === "rtl";
    const forward = rtl ? "ArrowLeft" : "ArrowRight";
    const backward = rtl ? "ArrowRight" : "ArrowLeft";
    let next: number | null = null;
    if (event.key === forward || event.key === "ArrowDown") next = (index + 1) % BILLINGS.length;
    if (event.key === backward || event.key === "ArrowUp")
      next = (index - 1 + BILLINGS.length) % BILLINGS.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = BILLINGS.length - 1;
    if (next === null) return;
    event.preventDefault();
    onChange(BILLINGS[next]);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={content.label}
      className="inline-flex gap-1 rounded-full border border-navy/10 bg-white p-1.5 shadow-soft"
    >
      {BILLINGS.map((billing, index) => {
        const checked = billing === value;
        return (
          <button
            key={billing}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(billing)}
            onKeyDown={(e) => onKeyDown(e, index)}
            className={cn(
              "inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-full px-5 text-sm font-bold transition-colors duration-300",
              checked ? "bg-navy text-white" : "text-navy/75 hover:text-navy",
            )}
          >
            {content[billing]}
            {billing === "yearly" && (
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[11px] font-bold transition-colors duration-300",
                  checked ? "bg-accent/25 text-white" : "bg-light text-deep",
                )}
              >
                {content.save(formatPriceDa(yearlySaving()))}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function FeatureList({
  features,
  label,
  tone,
}: {
  features: PlanFeature[];
  label: string;
  tone: "light" | "dark";
}) {
  return (
    <>
      <h4 className="sr-only">{label}</h4>
      <ul className="flex flex-col gap-3">
        {features.map((feature) => (
          <li key={feature.text} className="flex items-start gap-3 text-[15px] leading-snug">
            <span
              className={cn(
                "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full",
                tone === "light" ? "bg-primary text-white" : "bg-white text-deep",
              )}
            >
              <Check aria-hidden className="size-3" strokeWidth={3.5} />
            </span>
            <span className={tone === "light" ? "text-navy/80" : "text-white/90"}>
              <span
                className={cn(
                  feature.strong && "font-bold",
                  feature.strong && tone === "dark" && "text-white",
                )}
              >
                {feature.text}
              </span>
              {feature.detail && (
                <span className={tone === "light" ? "text-navy/70" : "text-white/75"}>
                  {" "}
                  {feature.detail}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** The copy has formatter functions, so it is read here rather than passed from the server page. */
export function Pricing({ locale }: { locale: Locale }) {
  const content = getPricing(locale);
  const [billing, setBilling] = useState<Billing>("monthly");
  const { free, pro } = content;
  const yearly = billing === "yearly";
  const proPrice = yearly ? PRO_YEARLY_DA : PRO_MONTHLY_DA;
  const proLabel = pro.priceLabel(formatPriceDa(proPrice), yearly ? "year" : "month");

  return (
    <section id="pricing" aria-labelledby="pricing-title" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading head={content} id="pricing-title" />

        <Reveal delay={0.2} className="mt-10 flex justify-center">
          <BillingToggle content={content.billing} value={billing} onChange={setBilling} />
        </Reveal>

        <Reveal
          group
          delay={0.1}
          className="mx-auto mt-10 grid max-w-4xl grid-cols-1 items-stretch gap-5 md:grid-cols-2 lg:gap-6"
        >
          {/* Free */}
          <RevealItem className="order-2 flex md:order-1">
            <article
              aria-labelledby="plan-free"
              className="flex w-full flex-col rounded-card border border-navy/[0.07] bg-white p-7 text-navy shadow-soft sm:p-9"
            >
              <h3 id="plan-free" className="text-2xl">
                {free.name}
              </h3>
              <p className="mt-1 text-[15px] text-navy/70">{free.audience}</p>
              <p className="mt-7 flex items-baseline gap-2">
                <span className="text-[2.6rem] leading-none font-bold tracking-tight">
                  {free.price}
                </span>
                <span className="text-[15px] font-bold text-navy/70">{free.period}</span>
              </p>
              {/* Keeps the CTA level with Pro's yearly note and badge. */}
              <div aria-hidden className="h-6 md:h-[6.9rem]" />
              <Button
                href={signupHref("free", billing)}
                variant="soft"
                size="lg"
                className="w-full border border-navy/10"
              >
                {free.cta}
              </Button>
              <div className="my-7 h-px bg-navy/[0.07]" />
              <FeatureList
                features={free.features}
                label={content.featuresLabel(free.name)}
                tone="light"
              />
            </article>
          </RevealItem>

          {/* Pro */}
          <RevealItem className="order-1 flex md:order-2">
            <article
              aria-labelledby="plan-pro"
              className="relative isolate flex w-full flex-col overflow-hidden rounded-card p-7 text-white shadow-lift transition-transform duration-300 ease-out hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-9"
            >
              {/* Deep → navy (not the full brand gradient): small white text stays above 4.5:1. */}
              <div
                aria-hidden
                className="absolute inset-0 -z-10"
                style={{
                  background:
                    "radial-gradient(70% 55% at 100% 0%, rgba(8,127,209,.45), transparent 70%), linear-gradient(150deg, var(--deep) 0%, var(--navy) 100%)",
                }}
              />
              <MotionLines
                className="absolute -end-16 top-0 -z-10 h-full w-[360px]"
                count={7}
                opacity={0.12}
              />
              <span className="absolute end-6 top-7 rounded-full bg-white px-3 py-1 text-[12px] font-bold text-deep shadow-[0_8px_20px_-10px_rgba(16,27,115,.6)] sm:end-8 sm:top-9">
                {pro.ribbon}
              </span>

              <h3 id="plan-pro" className="text-2xl">
                {pro.name}
              </h3>
              <p className="mt-1 max-w-[16rem] text-[15px] text-white/85">{pro.audience}</p>

              <p aria-live="polite" className="mt-7 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="sr-only">{proLabel}</span>
                <span aria-hidden className="flex items-baseline gap-2">
                  <s className="text-[2.6rem] leading-none font-bold tracking-tight decoration-accent decoration-[3px]">
                    <AnimatedNumber value={proPrice} format={formatPriceDa} />
                  </s>
                  <span className="text-[15px] font-bold text-white/80">
                    {yearly ? pro.perYear : pro.perMonth}
                  </span>
                </span>
              </p>
              <p className="mt-2 min-h-[1.4rem] text-[13px] text-white/80">
                {yearly && pro.yearlyNote(formatPriceDa(monthlyEquivalent()))}
              </p>
              <p className="mt-2 mb-4">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[13px] font-bold text-white ring-1 ring-white/25">
                  <Sparkles aria-hidden className="size-3.5 text-accent" />
                  {pro.betaBadge}
                </span>
              </p>

              <Button
                href={signupHref("pro", billing)}
                variant="white"
                size="lg"
                className="w-full"
              >
                {pro.cta}
              </Button>
              <div className="my-7 h-px bg-white/15" />
              <FeatureList
                features={pro.features}
                label={content.featuresLabel(pro.name)}
                tone="dark"
              />
              <p className="mt-7 text-[14px] text-white/85">
                {pro.moreAi}{" "}
                <a
                  href={`mailto:${contactEmail}`}
                  className="inline-flex items-center gap-1 font-bold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white"
                >
                  <Mail aria-hidden className="size-3.5" />
                  {pro.contact}
                </a>
              </p>
            </article>
          </RevealItem>
        </Reveal>

        <Reveal as="div" delay={0.1} className="mx-auto mt-8 max-w-2xl text-center">
          {content.notes.map((note) => (
            <p key={note} className="text-[13px] text-navy/70">
              {note}
            </p>
          ))}
        </Reveal>

        <WholesalerBand content={content} />
        <WaitlistBlock content={content} />
      </div>
    </section>
  );
}
