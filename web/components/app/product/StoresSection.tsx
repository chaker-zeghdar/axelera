"use client";

import { Camera } from "lucide-react";
import Link from "next/link";
import { ErrorState } from "@/components/app/ErrorState";
import { ListSkeleton } from "@/components/app/PageSkeletons";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { StoresPanel } from "@/components/app/search/StoresPanel";
import { buttonClasses } from "@/components/ui/Button";
import { useProductSearchRef } from "@/hooks/useProductPage";
import { ProductSection } from "./Section";

/** "Run a photo search" link, shown where the worker needs a search to look things up. */
export function PhotoSearchLink() {
  const { t } = useLocale();
  return (
    <Link href="/app/search" className={buttonClasses("soft", "sm")}>
      <Camera className="size-4" aria-hidden />
      {t.product.stores.searchCta}
    </Link>
  );
}

/** Section 4: online stores for the product's photo hash (same panel as photo search). */
export function StoresSection({ productId }: { productId: string }) {
  const { t } = useLocale();
  const ref = useProductSearchRef(productId);
  const noSearch = ref.data?.searchId === null;

  return (
    <ProductSection
      id="stores"
      title={t.product.stores.title}
      intro={noSearch ? t.product.stores.noSearch : undefined}
    >
      {ref.isPending ? (
        <ListSkeleton rows={3} />
      ) : ref.isError ? (
        <ErrorState onRetry={() => void ref.refetch()} />
      ) : (
        <StoresPanel
          searchId={ref.data.searchId}
          imageHash={ref.data.imageHash}
          noSearch={<PhotoSearchLink />}
        />
      )}
    </ProductSection>
  );
}
