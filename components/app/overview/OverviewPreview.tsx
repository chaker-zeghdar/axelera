"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { EmptyState } from "@/components/app/EmptyState";
import { ErrorState } from "@/components/app/ErrorState";
import { IllustrativeTag } from "@/components/app/IllustrativeTag";
import { ListSkeleton } from "@/components/app/PageSkeletons";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { useWilaya } from "@/components/app/providers/WilayaProvider";
import { ScoreChip } from "@/components/app/ScoreChip";
import { useProducts } from "@/hooks/useProducts";
import { useViewer } from "@/hooks/useViewer";
import { isolate } from "@/lib/bidi";
import { formatRate } from "@/lib/money";
import { appBlurIn, appStagger } from "@/lib/motion";

/**
 * Step 1 stand-in for the Overview: the greeting and a live read of the data layer
 * (top 6 products for the top-bar wilaya and your categories). Step 5 builds the real page.
 */
export function OverviewPreview() {
  const { t, language } = useLocale();
  const { wilayaId, ready } = useWilaya();
  const { data: viewer } = useViewer();
  const products = useProducts(
    { wilayaId, categoryIds: viewer?.profile.category_ids, sort: "score", limit: 6 },
    ready && viewer !== undefined,
  );

  const hour = new Date().getHours();
  const greeting =
    hour < 17 ? t.pages.overview.greeting.morning : t.pages.overview.greeting.evening;
  const name = viewer?.profile.full_name?.split(" ")[0];

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={appStagger}
      className="flex flex-col gap-6"
    >
      <motion.p variants={appBlurIn} className="text-2xl font-bold text-navy sm:text-3xl">
        {name ? t.pages.overview.greetingName(greeting, name) : greeting}
      </motion.p>

      <motion.section
        variants={appBlurIn}
        aria-labelledby="data-check"
        className="rounded-[28px] bg-white p-5 shadow-soft sm:p-6"
      >
        <h2 id="data-check" className="text-lg font-bold text-navy">
          {t.pages.overview.dataCheck}
        </h2>
        <p className="mt-1 text-sm text-navy/70">{t.pages.overview.dataCheckBody}</p>

        <div className="mt-5" aria-live="polite" aria-busy={products.isFetching}>
          {products.isPending ? (
            <ListSkeleton rows={6} />
          ) : products.isError ? (
            <ErrorState onRetry={() => products.refetch()} message={products.error.message} />
          ) : products.data.length === 0 ? (
            <EmptyState compact title={t.topbar.searchEmpty} />
          ) : (
            <ol className="flex flex-col divide-y divide-navy/[0.06]">
              {products.data.map((p, i) => {
                const s = p.score;
                return (
                  <li key={p.id} className="flex items-center gap-3 py-3">
                    <span className="w-5 shrink-0 text-sm font-bold tabular-nums text-navy/60">
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <Link
                        href={`/app/products/${p.id}`}
                        className="line-clamp-2 font-bold leading-snug text-navy hover:text-deep"
                      >
                        {language === "ar" && p.name_ar ? p.name_ar : p.name}
                      </Link>
                      <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-navy/70">
                        {p.is_demo || s?.is_illustrative ? <IllustrativeTag /> : null}
                        <span>
                          {s && s.sample_orders > 0 && s.delivered_rate !== null
                            ? `${t.common.delivered} ${isolate(formatRate(s.delivered_rate))} · ${t.common.sampleSize(s.sample_orders, s.sample_sellers)}`
                            : t.common.notEnoughData}
                        </span>
                      </span>
                    </span>
                    {s ? <ScoreChip score={s.winning_score} label={t.common.score} /> : null}
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </motion.section>
    </motion.div>
  );
}
