"use client";

import { LayoutGrid, Rows3, SlidersHorizontal } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CategoryChips } from "@/components/app/CategoryChips";
import { EmptyState } from "@/components/app/EmptyState";
import { ErrorState } from "@/components/app/ErrorState";
import { IllustrativeTag } from "@/components/app/IllustrativeTag";
import { CardGridSkeleton, ListSkeleton } from "@/components/app/PageSkeletons";
import { competitionTier, ProductCard, productName } from "@/components/app/ProductCard";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { useWilaya } from "@/components/app/providers/WilayaProvider";
import { ScoreChip } from "@/components/app/ScoreChip";
import { StorageImage } from "@/components/app/StorageImage";
import { Segmented } from "@/components/app/ui/Segmented";
import { WatchStar } from "@/components/app/WatchStar";
import { wilayaLabel } from "@/components/app/WilayaSelect";
import { Button } from "@/components/ui/Button";
import { useProducts } from "@/hooks/useProducts";
import { useCategories, useWilayas } from "@/hooks/useReference";
import { isolate } from "@/lib/bidi";
import { cn } from "@/lib/cn";
import { PRODUCT_SORTS, type ProductSort } from "@/lib/data/products";
import { formatRate } from "@/lib/money";
import { appBlurIn, appStagger } from "@/lib/motion";
import type { ProductWithScore } from "@/lib/types";
import { useMediaQuery } from "@/lib/useMediaQuery";

type View = "grid" | "table";

/** A value that follows `value` after it stops changing for `ms` (slider → query). */
function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), ms);
    return () => window.clearTimeout(id);
  }, [value, ms]);
  return debounced;
}

/** Winning products (prompt §5.4): filters, then a grid or a table of products. */
export function ProductsPage() {
  const { t, language } = useLocale();
  const c = t.catalog;
  const { wilayaId, ready } = useWilaya();
  const categories = useCategories();
  const wilayas = useWilayas();
  const [categoryIds, setCategoryIds] = useState<number[]>([]);
  const [minScore, setMinScore] = useState(0);
  const [withSellerData, setWithSellerData] = useState(false);
  const [sort, setSort] = useState<ProductSort>("score");
  const [view, setView] = useState<View>("grid");
  // Tables become cards on phones.
  const wide = useMediaQuery("(min-width: 768px)");
  const shownView: View = wide ? view : "grid";
  const debouncedMin = useDebounced(minScore, 250);

  const products = useProducts(
    { wilayaId, categoryIds, minScore: debouncedMin, withSellerData, sort },
    ready,
  );
  const filtered = categoryIds.length > 0 || minScore > 0 || withSellerData;
  const clear = () => {
    setCategoryIds([]);
    setMinScore(0);
    setWithSellerData(false);
  };

  const wilaya = wilayas.data?.find((w) => w.id === wilayaId);
  const placeName = wilaya ? wilayaLabel(wilaya, language) : t.common.allAlgeria;
  const list = products.data ?? [];

  return (
    <div className="flex flex-col gap-5">
      <p className="max-w-2xl text-sm text-navy/75">{c.intro}</p>

      <section
        aria-labelledby="filters-title"
        className="flex flex-col gap-4 rounded-[28px] bg-white p-4 shadow-soft sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="filters-title"
            className="inline-flex items-center gap-2 text-base font-bold text-navy"
          >
            <SlidersHorizontal className="size-4 text-deep" aria-hidden />
            {c.filters.label}
          </h2>
          <p className="text-xs text-navy/65">{c.filters.wilaya(placeName)}</p>
        </div>

        <div>
          <p aria-hidden className="mb-2 text-sm font-bold text-navy">
            {c.filters.category}
          </p>
          <CategoryChips
            categories={categories.data ?? []}
            value={categoryIds}
            onChange={setCategoryIds}
            label={c.filters.category}
          />
        </div>

        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
            <label className="flex min-w-[min(100%,16rem)] flex-1 flex-col gap-2 text-sm font-bold text-navy">
              <span className="flex items-center justify-between gap-2">
                {c.filters.minScore}
                <span className="rounded-full bg-light px-2.5 py-0.5 tabular-nums text-deep">
                  {minScore}
                </span>
              </span>
              <input
                type="range"
                min={0}
                max={90}
                step={5}
                value={minScore}
                onChange={(e) => setMinScore(Number(e.target.value))}
                className="axl-range"
                style={{ ["--fill" as string]: `${(minScore / 90) * 100}%` }}
              />
            </label>
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2.5 text-sm font-bold text-navy">
              <input
                type="checkbox"
                role="switch"
                checked={withSellerData}
                onChange={(e) => setWithSellerData(e.target.checked)}
                className="peer sr-only"
              />
              <span
                aria-hidden
                className="relative h-6 w-11 shrink-0 rounded-full bg-navy/20 transition peer-checked:bg-deep peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent after:absolute after:start-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5 rtl:peer-checked:after:-translate-x-5"
              />
              {c.filters.sellerData}
            </label>
          </div>
          {filtered ? (
            <Button type="button" variant="soft" size="sm" onClick={clear}>
              {c.filters.clear}
            </Button>
          ) : null}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span aria-hidden className="text-sm font-bold text-navy">
            {c.filters.sort}
          </span>
          <Segmented
            size="sm"
            label={c.filters.sort}
            value={sort}
            onChange={setSort}
            options={PRODUCT_SORTS.map((value) => ({ value, label: c.filters.sorts[value] }))}
          />
        </div>
        <div className="flex items-center gap-3">
          <p className="text-sm font-bold text-navy/70" aria-live="polite">
            {products.isSuccess ? c.count(list.length) : null}
          </p>
          {wide ? (
            <Segmented
              size="sm"
              label={c.view.label}
              value={view}
              onChange={setView}
              options={[
                {
                  value: "grid",
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <LayoutGrid className="size-4" aria-hidden />
                      {c.view.grid}
                    </span>
                  ),
                },
                {
                  value: "table",
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <Rows3 className="size-4" aria-hidden />
                      {c.view.table}
                    </span>
                  ),
                },
              ]}
            />
          ) : null}
        </div>
      </div>

      <div aria-busy={products.isFetching}>
        {products.isPending ? (
          shownView === "grid" ? (
            <CardGridSkeleton count={6} />
          ) : (
            <ListSkeleton rows={8} />
          )
        ) : products.isError ? (
          <ErrorState onRetry={() => void products.refetch()} message={products.error.message} />
        ) : list.length === 0 ? (
          <EmptyState
            title={c.empty}
            body={c.emptyHint}
            action={
              filtered ? (
                <Button type="button" variant="primary" size="sm" onClick={clear}>
                  {c.filters.clear}
                </Button>
              ) : null
            }
          />
        ) : shownView === "grid" ? (
          <motion.ul
            key={`${sort}-${wilayaId}`}
            variants={appStagger}
            initial="hidden"
            animate="visible"
            className={cn(
              "grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4",
              products.isPlaceholderData && "opacity-60 transition-opacity",
            )}
          >
            {list.map((p, i) => (
              <motion.li key={p.id} variants={appBlurIn}>
                <ProductCard product={p} wilayaId={wilayaId} delay={Math.min(i, 8) * 0.05} />
              </motion.li>
            ))}
          </motion.ul>
        ) : (
          <ProductsTable products={list} wilayaId={wilayaId} />
        )}
      </div>
    </div>
  );
}

