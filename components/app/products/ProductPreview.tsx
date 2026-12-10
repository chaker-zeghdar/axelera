"use client";

import { useParams } from "next/navigation";
import { ErrorState } from "@/components/app/ErrorState";
import { IllustrativeTag } from "@/components/app/IllustrativeTag";
import { PagePlaceholder } from "@/components/app/PagePlaceholder";
import { Skeleton } from "@/components/app/PageSkeletons";
import { categoryName } from "@/components/app/CategoryChips";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { useWilaya } from "@/components/app/providers/WilayaProvider";
import { ScoreChip } from "@/components/app/ScoreChip";
import { StorageImage } from "@/components/app/StorageImage";
import { useProduct } from "@/hooks/useProducts";

/**
 * Step 3 stand-in for the product page (built in step 5): enough to land on after
 * "Save as product" and see that the right product was linked.
 */
export function ProductPreview() {
  const { id } = useParams<{ id: string }>();
  const { t, language } = useLocale();
  const { wilayaId, ready } = useWilaya();
  const product = useProduct(id, wilayaId, ready);

  return (
    <div className="flex flex-col gap-6">
      {product.isPending ? (
        <div className="flex items-center gap-4 rounded-[28px] bg-white p-5 shadow-soft">
          <Skeleton className="size-24 rounded-[18px]" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-4 w-1/4" />
          </div>
        </div>
      ) : product.isError ? (
        <ErrorState onRetry={() => void product.refetch()} message={product.error.message} />
      ) : (
        <header className="flex flex-wrap items-center gap-4 rounded-[28px] bg-white p-5 shadow-soft">
          <StorageImage
            bucket="product-images"
            path={product.data.cover_path}
            alt=""
            className="size-24 shrink-0 rounded-[18px]"
          />
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl font-bold text-navy">
              {language === "ar" && product.data.name_ar ? product.data.name_ar : product.data.name}
            </h2>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-navy/70">
              {product.data.category ? categoryName(product.data.category, language) : null}
              {product.data.is_demo ? <IllustrativeTag /> : null}
            </p>
          </div>
          {product.data.score ? (
            <ScoreChip score={product.data.score.winning_score} label={t.common.score} />
          ) : null}
        </header>
      )}
      <PagePlaceholder page="product" />
    </div>
  );
}
