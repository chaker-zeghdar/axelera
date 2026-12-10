"use client";

import { motion } from "motion/react";
import { Logo } from "@/components/brand/Logo";
import { ScrollLink } from "@/components/ui/ScrollLink";
import type { FooterContent } from "@/content/types";
import { easeBrand } from "@/lib/motion";
import { useReducedMotionSafe } from "@/lib/useReducedMotionSafe";

export function Footer({ content }: { content: FooterContent }) {
  const reduce = useReducedMotionSafe();
  return (
    <footer className="relative overflow-hidden border-t border-navy/[0.06] bg-white pt-16">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div className="flex flex-col items-start gap-4">
            <Logo size={28} />
            <p className="max-w-xs text-[15px] text-navy/70">{content.tagline}</p>
          </div>
          {content.columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="label-caps text-navy/70">{col.title}</h2>
              <ul className="mt-4 flex flex-col gap-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    {link.href ? (
                      <ScrollLink
                        to={link.href.replace(/^#/, "")}
                        className="rounded-full text-[15px] font-bold text-navy/80 transition-colors hover:text-primary"
                      >
                        {link.label}
                      </ScrollLink>
                    ) : (
                      <span className="inline-flex items-center gap-2 text-[15px] font-bold text-navy/70">
                        {link.label}
                        <span className="rounded-full bg-soft-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-navy/70">
                          {content.soon}
                        </span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-14 flex flex-col gap-2 border-t border-navy/[0.06] pt-6 text-[13px] text-navy/70 sm:flex-row sm:justify-between">
          <p>{content.madeIn}</p>
          <p>{content.rights}</p>
        </div>
      </div>

      {/* Giant faded wordmark: slides up and sharpens on reveal */}
      <motion.p
        aria-hidden="true"
        className="pointer-events-none mt-4 select-none text-center font-bold leading-[0.78] tracking-[0.04em]"
        style={{
          fontSize: "clamp(4.5rem, 19vw, 18rem)",
          backgroundImage: "linear-gradient(180deg, rgba(8,127,209,.22) 0%, rgba(8,127,209,0) 88%)",
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          color: "transparent",
        }}
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 80, filter: "blur(16px)" }}
        whileInView={{ opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 1.2, ease: easeBrand }}
      >
        AXELERA
      </motion.p>
    </footer>
  );
}
