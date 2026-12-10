"use client";

import { useReducedMotionSafe } from "@/lib/useReducedMotionSafe";
import { ArrowRight, Play } from "lucide-react";
import { motion, useScroll, useTransform } from "motion/react";
import type { MouseEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Pill";
import type { HeroContent } from "@/content/landing";
import {
  blurIn,
  easeBrand,
  fadeIn,
  focusIn,
  stagger,
  TILT_FROM_DEG,
  TILT_PERSPECTIVE,
} from "@/lib/motion";
import { useScrollToSection } from "@/lib/useScrollToSection";
import { DashboardMock } from "./hero/DashboardMock";
import { Floating } from "./hero/Floating";
import { FloatingTagsCompact, FloatingTagsDesktop } from "./hero/FloatingTags";
import { HeroBackground } from "./hero/HeroBackground";
import { ParcelBox } from "./hero/ParcelBox";
import {
  DeliveredSatellite,
  ProductSatellite,
  ProfitSatellite,
  SaturationSatellite,
} from "./hero/Satellites";

const STAGE_DELAY = 0.75;

/** Splits trailing punctuation off a word so the underline only covers letters. */
function splitWord(word: string): [string, string] {
  const match = word.match(/^(.*?)([.,!?…]*)$/u);
  return match ? [match[1], match[2]] : [word, ""];
}

function HeadlineWords({ text, highlight }: { text: string; highlight?: string }) {
  const reduce = useReducedMotionSafe();
  const words = text.split(" ");
  return (
    <>
      {words.map((word, i) => {
        const [core, punct] = splitWord(word);
        const isHighlight =
          highlight !== undefined && core.toLowerCase() === highlight.toLowerCase();
        return (
          <span key={`${word}-${i}`}>
            <motion.span className="inline-block" variants={reduce ? fadeIn : blurIn}>
              {isHighlight ? (
                <span className="relative inline-block">
                  <span className="relative z-10">{core}</span>
                  <motion.span
                    aria-hidden="true"
                    className="absolute inset-x-[-0.06em] bottom-[0.02em] h-[0.14em] origin-left rounded-full bg-accent shadow-[0_0_22px_4px_rgba(91,180,245,.75)] rtl:origin-right"
                    initial={{ scaleX: reduce ? 1 : 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.9, delay: 1.05, ease: easeBrand }}
                  />
                </span>
              ) : (
                core
              )}
              {punct}
            </motion.span>
            {i < words.length - 1 ? " " : null}
          </span>
        );
      })}
    </>
  );
}

export function Hero({ content }: { content: HeroContent }) {
  const reduce = useReducedMotionSafe();
  const scrollToSection = useScrollToSection();
  const { scrollY } = useScroll();

  // Dashboard arrives tilted back and straightens as the page scrolls.
  const rotateX = useTransform(scrollY, [0, 560], [reduce ? 0 : TILT_FROM_DEG, 0]);
  const scale = useTransform(scrollY, [0, 560], [reduce ? 1 : 0.9, 1]);
  const lift = useTransform(scrollY, [0, 560], [reduce ? 0 : 30, 0]);

  const go = (id: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    scrollToSection(id);
  };

  const { satellites: sat, illustrative } = content;

  return (
    <section
      id="top"
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden pb-24 pt-32 sm:pt-36 md:pb-32 lg:pt-36"
    >
      <HeroBackground />

      {/* Floating parcels (decorative 3D objects at different depths) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <Floating
          className="absolute left-[4%] top-[500px] hidden w-32 xl:block"
          depth={-260}
          drift={10}
          rotate={-10}
          bob={10}
          period={6.5}
          delay={1}
        >
          <ParcelBox tone="blue" />
        </Floating>
        <Floating
          className="absolute right-[7%] top-[150px] hidden w-16 md:block xl:right-[22%] xl:top-[118px]"
          depth={-180}
          drift={-12}
          rotate={12}
          bob={8}
          period={5.4}
          delay={1.15}
        >
          <ParcelBox tone="white" />
        </Floating>
      </div>

      <div className="relative mx-auto max-w-[1240px] px-5 sm:px-8">
        {/* Copy block */}
        <motion.div
          className="relative mx-auto flex max-w-5xl flex-col items-center text-center"
          variants={stagger(0.1, 0.08)}
          initial="hidden"
          animate="visible"
        >
          <motion.div variants={reduce ? fadeIn : blurIn}>
            <Eyebrow tone="glass">{content.eyebrow}</Eyebrow>
          </motion.div>

          <motion.h1
            id="hero-title"
            className="mt-7 text-[2.6rem] font-bold leading-[1.04] tracking-[-0.03em] text-white sm:text-6xl lg:text-7xl xl:text-[5rem]"
            variants={stagger(0, 0.06)}
          >
            <span className="block">
              <HeadlineWords text={content.titleLead} />
            </span>
            <span className="block">
              <HeadlineWords text={content.titleTail} highlight={content.highlight} />
            </span>
          </motion.h1>

          <motion.p
            className="mt-7 max-w-[560px] text-base leading-[1.7] text-white/90 sm:text-lg"
            variants={reduce ? fadeIn : focusIn}
          >
            {content.sub} <span className="font-bold text-white">{content.brandLine}</span>
          </motion.p>

          <motion.div
            className="mt-9 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row"
            variants={reduce ? fadeIn : blurIn}
          >
            <Button
              href="/signup"
              variant="white"
              size="lg"
              magnetic
              className="group w-full sm:w-auto"
            >
              {content.primaryCta}
              <ArrowRight
                className="size-[18px] transition-transform duration-300 group-hover:translate-x-1 rtl:-scale-x-100"
                aria-hidden
              />
            </Button>
            <Button
              href="#how-it-works"
              onClick={go("how-it-works")}
              variant="glass"
              size="lg"
              className="w-full ps-2.5 sm:w-auto"
            >
              <span className="flex size-9 items-center justify-center rounded-full bg-white text-primary">
                <Play className="size-3.5 translate-x-px fill-current" aria-hidden />
              </span>
              {content.secondaryCta}
            </Button>
          </motion.div>

          <motion.p
            className="mt-4 text-sm font-bold text-white/85"
            variants={reduce ? fadeIn : blurIn}
          >
            {content.ctaNote}
          </motion.p>

          <FloatingTagsCompact tags={content.tags} />
        </motion.div>

        {/* Tags around the headline on wide screens */}
        <div className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-[480px] max-w-[1240px]">
          <FloatingTagsDesktop tags={content.tags} />
        </div>

        {/* Hero visual: tilted dashboard + satellites */}
        <motion.div
          className="relative mx-auto mt-14 max-w-[1080px] sm:mt-16 lg:mt-14"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 80, filter: "blur(14px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
          transition={{ duration: 1.1, delay: STAGE_DELAY, ease: easeBrand }}
        >
          <div style={{ perspective: TILT_PERSPECTIVE }}>
            <motion.div
              style={{ rotateX, scale, y: lift, transformOrigin: "50% 0%" }}
              className="will-change-transform"
            >
              <DashboardMock
                content={content.dashboard}
                illustrative={illustrative}
                delay={STAGE_DELAY + 0.4}
              />
            </motion.div>
          </div>

          {/* Satellites float in front of the dashboard, each at its own depth */}
          <Floating
            className="absolute z-10 hidden lg:-left-28 lg:top-[22%] lg:block"
            depth={-150}
            bob={8}
            period={5.6}
            delay={STAGE_DELAY + 0.35}
          >
            <ProductSatellite
              data={sat.product}
              illustrative={illustrative}
              delay={STAGE_DELAY + 0.35}
            />
          </Floating>
          <Floating
            className="absolute -right-8 -top-10 z-10 hidden md:block lg:-right-28 lg:top-[4%]"
            depth={-210}
            bob={7}
            period={6.2}
            delay={STAGE_DELAY + 0.5}
          >
            <DeliveredSatellite
              data={sat.delivered}
              illustrative={illustrative}
              delay={STAGE_DELAY + 0.5}
            />
          </Floating>
          <Floating
            className="absolute -bottom-28 right-2 z-10 sm:-bottom-24 sm:-right-4 lg:-bottom-24 lg:-right-24"
            depth={-40}
            bob={9}
            period={5.1}
            delay={STAGE_DELAY + 0.65}
          >
            <ProfitSatellite data={sat.profit} illustrative={illustrative} />
          </Floating>
          <Floating
            className="absolute -bottom-16 left-[22%] z-10 hidden lg:block"
            depth={-30}
            bob={6}
            period={6.8}
            delay={STAGE_DELAY + 0.8}
          >
            <SaturationSatellite data={sat.saturation} illustrative={illustrative} />
          </Floating>

          {/* A third parcel tucked behind the bottom-left corner */}
          <Floating
            className="pointer-events-none absolute -bottom-20 -left-20 -z-10 hidden w-24 xl:block"
            depth={-60}
            drift={8}
            rotate={-6}
            bob={6}
            period={7}
            delay={STAGE_DELAY + 0.9}
          >
            <ParcelBox tone="white" />
          </Floating>
        </motion.div>
      </div>
    </section>
  );
}
