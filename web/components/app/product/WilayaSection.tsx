"use client";

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/app/EmptyState";
import { ErrorState } from "@/components/app/ErrorState";
import { ListSkeleton, Skeleton } from "@/components/app/PageSkeletons";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { ScoreChip } from "@/components/app/ScoreChip";
import { wilayaLabel } from "@/components/app/WilayaSelect";
import { useProductScores } from "@/hooks/useProductPage";
import { useWilayas } from "@/hooks/useReference";
import { isolate } from "@/lib/bidi";
import { cn } from "@/lib/cn";
import { formatRate } from "@/lib/money";
import type { ProductScore, Wilaya } from "@/lib/types";
import { ProductSection } from "./Section";

type SortKey = "wilaya" | "score" | "delivered" | "pages";

/** Delivered-rate bins for the tiles. Light bins use navy text, the dark one white (contrast). */
const BINS = [
  { min: 0.8, className: "bg-deep text-white", label: "≥ 80%" },
  { min: 0.7, className: "bg-primary/45 text-navy", label: "70–79%" },
  { min: 0.6, className: "bg-primary/20 text-navy", label: "60–69%" },
  { min: 0, className: "bg-slate-200 text-navy", label: "< 60%" },
] as const;

function binFor(rate: number) {
  return BINS.find((b) => rate >= b.min) ?? BINS[BINS.length - 1];
}

