"use client";

import { useState } from "react";
import { IllustrativeTag } from "@/components/ui/Tag";
import type { FeaturesContent } from "@/content/types";
import { ALGERIA_DOT_PATHS, MAP_HEIGHT, MAP_WIDTH, project } from "@/lib/algeriaDots";
import { cn } from "@/lib/cn";
import { BentoCard } from "./BentoCard";

export function MapFeature({
  content,
  illustrative,
}: {
  content: FeaturesContent["map"];
  illustrative: string;
}) {
  // Oran is shown by default so the tooltip pattern is visible without hovering.
  const [active, setActive] = useState<number>(1);

  return (
    <BentoCard title={content.title} text={content.text} className="md:col-span-2 lg:col-span-4">
      <div className="relative overflow-hidden rounded-tile bg-gradient-to-br from-navy to-deep p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[12px] font-bold text-white/60">{content.hint}</p>
          <IllustrativeTag label={illustrative} tone="dark" />
        </div>
        <div className="relative mx-auto mt-3 aspect-[216/190] w-full max-w-[360px]">
          <svg
            viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
            className="absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            {ALGERIA_DOT_PATHS.map((band) => (
              <path
                key={band.opacity}
                d={band.d}
                stroke="#5bb4f5"
                strokeWidth={4.6}
                strokeLinecap="round"
                opacity={band.opacity}
              />
            ))}
          </svg>
          {content.wilayas.map((w, i) => {
            const { x, y } = project(w.lon, w.lat);
            const isActive = active === i;
            const tipBelow = y < 60;
            return (
              <div
                key={w.name}
                className="absolute"
                style={{ left: `${(x / MAP_WIDTH) * 100}%`, top: `${(y / MAP_HEIGHT) * 100}%` }}
              >
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onClick={() => setActive(i)}
                  aria-label={`${w.name} · ${content.deliveredLabel} ${w.delivered}% · ${illustrative}`}
                  aria-describedby={isActive ? `wilaya-tip-${i}` : undefined}
                  className="relative -ms-3 -mt-3 flex size-6 items-center justify-center rounded-full"
                >
                  <span className="absolute inset-0 animate-ping rounded-full bg-accent/40 motion-reduce:animate-none" />
                  <span
                    className={cn(
                      "relative size-3 rounded-full border-2 border-white transition-transform duration-300",
                      isActive
                        ? "scale-125 bg-accent shadow-[0_0_14px_4px_rgba(91,180,245,.8)]"
                        : "bg-primary",
                    )}
                  />
                </button>
                {isActive && (
                  <div
                    id={`wilaya-tip-${i}`}
                    role="tooltip"
                    className={cn(
                      "pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-3 py-1.5 text-[12px] font-bold text-navy shadow-lift",
                      tipBelow ? "top-4" : "bottom-5",
                    )}
                  >
                    {w.name} · {content.deliveredLabel} {w.delivered}% ·{" "}
                    <span className="text-deep">{illustrative}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </BentoCard>
  );
}
