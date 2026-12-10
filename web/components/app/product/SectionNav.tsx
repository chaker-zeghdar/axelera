"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { cn } from "@/lib/cn";
import type { Messages } from "@/messages";
import { SECTION_IDS, type SectionId } from "./Section";

const LABEL_KEYS: Record<SectionId, keyof Omit<Messages["product"]["nav"], "label">> = {
  score: "score",
  wilayas: "wilayas",
  creatives: "creatives",
  stores: "stores",
  suppliers: "suppliers",
  profit: "profit",
  "ad-kit": "adKit",
  results: "results",
};

/**
 * Keeps `--topbar-h` on <html> equal to the sticky top bar's height (it wraps to two rows
 * on phones), so the section nav sticks right under it and anchors land below both.
 */
function useTopBarHeight() {
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>("[data-app-topbar]");
    if (!bar) return;
    const root = document.documentElement;
    const update = () => root.style.setProperty("--topbar-h", `${bar.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(bar);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--topbar-h");
    };
  }, []);
}

/** Sticky anchor links to the 8 sections, with the one in view marked current. */
export function SectionNav() {
  const { t } = useLocale();
  const [active, setActive] = useState<SectionId>("score");
  const listRef = useRef<HTMLUListElement>(null);
  useTopBarHeight();

  // Scrollspy: the current section is the last one whose top has passed the nav.
  useEffect(() => {
    const sections = SECTION_IDS.flatMap((id) => {
      const el = document.getElementById(id);
      return el ? [el] : [];
    });
    if (sections.length === 0) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const offset =
          (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--topbar-h")) ||
            72) + 96;
        let current: SectionId = SECTION_IDS[0];
        for (const el of sections) {
          if (el.getBoundingClientRect().top - offset <= 0) current = el.id as SectionId;
        }
        // At the very bottom, the last section counts even if it is short.
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
          current = sections[sections.length - 1].id as SectionId;
        }
        setActive(current);
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  // Keep the current link visible in the horizontally scrolling bar.
  useEffect(() => {
    const list = listRef.current;
    const link = list?.querySelector<HTMLElement>(`[data-section="${active}"]`);
    if (!list || !link) return;
    // Rects, not scrollLeft: scrollLeft is negative in RTL.
    const l = list.getBoundingClientRect();
    const r = link.getBoundingClientRect();
    if (r.left < l.left) list.scrollBy({ left: r.left - l.left - 16, behavior: "smooth" });
    else if (r.right > l.right) list.scrollBy({ left: r.right - l.right + 16, behavior: "smooth" });
  }, [active]);

  return (
    <nav
      aria-label={t.product.nav.label}
      className="sticky top-[var(--topbar-h,72px)] z-20 -mx-4 bg-soft-white/90 px-4 py-2.5 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
    >
      <ul
        ref={listRef}
        className="flex gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {SECTION_IDS.map((id) => (
          <li key={id} className="shrink-0">
            <a
              href={`#${id}`}
              data-section={id}
              aria-current={active === id ? "location" : undefined}
              onClick={() => setActive(id)}
              className={cn(
                "inline-flex h-10 items-center whitespace-nowrap rounded-full px-4 text-sm font-bold transition",
                active === id
                  ? "bg-navy text-white"
                  : "bg-white text-navy/75 shadow-soft hover:bg-light hover:text-navy",
              )}
            >
              {t.product.nav[LABEL_KEYS[id]]}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