function ProductsTable({
  products,
  wilayaId,
}: {
  products: ProductWithScore[];
  wilayaId: number | null;
}) {
  const { t, language } = useLocale();
  const c = t.catalog;
  const th = "border-b border-navy/10 px-3 pb-2.5 pt-1 font-bold text-navy/70";
  const td = "border-b border-navy/[0.06] px-3 py-2.5";

  return (
    <div className="relative overflow-x-auto rounded-[28px] bg-white p-3 shadow-soft sm:p-4">
      <table className="w-full min-w-[860px] border-separate border-spacing-0 text-sm">
        <caption className="sr-only">{c.table.caption}</caption>
        <thead>
          <tr>
            <th scope="col" className={cn(th, "text-start")}>
              {c.table.product}
            </th>
            <th scope="col" className={cn(th, "text-end")}>
              {c.table.score}
            </th>
            <th scope="col" className={cn(th, "text-end")}>
              {c.table.delivered}
            </th>
            <th scope="col" className={cn(th, "text-end")}>
              {c.table.margin}
            </th>
            <th scope="col" className={cn(th, "text-end")}>
              {c.table.competition}
            </th>
            <th scope="col" className={cn(th, "text-end")}>
              {c.table.pages}
            </th>
            <th scope="col" className={cn(th, "text-start")}>
              {c.table.sample}
            </th>
            <th scope="col" className={cn(th, "text-center")}>
              <span className="sr-only">{c.table.watch}</span>
            </th>
          </tr>
        </thead>
        <tbody className="text-navy">
          {products.map((p) => {
            const s = p.score;
            const name = productName(p, language);
            const hasDelivery = s !== null && s.sample_orders > 0 && s.delivered_rate !== null;
            return (
              <tr key={p.id} className="transition hover:bg-soft-white">
                <th scope="row" className={cn(td, "text-start font-bold")}>
                  <span className="flex items-center gap-3">
                    <StorageImage
                      bucket="product-images"
                      path={p.cover_path}
                      alt=""
                      className="size-11 shrink-0 rounded-[12px]"
                    />
                    <span className="min-w-0">
                      <Link
                        href={`/app/products/${p.id}`}
                        className="hover:text-deep hover:underline"
                      >
                        <bdi>{name}</bdi>
                      </Link>
                      {p.is_demo || s?.is_illustrative ? (
                        <IllustrativeTag className="ms-2 align-middle" />
                      ) : null}
                    </span>
                  </span>
                </th>
                <td className={cn(td, "text-end")}>
                  {s ? <ScoreChip score={s.winning_score} label={c.table.score} /> : "—"}
                </td>
                <td className={cn(td, "text-end tabular-nums")}>
                  {hasDelivery ? (
                    isolate(formatRate(s.delivered_rate ?? 0))
                  ) : (
                    <span className="inline-block max-w-[8rem] text-xs leading-snug text-navy/60">
                      {t.common.notEnoughData}
                    </span>
                  )}
                </td>
                <td className={cn(td, "text-end tabular-nums")}>{s?.margin_score ?? "—"}</td>
                <td className={cn(td, "text-end")}>
                  {s?.competition_score != null ? (
                    <span className="inline-flex flex-col items-end">
                      <span className="tabular-nums">{s.competition_score}</span>
                      <span className="text-[11px] text-navy/60">
                        {c.competition[competitionTier(s.competition_score)]}
                      </span>
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
                <td className={cn(td, "text-end tabular-nums")}>{s?.active_pages ?? "—"}</td>
                <td className={cn(td, "text-start text-xs text-navy/70")}>
                  {t.common.sampleSize(s?.sample_orders ?? 0, s?.sample_sellers ?? 0)}
                </td>
                <td className={cn(td, "text-center")}>
                  <WatchStar
                    productId={p.id}
                    productName={name}
                    watched={p.watched}
                    wilayaId={wilayaId}
                    className="mx-auto border border-navy/10"
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
