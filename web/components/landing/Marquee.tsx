import { LogoMark } from "@/components/brand/Logo";
import type { MarqueeContent } from "@/content/types";

function Row({ items, hidden }: { items: string[]; hidden?: boolean }) {
  return (
    <ul className="flex shrink-0 items-center gap-4 pe-4" aria-hidden={hidden || undefined}>
      {items.map((item) => (
        <li
          key={item}
          className="flex items-center gap-3 whitespace-nowrap rounded-full border border-navy/[0.07] bg-white px-5 py-2.5 text-sm font-bold text-navy shadow-[0_10px_24px_-16px_rgba(16,27,115,.4)]"
        >
          <LogoMark size={14} />
          {item}
        </li>
      ))}
    </ul>
  );
}

/** Slow, infinite row of feature chips (not logos). Pauses on hover; static for reduced motion. */
export function Marquee({ content }: { content: MarqueeContent }) {
  // Repeat so one copy is wider than any viewport, then duplicate for the seamless loop.
  const items = [...content.items, ...content.items];
  return (
    <section aria-label={content.label} className="relative py-6">
      <div className="group relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
        <div className="animate-marquee flex w-max group-hover:[animation-play-state:paused] motion-reduce:animate-none">
          <Row items={items} />
          <Row items={items} hidden />
        </div>
      </div>
    </section>
  );
}
