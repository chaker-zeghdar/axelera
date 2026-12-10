"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { CreativeCard } from "@/components/app/CreativeCard";
import { CreativeDrawer } from "@/components/app/CreativeDrawer";
import { EmptyState } from "@/components/app/EmptyState";
import { ErrorState } from "@/components/app/ErrorState";
import { CardGridSkeleton } from "@/components/app/PageSkeletons";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { Segmented } from "@/components/app/ui/Segmented";
import { useProductCreatives } from "@/hooks/useProductPage";
import type { CreativeSort } from "@/lib/data/creatives";
import { appBlurIn, appStagger } from "@/lib/motion";
import { SOURCE_FILTERS, type Creative, type SourceFilter } from "@/lib/types";
import { ProductSection } from "./Section";

const SORTS = ["plays", "days_running"] as const satisfies readonly CreativeSort[];

/** Section 3: the product's TikTok videos and Meta ads, same cards as search results. */
export function CreativesSection({ productId }: { productId: string }) {
  const { t } = useLocale();
  const c = t.product.creatives;
  const [source, setSource] = useState<SourceFilter>("all");
  const [sort, setSort] = useState<(typeof SORTS)[number]>("plays");
  const [open, setOpen] = useState<Creative | null>(null);
  const creatives = useProductCreatives(productId, source, sort);
  const list = creatives.data ?? [];

  return (
    <ProductSection
      id="creatives"
      title={c.title}
      intro={
        creatives.isSuccess && list.length > 0 ? `${c.intro} ${c.count(list.length)}.` : c.intro
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        <div className="flex items-center gap-2">
          <span aria-hidden className="text-sm font-bold text-navy">
            {t.search.source.label}
          </span>
          <Segmented
            size="sm"
            label={t.search.source.label}
            value={source}
            onChange={setSource}
            options={SOURCE_FILTERS.map((value) => ({ value, label: t.search.source[value] }))}
          />
        </div>
        <div className="flex items-center gap-2">
          <span aria-hidden className="text-sm font-bold text-navy">
            {t.search.sort.label}
          </span>
          <Segmented
            size="sm"
            label={t.search.sort.label}
            value={sort}
            onChange={setSort}
            options={SORTS.map((value) => ({ value, label: t.search.sort[value] }))}
          />
        </div>
      </div>

      {creatives.isPending ? (
        <CardGridSkeleton count={4} />
      ) : creatives.isError ? (
        <ErrorState onRetry={() => void creatives.refetch()} />
      ) : list.length === 0 ? (
        <EmptyState compact title={source === "all" ? c.none : c.empty} />
      ) : (
        <motion.ul
          key={`${source}-${sort}`}
          variants={appStagger}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4"
        >
          {list.map((creative) => (
            <motion.li key={creative.id} variants={appBlurIn}>
              <CreativeCard creative={creative} frame={null} onOpen={() => setOpen(creative)} />
            </motion.li>
          ))}
        </motion.ul>
      )}

      <CreativeDrawer creative={open} frame={null} onClose={() => setOpen(null)} />
    </ProductSection>
  );
}