/** Section 2: scores per wilaya as a sortable table, and a tile grid of delivered rates. */
export function WilayaSection({
  productId,
  wilayaId,
  onSelect,
}: {
  productId: string;
  wilayaId: number | null;
  onSelect: (id: number | null) => void;
}) {
  const { t, language } = useLocale();
  const w = t.product.wilayas;
  const scores = useProductScores(productId);
  const wilayas = useWilayas();
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: "score", desc: true });

  const byId = useMemo(
    () => new Map((wilayas.data ?? []).map((x) => [x.id, x] as const)),
    [wilayas.data],
  );
  const name = (id: number | null) => {
    if (id === null) return t.common.allAlgeria;
    const found = byId.get(id);
    return found ? wilayaLabel(found, language) : String(id);
  };

  const list = scores.data ?? [];
  const national = list.find((s) => s.wilaya_id === null) ?? null;
  const perWilaya = list.filter((s) => s.wilaya_id !== null);
  const sorted = [...perWilaya].sort((a, b) => {
    const value = (s: ProductScore): number | string =>
      sort.key === "wilaya"
        ? name(s.wilaya_id)
        : sort.key === "score"
          ? s.winning_score
          : sort.key === "delivered"
            ? (s.delivered_rate ?? -1)
            : (s.active_pages ?? -1);
    const va = value(a);
    const vb = value(b);
    const cmp =
      typeof va === "string" && typeof vb === "string"
        ? va.localeCompare(vb, language)
        : (va as number) - (vb as number);
    return sort.desc ? -cmp : cmp;
  });
  const rows = national ? [national, ...sorted] : sorted;

  const headers: { key: SortKey; label: string; numeric: boolean }[] = [
    { key: "wilaya", label: w.wilaya, numeric: false },
    { key: "score", label: w.score, numeric: true },
    { key: "delivered", label: w.delivered, numeric: true },
    { key: "pages", label: w.activePages, numeric: true },
  ];

  const toggleSort = (key: SortKey) =>
    setSort((prev) =>
      prev.key === key ? { key, desc: !prev.desc } : { key, desc: key !== "wilaya" },
    );

  let body;
  if (scores.isPending) {
    body = (
      <div className="grid gap-6 xl:grid-cols-2">
        <ListSkeleton rows={5} />
        <Skeleton className="h-72 rounded-[22px]" />
      </div>
    );
  } else if (scores.isError) {
    body = <ErrorState onRetry={() => void scores.refetch()} />;
  } else if (perWilaya.length === 0) {
    body = <EmptyState compact title={w.empty} />;
  } else {
    body = (
      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <table className="w-full min-w-[19rem] border-separate border-spacing-0 text-sm">
            <caption className="sr-only">{w.caption}</caption>
            <thead>
              <tr>
                {headers.map((h) => {
                  const active = sort.key === h.key;
                  const Icon = !active ? ArrowUpDown : sort.desc ? ArrowDown : ArrowUp;
                  return (
                    <th
                      key={h.key}
                      scope="col"
                      aria-sort={active ? (sort.desc ? "descending" : "ascending") : undefined}
                      className={cn(
                        "border-b border-navy/10 pb-2 font-bold text-navy/70",
                        h.numeric ? "text-end" : "text-start",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSort(h.key)}
                        aria-label={w.sortBy(h.label)}
                        className={cn(
                          "inline-flex min-h-9 items-center gap-1 rounded-full px-2 py-1 leading-tight transition hover:bg-light hover:text-navy sm:whitespace-nowrap",
                          active && "text-navy",
                          h.numeric ? "-me-2 flex-row-reverse" : "-ms-2",
                        )}
                      >
                        {h.label}
                        <Icon className="size-3.5" aria-hidden />
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => {
                const current = s.wilaya_id === wilayaId;
                return (
                  <tr
                    key={s.id}
                    className={cn(
                      "transition",
                      current ? "bg-light" : "hover:bg-soft-white",
                      s.wilaya_id === null && "font-bold",
                    )}
                  >
                    <th
                      scope="row"
                      className="border-b border-navy/[0.06] py-1.5 text-start font-bold"
                    >
                      <button
                        type="button"
                        onClick={() => onSelect(s.wilaya_id)}
                        aria-label={w.show(name(s.wilaya_id))}
                        aria-current={current ? "true" : undefined}
                        className="-ms-2 inline-flex h-9 items-center gap-2 rounded-full px-2 text-start text-navy hover:text-deep hover:underline"
                      >
                        {name(s.wilaya_id)}
                        {current ? (
                          <span className="rounded-full bg-deep px-2 py-0.5 text-[10px] text-white">
                            {w.current}
                          </span>
                        ) : null}
                      </button>
                    </th>
                    <td className="border-b border-navy/[0.06] py-1.5 text-end">
                      <ScoreChip
                        score={s.winning_score}
                        className="min-w-[2.5rem] py-0.5 text-xs"
                      />
                    </td>
                    <td className="border-b border-navy/[0.06] py-1.5 text-end tabular-nums text-navy">
                      {s.delivered_rate === null || s.sample_orders === 0 ? (
                        <span className="inline-block max-w-[9rem] text-xs leading-snug text-navy/60">
                          {t.common.notEnoughData}
                        </span>
                      ) : (
                        isolate(formatRate(s.delivered_rate))
                      )}
                    </td>
                    <td className="border-b border-navy/[0.06] py-1.5 text-end tabular-nums text-navy">
                      {s.active_pages ?? "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <WilayaTiles
          wilayas={wilayas.data ?? []}
          scores={perWilaya}
          current={wilayaId}
          onSelect={onSelect}
        />
      </div>
    );
  }

  return (
    <ProductSection id="wilayas" title={w.title} intro={w.intro}>
      {body}
    </ProductSection>
  );
}

/** All 69 wilayas as tiles, the delivered rate written inside (colour is never alone). */
function WilayaTiles({
  wilayas,
  scores,
  current,
  onSelect,
}: {
  wilayas: Wilaya[];
  scores: ProductScore[];
  current: number | null;
  onSelect: (id: number | null) => void;
}) {
  const { t, language } = useLocale();
  const w = t.product.wilayas;
  const rateFor = new Map(
    scores.map((s) => [s.wilaya_id, s.sample_orders > 0 ? s.delivered_rate : null] as const),
  );
  const ordered = [...wilayas].sort((a, b) => (a.code ?? a.id) - (b.code ?? b.id));

  return (
    <div>
      <h3 className="text-sm font-bold text-navy">{w.gridTitle}</h3>
      <p className="mt-0.5 text-xs text-navy/65">{w.gridHint}</p>
      <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] gap-1.5">
        {ordered.map((wilaya) => {
          const rate = rateFor.get(wilaya.id) ?? null;
          const label = wilayaLabel(wilaya, language);
          const isCurrent = wilaya.id === current;
          return (
            <li key={wilaya.id}>
              <button
                type="button"
                onClick={() => onSelect(wilaya.id)}
                aria-label={
                  rate === null
                    ? w.gridNoData(label)
                    : w.gridLabel(label, isolate(formatRate(rate)))
                }
                aria-current={isCurrent ? "true" : undefined}
                title={label}
                className={cn(
                  "flex h-12 w-full flex-col items-center justify-center rounded-[10px] text-center leading-none transition hover:scale-105",
                  rate === null
                    ? "border border-dashed border-navy/20 bg-white text-navy/60"
                    : binFor(rate).className,
                  isCurrent && "outline-2 outline-offset-2 outline-navy",
                )}
              >
                <span className="text-[10px] font-bold opacity-80">{wilaya.code ?? wilaya.id}</span>
                <span className="mt-1 text-xs font-bold tabular-nums">
                  {rate === null ? "—" : `${Math.round(rate * 100)}%`}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <ul className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-navy/75">
        <li className="font-bold">{w.legendLow}</li>
        {[...BINS].reverse().map((b) => (
          <li key={b.label} className="inline-flex items-center gap-1.5">
            <span className={cn("size-3.5 rounded-[4px]", b.className)} aria-hidden />
            <span dir="ltr">{b.label}</span>
          </li>
        ))}
        <li className="font-bold">{w.legendHigh}</li>
        <li className="inline-flex items-center gap-1.5">
          <span
            className="size-3.5 rounded-[4px] border border-dashed border-navy/30"
            aria-hidden
          />
          {t.common.notEnoughData}
        </li>
      </ul>
    </div>
  );
}
