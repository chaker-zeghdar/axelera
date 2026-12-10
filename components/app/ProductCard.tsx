"use client";

import Link from "next/link";
import { categoryName } from "@/components/app/CategoryChips";
import { IllustrativeTag } from "@/components/app/IllustrativeTag";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { StorageImage } from "@/components/app/StorageImage";
import { WatchStar } from "@/components/app/WatchStar";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { isolate } from "@/lib/bidi";
import { cn } from "@/lib/cn";
import { formatRate } from "@/lib/money";
import type { ProductWithScore } from "@/lib/types";

/** Competition tier for the chip: the words carry the meaning, the style only reinforces it. */
export function competitionTier(score: number): "low" | "mid" | "high" {
  return score <= 35 ? "low" : score >= 65 ? "high" : "mid";
}

/** The product's display name in the UI language (Arabic name when there is one). */
export function productName(p: { name: string; name_ar: string | null }, language: string) {
  return language === "ar" && p.name_ar ? p.name_ar : p.name;
}

/**
 * A product: cover, name, score ring, delivered rate (or "not enough data"), competition,
 * sample size, illustrative tag and the watch star. The whole card links to the product.
 */
export function ProductCard({
  product,
  wilayaId,
  delay = 0,
}: {
  product: ProductWithScore;
  wilayaId: number | null;
  /** Ring fill delay in seconds, to stagger a grid. */
  delay?: number;
}) {
  const { t, language } = useLocale();
  const s = product.score;
  const name = productName(product, language);
  const hasDelivery = s !== null && s.sample_orders > 0 && s.delivered_rate !== null;
  const tier = s?.competition_score != null ? competitionTier(s.competition_score) : null;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[24px] bg-white shadow-soft transition duration-300 ease-brand hover:-translate-y-0.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent">
      <div className="relative">
        <StorageImage
          bucket="product-images"
          path={product.cover_path}
          alt=""
          className="aspect-[4/3] w-full"
        />
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          {product.is_demo || s?.is_illustrative ? (
            <IllustrativeTag className="bg-white/95" />
          ) : (
            <span />
          )}
          <WatchStar
            productId={product.id}
            productName={name}
            watched={product.watched}
            wilayaId={wilayaId}
            className="shadow-soft"
          />
        </div>
      </div>

      <div className="flex flex-1 items-start gap-3 p-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-start text-base font-bold leading-snug text-navy">
            {/* The link covers the whole card; the star sits above it. */}
            <Link
              href={`/app/products/${product.id}`}
              className="outline-none after:absolute after:inset-0 after:content-['']"
            >
              <bdi>{name}</bdi>
            </Link>
          </h3>
          {product.category ? (
            <p className="mt-0.5 text-xs text-navy/65">
              {categoryName(product.category, language)}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
            {hasDelivery ? (
              <span className="rounded-full bg-light px-2 py-0.5 font-bold text-navy">
                {t.catalog.delivered(isolate(formatRate(s.delivered_rate ?? 0)))}
              </span>
            ) : (
              <span className="rounded-full bg-soft-white px-2 py-0.5 text-navy/70">
                {t.common.notEnoughData}
              </span>
            )}
            {tier ? (
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 font-bold",
                  tier === "low" && "border border-deep/40 text-deep",
                  tier === "mid" && "border border-navy/15 text-navy/75",
                  tier === "high" && "bg-slate-100 text-slate-700",
                )}
              >
                {t.catalog.competition[tier]}
              </span>
            ) : null}
          </div>
          {s && s.sample_orders > 0 ? (
            <p className="mt-2 text-xs text-navy/60">
              {t.common.sampleSize(s.sample_orders, s.sample_sellers)}
            </p>
          ) : null}
        </div>
        {s ? (
          <ScoreRing
            value={s.winning_score}
            size={60}
            stroke={6}
            delay={delay}
            ariaLabel={`${t.common.score}: ${s.winning_score}`}
          />
        ) : null}
      </div>
    </article>
  );
}
