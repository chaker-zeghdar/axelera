"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { EmptyState } from "@/components/app/EmptyState";
import { ErrorState } from "@/components/app/ErrorState";
import { Skeleton } from "@/components/app/PageSkeletons";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { useWilaya } from "@/components/app/providers/WilayaProvider";
import { buttonClasses } from "@/components/ui/Button";
import { useProduct } from "@/hooks/useProducts";
import { DataError } from "@/lib/data/core";
import { AdKitSection } from "./AdKitSection";
import { CreativesSection } from "./CreativesSection";
import { ProductHeader } from "./ProductHeader";
import { ProfitSection } from "./ProfitSection";
import { ResultsSection } from "./ResultsSection";
import { ScoreSection } from "./ScoreSection";
import { SectionNav } from "./SectionNav";
import { StoresSection } from "./StoresSection";
import { SuppliersSection } from "./SuppliersSection";
import { WilayaSection } from "./WilayaSection";
import { useBreadcrumb } from "@/components/app/shell/Breadcrumb";

/** The product page (prompt §5.5): header, sticky section nav, then the 8 sections. */
export function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useLocale();
  const global = useWilaya();
  // The page starts on your wilaya; picking another here only changes this page.
  const [picked, setPicked] = useState<{ id: number | null } | null>(null);
  const wilayaId = picked ? picked.id : global.wilayaId;
  const product = useProduct(id, wilayaId, global.ready);
  useBreadcrumb(product.data?.name);

  const selectWilaya = (next: number | null) => {
    setPicked({ id: next });
    document.getElementById("score")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (product.isPending) return <ProductPageSkeleton />;

  if (product.isError) {
    const error = product.error;
    // A malformed id (22P02) is a missing product too.
    const notFound =
      error instanceof DataError && (error.code === "not_found" || error.code === "22P02");
    return notFound ? (
      <EmptyState
        title={t.product.notFound}
        action={
          <Link href="/app/products" className={buttonClasses("soft", "sm")}>
            <ArrowLeft className="size-4 rtl:-scale-x-100" aria-hidden />
            {t.product.backToProducts}
          </Link>
        }
      />
    ) : (
      <ErrorState onRetry={() => void product.refetch()} message={error.message} />
    );
  }

  const p = product.data;
  return (
    <div className="flex flex-col gap-5">
      <ProductHeader
        product={p}
        wilayaId={wilayaId}
        onWilayaChange={(next) => setPicked({ id: next })}
      />
      <SectionNav />
      <ScoreSection score={p.score} />
      <WilayaSection productId={p.id} wilayaId={wilayaId} onSelect={selectWilaya} />
      <CreativesSection productId={p.id} />
      <StoresSection productId={p.id} />
      <SuppliersSection productId={p.id} />
      <ProfitSection productId={p.id} wilayaId={wilayaId} score={p.score} />
      <AdKitSection productId={p.id} />
      <ResultsSection productId={p.id} productName={p.name} wilayaId={wilayaId} />
    </div>
  );
}

function ProductPageSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true">
      <div className="flex items-center gap-4 rounded-[28px] bg-white p-5 shadow-soft">
        <Skeleton className="size-20 rounded-[18px] sm:size-24" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      </div>
      <Skeleton className="h-10 w-full rounded-full" />
      <div className="rounded-[28px] bg-white p-6 shadow-soft">
        <div className="grid gap-6 md:grid-cols-[auto_1fr]">
          <Skeleton className="mx-auto size-[148px] rounded-full" />
          <div className="flex flex-col gap-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-4/6" />
            <Skeleton className="h-16 w-full rounded-[20px]" />
          </div>
        </div>
      </div>
    </div>
  );
}
