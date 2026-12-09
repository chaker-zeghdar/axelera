"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { FeaturesContent } from "@/content/types";
import { TILT_PERSPECTIVE } from "@/lib/motion";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { useReducedMotionSafe } from "@/lib/useReducedMotionSafe";
import { KitFeature } from "./features/KitFeature";
import { LearnsFeature } from "./features/LearnsFeature";
import { MapFeature } from "./features/MapFeature";
import { SaturationFeature } from "./features/SaturationFeature";
import { ScoreFeature } from "./features/ScoreFeature";
import { SupplierFeature } from "./features/SupplierFeature";

export function Features({
  content,
  illustrative,
}: {
  content: FeaturesContent;
  illustrative: string;
}) {
  const reduce = useReducedMotionSafe();
  // Tilt only where the bento grid is short (lg). On one or two columns the grid is
  // thousands of pixels tall and its far edge would pass the vanishing point.
  const wide = useMediaQuery("(min-width: 1024px)");
  const tilt = wide && !reduce;
  const gridRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: gridRef, offset: ["start end", "start 0.3"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [tilt ? 25 : 0, 0]);
  const y = useTransform(scrollYProgress, [0, 1], [tilt ? 60 : 0, 0]);
  const opacity = useTransform(scrollYProgress, [0, 0.4], [tilt ? 0.4 : 1, 1]);

  return (
    <section
      id="features"
      aria-labelledby="features-title"
      className="relative overflow-x-clip py-24 sm:py-32"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading head={content} id="features-title" />

        <div className="mt-14 lg:mt-20" style={{ perspective: TILT_PERSPECTIVE }}>
          <motion.div
            ref={gridRef}
            style={{ rotateX, y, opacity, transformOrigin: "50% 0%" }}
            className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-6"
          >
            <ScoreFeature content={content.score} illustrative={illustrative} />
            <SaturationFeature content={content.saturation} illustrative={illustrative} />
            <SupplierFeature content={content.suppliers} illustrative={illustrative} />
            <MapFeature content={content.map} illustrative={illustrative} />
            <KitFeature content={content.kit} illustrative={illustrative} />
            <LearnsFeature content={content.learns} illustrative={illustrative} />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
