"use client";

import { ExternalLink, Search as SearchIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { BudgetBanner } from "@/components/app/BudgetBanner";
import { EmptyState } from "@/components/app/EmptyState";
import { ErrorState } from "@/components/app/ErrorState";
import { IllustrativeTag } from "@/components/app/IllustrativeTag";
import { ListSkeleton } from "@/components/app/PageSkeletons";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { StorageImage } from "@/components/app/StorageImage";
import { Button } from "@/components/ui/Button";
import { useFindStores, useStoreResults } from "@/hooks/useSearch";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/dates";
import { WorkerError } from "@/lib/data/worker";
import { isDemoMode } from "@/lib/env";
import type { StoreResult } from "@/lib/types";

const COUNTRIES = ["dz", "fr", "ma", "tn"] as const;
type Country = (typeof COUNTRIES)[number];

/** One store selling the product: picture, title, shop, price, stock, link. */
export function StoreResultRow({ store }: { store: StoreResult }) {
  const { t } = useLocale();
  const shop = store.shop ?? t.search.stores.unknownShop;
  return (
    <li className="flex items-center gap-3 rounded-[18px] bg-white p-3 shadow-soft sm:gap-4">
      <StorageImage src={store.image_url} alt="" className="size-16 shrink-0 rounded-[14px]" />
      <div className="min-w-0 flex-1">
        <p dir="auto" className="truncate text-start text-sm font-bold text-navy">
          {store.title ?? shop}
        </p>
        <p className="mt-0.5 truncate text-xs text-navy/70">{shop}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          {store.price_text ? (
            <span className="text-sm font-bold tabular-nums text-navy">{store.price_text}</span>
          ) : null}
          {store.in_stock != null ? (
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[11px] font-bold",
                store.in_stock ? "bg-emerald-50 text-emerald-800" : "bg-navy/[0.06] text-navy/70",
              )}
            >
              {store.in_stock ? t.search.stores.inStock : t.search.stores.outOfStock}
            </span>
          ) : null}
        </div>
      </div>
      {store.url ? (
        <a
          href={store.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t.search.stores.visit(shop)}
          className="grid size-10 shrink-0 place-items-center rounded-full bg-light text-deep transition hover:bg-deep hover:text-white"
        >
          <ExternalLink className="size-4" aria-hidden />
        </a>
      ) : null}
    </li>
  );
}

/**
 * "Find online stores": cached results for the photo and country, or ask the worker.
 * Without a search (a product opened from the catalogue), only cached results show, and
 * `noSearch` says how to get more.
 */
export function StoresPanel({
  searchId,
  imageHash,
  noSearch,
}: {
  searchId: number | null;
  imageHash: string | null;
  noSearch?: ReactNode;
}) {
  const { t, localeTag } = useLocale();
  const s = t.search.stores;
  const [country, setCountry] = useState<Country>("dz");
  const stores = useStoreResults(imageHash, country);
  const find = useFindStores(searchId, imageHash);
  const budget = find.error instanceof WorkerError && find.error.isBudgetReached;

  const run = () =>
    find.mutate(country, {
      onError: (e) => {
        if (!(e instanceof WorkerError && e.isBudgetReached)) toast.error(e.message);
      },
    });

  const canFind = searchId !== null;
  const findButton = (label: string) =>
    canFind ? (
      <Button type="button" variant="primary" size="sm" onClick={run} disabled={find.isPending}>
        <SearchIcon className="size-4" aria-hidden />
        {find.isPending ? s.finding : label}
      </Button>
    ) : null;

  const list = stores.data ?? [];
  const fetchedAt = list[0]?.fetched_at;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="max-w-xl text-sm text-navy/70">{s.intro}</p>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm font-bold text-navy">
            {s.country}
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value as Country)}
              className="h-10 rounded-full border border-navy/15 bg-white px-3 text-sm font-bold text-navy"
            >
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>
                  {s.countries[c]}
                </option>
              ))}
            </select>
          </label>
          {list.length > 0 ? findButton(s.refresh) : null}
        </div>
      </div>

      {budget ? <BudgetBanner /> : null}

      {(stores.isPending && imageHash) || find.isPending ? (
        <ListSkeleton rows={4} />
      ) : stores.isError ? (
        <ErrorState onRetry={() => void stores.refetch()} />
      ) : list.length === 0 && !canFind ? (
        <EmptyState title={s.empty} action={noSearch} />
      ) : list.length === 0 ? (
        <EmptyState
          title={find.isSuccess ? s.empty : s.none}
          action={findButton(find.isSuccess ? s.refresh : s.find)}
        />
      ) : (
        <>
          <ul className="flex flex-col gap-2.5">
            {list.map((store) => (
              <StoreResultRow key={store.id} store={store} />
            ))}
          </ul>
          <p className="flex items-center gap-2 text-xs text-navy/65">
            {fetchedAt ? s.fetched(formatDate(fetchedAt, localeTag)) : null}
            {isDemoMode ? <IllustrativeTag /> : null}
          </p>
        </>
      )}
    </div>
  );
}
