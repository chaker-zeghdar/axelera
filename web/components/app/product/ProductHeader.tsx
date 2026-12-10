"use client";

import { Star } from "lucide-react";
import { toast } from "sonner";
import { categoryName } from "@/components/app/CategoryChips";
import { IllustrativeTag } from "@/components/app/IllustrativeTag";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { ScoreChip } from "@/components/app/ScoreChip";
import { StorageImage } from "@/components/app/StorageImage";
import { WilayaSelect } from "@/components/app/WilayaSelect";
import { useWatchProduct } from "@/hooks/useProductPage";
import { cn } from "@/lib/cn";
import type { ProductWithScore } from "@/lib/types";

/** Cover, names, category, watch toggle and the page's wilaya. */
export function ProductHeader({
  product,
  wilayaId,
  onWilayaChange,
}: {
  product: ProductWithScore;
  wilayaId: number | null;
  onWilayaChange: (id: number | null) => void;
}) {
  const { t, language } = useLocale();
  const p = t.product;
  const watch = useWatchProduct(product.id);
  // Optimistic: the button flips at once, the server catches up.
  const watched = watch.isPending ? Boolean(watch.variables?.watched) : product.watched;
  const illustrative = product.is_demo || Boolean(product.score?.is_illustrative);

  const toggle = () =>
    watch.mutate(
      { watched: !watched, wilayaId },
      {
        onSuccess: (_, input) => toast.success(input.watched ? p.watchAdded : p.watchRemoved),
        onError: (e) => toast.error(e.message),
      },
    );

  return (
    <header className="flex flex-col gap-4 rounded-[28px] bg-white p-4 shadow-soft sm:flex-row sm:items-center sm:gap-5 sm:p-5">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <StorageImage
          bucket="product-images"
          path={product.cover_path}
          alt=""
          className="size-20 shrink-0 rounded-[18px] sm:size-24"
        />
        <div className="min-w-0 flex-1">
          <h2 className="text-start text-xl font-bold text-navy sm:text-2xl">
            <bdi>{product.name}</bdi>
          </h2>
          {product.name_ar ? (
            <p className="mt-0.5 text-start text-base font-bold text-navy/70">
              <span className="sr-only">{p.arabicName}: </span>
              {/* bdi: the Arabic name keeps its own direction but lines up with the UI's start. */}
              <bdi lang="ar">{product.name_ar}</bdi>
            </p>
          ) : null}
          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-navy/70">
            {product.category ? (
              <span className="rounded-full bg-light px-2.5 py-0.5 font-bold text-navy/80">
                {categoryName(product.category, language)}
              </span>
            ) : null}
            {product.score ? (
              <ScoreChip score={product.score.winning_score} label={t.common.score} />
            ) : null}
            {illustrative ? <IllustrativeTag /> : null}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3 sm:flex-col sm:items-end">
        <button
          type="button"
          onClick={toggle}
          className={cn(
            "inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-bold transition",
            watched
              ? "bg-deep text-white hover:bg-navy"
              : "border border-navy/15 bg-white text-navy hover:bg-light",
          )}
        >
          <Star className={cn("size-4", watched && "fill-current")} aria-hidden />
          {watched ? p.watching : p.watch}
        </button>
        <WilayaSelect
          allowAll
          value={wilayaId}
          onChange={onWilayaChange}
          label={p.wilaya}
          className="w-full min-w-[220px] sm:w-[240px]"
        />
      </div>
    </header>
  );
}
