"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { EmptyState } from "@/components/app/EmptyState";
import { ErrorState } from "@/components/app/ErrorState";
import { Skeleton } from "@/components/app/PageSkeletons";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { StorageImage } from "@/components/app/StorageImage";
import { useDeleteSearch, useSearches } from "@/hooks/useSearch";
import { cn } from "@/lib/cn";
import { formatDate, formatRelative } from "@/lib/dates";
import type { SearchWithCount } from "@/lib/types";

function HistoryRow({ search, active }: { search: SearchWithCount; active: boolean }) {
  const { t, localeTag } = useLocale();
  const remove = useDeleteSearch();
  const [confirming, setConfirming] = useState(false);
  const date = formatDate(search.created_at, localeTag);

  const status =
    search.status === "done"
      ? t.search.history.results(search.result_count)
      : t.search.history.status[search.status];

  return (
    <li className="group relative">
      <Link
        href={`/app/search/${search.id}`}
        aria-current={active ? "page" : undefined}
        aria-label={t.search.history.open(date)}
        className={cn(
          "flex items-center gap-3 rounded-[18px] p-2 pe-12 transition",
          active ? "bg-light" : "hover:bg-light/60",
        )}
      >
        <StorageImage
          bucket="search-uploads"
          path={search.image_path}
          alt=""
          className="size-14 shrink-0 rounded-[14px]"
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold text-navy">
            {formatRelative(search.created_at, localeTag)}
          </span>
          <span
            className={cn(
              "mt-0.5 block truncate text-xs",
              search.status === "failed" ? "font-bold text-red-700" : "text-navy/70",
            )}
          >
            {status}
            {search.product_id ? ` · ${t.search.history.saved}` : ""}
          </span>
        </span>
      </Link>

      <div className="absolute end-2 top-1/2 -translate-y-1/2">
        {confirming ? (
          <div className="flex items-center gap-1 rounded-full bg-white p-1 shadow-soft">
            <button
              type="button"
              autoFocus
              onClick={() =>
                remove.mutate(search.id, {
                  onSuccess: () => toast.success(t.search.history.deleted),
                  onError: (e) => toast.error(e.message),
                  onSettled: () => setConfirming(false),
                })
              }
              disabled={remove.isPending}
              className="h-8 rounded-full bg-red-700 px-3 text-xs font-bold text-white transition hover:bg-red-800"
            >
              {t.search.history.yes}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="h-8 rounded-full px-3 text-xs font-bold text-navy/70 hover:text-navy"
            >
              {t.common.cancel}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            aria-label={t.search.history.deleteLabel(date)}
            className="grid size-9 place-items-center rounded-full text-navy/50 opacity-100 transition hover:bg-white hover:text-red-700 focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
          >
            <Trash2 className="size-4" aria-hidden />
          </button>
        )}
      </div>
    </li>
  );
}

/** The left rail: your past searches, newest first, with delete. */
export function SearchHistory({ activeId, className }: { activeId?: number; className?: string }) {
  const { t } = useLocale();
  const searches = useSearches();

  return (
    <section aria-labelledby="search-history" className={className}>
      <h2
        id="search-history"
        className="px-2 text-xs font-bold uppercase tracking-[0.16em] text-navy/70"
      >
        {t.search.history.title}
      </h2>
      <div className="mt-3">
        {searches.isPending ? (
          <ul className="flex flex-col gap-2" aria-busy="true" aria-label={t.common.loading}>
            {Array.from({ length: 4 }, (_, i) => (
              <li key={i} className="flex items-center gap-3 p-2">
                <Skeleton className="size-14 rounded-[14px]" />
                <span className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-3.5 w-2/3" />
                  <Skeleton className="h-3 w-1/2" />
                </span>
              </li>
            ))}
          </ul>
        ) : searches.isError ? (
          <ErrorState onRetry={() => void searches.refetch()} className="py-6" />
        ) : searches.data.length === 0 ? (
          <EmptyState compact title={t.search.history.empty} />
        ) : (
          <ul className="flex flex-col gap-1">
            {searches.data.map((s) => (
              <HistoryRow key={s.id} search={s} active={s.id === activeId} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
