"use client";

import { ArrowRight, PackagePlus, Plus, RotateCw } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { BudgetBanner } from "@/components/app/BudgetBanner";
import { CreativeCard } from "@/components/app/CreativeCard";
import { CreativeDrawer } from "@/components/app/CreativeDrawer";
import { EmptyState } from "@/components/app/EmptyState";
import { ErrorState } from "@/components/app/ErrorState";
import { FormNotice } from "@/components/app/forms/Field";
import { CardGridSkeleton, Skeleton } from "@/components/app/PageSkeletons";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { StatusSteps } from "@/components/app/StatusSteps";
import { StorageImage } from "@/components/app/StorageImage";
import { Segmented, TabPanel, Tabs } from "@/components/app/ui/Segmented";
import { Button, buttonClasses } from "@/components/ui/Button";
import { useAppSettings } from "@/hooks/useReference";
import { useRetrySearch, useSearch, useSearchResults } from "@/hooks/useSearch";
import { useViewer } from "@/hooks/useViewer";
import { cn } from "@/lib/cn";
import { DataError } from "@/lib/data/core";
import { RESULT_SORTS, sortResults, type ResultSort } from "@/lib/data/searches";
import { WorkerError } from "@/lib/data/worker";
import { formatDateTime } from "@/lib/dates";
import { isDemoMode } from "@/lib/env";
import { appBlurIn, appStagger } from "@/lib/motion";
import type { SearchResultWithCreative } from "@/lib/types";
import { SaveProductDialog } from "./SaveProductDialog";
import { SearchHistory } from "./SearchHistory";
import { StoresPanel } from "./StoresPanel";
import { SuppliersPanel } from "./SuppliersPanel";
import { stepForStatus, useSearchSteps } from "./useSearchSteps";
import { useBreadcrumb } from "@/components/app/shell/Breadcrumb";

type Tab = "matches" | "stores" | "suppliers";

/** A queued search the worker never picked up: offer to run it again. */
const STALLED_AFTER_MS = isDemoMode ? 5_000 : 60_000;

function NewSearchLink() {
  const { t } = useLocale();
  return (
    <Link href="/app/search" className={buttonClasses("soft", "sm")}>
      <Plus className="size-4" aria-hidden />
      {t.search.detail.newSearch}
    </Link>
  );
}

function Matches({
  results,
  threshold,
  onOpen,
}: {
  results: SearchResultWithCreative[];
  threshold: number;
  onOpen: (r: SearchResultWithCreative) => void;
}) {
  const { t } = useLocale();
  const [sort, setSort] = useState<ResultSort>("score");
  const sorted = useMemo(() => sortResults(results, sort), [results, sort]);

  if (results.length === 0) {
    return (
      <EmptyState
        title={t.search.results.empty}
        body={t.search.results.emptyHint}
        action={<NewSearchLink />}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <span aria-hidden className="text-sm font-bold text-navy">
          {t.search.sort.label}
        </span>
        <Segmented
          size="sm"
          label={t.search.sort.label}
          value={sort}
          onChange={setSort}
          options={RESULT_SORTS.map((value) => ({ value, label: t.search.sort[value] }))}
        />
      </div>
      <motion.ul
        key={sort}
        variants={appStagger}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 2xl:grid-cols-4"
      >
        {sorted.map((r) => (
          <motion.li key={r.item_id} variants={appBlurIn}>
            <CreativeCard
              creative={r.creative}
              frame={r.frame}
              score={r.score}
              likelyThreshold={threshold}
              onOpen={() => onOpen(r)}
            />
          </motion.li>
        ))}
      </motion.ul>
    </div>
  );
}

/** /app/search/[id]: live status, then matches, online stores and suppliers. */
export function SearchDetail({ id }: { id: number }) {
  const { t, localeTag } = useLocale();
  const search = useSearch(id);
  const done = search.data?.status === "done";
  const results = useSearchResults(id, done);
  const steps = useSearchSteps(search.data?.source_filter ?? "all");
  const retry = useRetrySearch(id);
  const threshold = useAppSettings().data?.likelyMatchThreshold ?? 0.6;
  const viewer = useViewer();
  useBreadcrumb(search.data ? formatDateTime(search.data.created_at, localeTag) : undefined);
  const [tab, setTab] = useState<Tab>("matches");
  const [open, setOpen] = useState<SearchResultWithCreative | null>(null);
  const [saving, setSaving] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const s = search.data;
  const notFound = search.error instanceof DataError && search.error.code === "not_found";
  const stalled = s?.status === "queued" && now - Date.parse(s.created_at) > STALLED_AFTER_MS;

  // Re-check once the stall delay has passed for a search still waiting.
  const queuedSince = s?.status === "queued" ? Date.parse(s.created_at) : null;
  useEffect(() => {
    if (queuedSince === null) return;
    const wait = Math.max(0, queuedSince + STALLED_AFTER_MS - Date.now()) + 100;
    const timer = window.setTimeout(() => setNow(Date.now()), wait);
    return () => window.clearTimeout(timer);
  }, [queuedSince]);
  const retryBudget = retry.error instanceof WorkerError && retry.error.isBudgetReached;

  const header = s ? (
    <motion.header
      variants={appBlurIn}
      className="flex flex-wrap items-center gap-4 rounded-[28px] bg-white p-4 shadow-soft sm:p-5"
    >
      <StorageImage
        bucket="search-uploads"
        path={s.image_path}
        alt={t.search.detail.yourPhoto}
        className="size-20 shrink-0 rounded-[18px] sm:size-24"
      />
      <div className="min-w-0 flex-1">
        <h2 className="text-xl font-bold text-navy sm:text-2xl">{t.search.detail.title}</h2>
        <p className="mt-1 text-sm text-navy/70">
          {t.search.detail.source(t.search.source[s.source_filter])} ·{" "}
          <span className="whitespace-nowrap">{formatDateTime(s.created_at, localeTag)}</span>
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {s.product_id ? (
          <Link href={`/app/products/${s.product_id}`} className={buttonClasses("primary", "sm")}>
            {t.search.save.openProduct}
            <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
          </Link>
        ) : done ? (
          <Button type="button" variant="primary" size="sm" onClick={() => setSaving(true)}>
            <PackagePlus className="size-4" aria-hidden />
            {t.search.save.button}
          </Button>
        ) : null}
        <NewSearchLink />
      </div>
    </motion.header>
  ) : null;

  let body: ReactNode;
  if (search.isPending) {
    body = (
      <div className="flex flex-col gap-5" aria-busy="true" aria-label={t.common.loading}>
        <Skeleton className="h-28 w-full rounded-[28px]" />
        <CardGridSkeleton count={4} />
      </div>
    );
  } else if (notFound) {
    body = <EmptyState title={t.search.detail.notFound} action={<NewSearchLink />} />;
  } else if (search.isError || !s) {
    body = <ErrorState onRetry={() => void search.refetch()} />;
  } else if (s.status === "failed" || stalled) {
    body = (
      <>
        {header}
        <motion.div variants={appBlurIn} className="flex flex-col items-start gap-4">
          {retryBudget ? (
            <BudgetBanner className="w-full" />
          ) : (
            <FormNotice tone="error">
              {s.status === "failed" ? t.search.detail.failed : t.search.detail.stalled}
              {s.error ? <span className="mt-1 block font-normal">{s.error}</span> : null}
            </FormNotice>
          )}
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => retry.mutate()}
            disabled={retry.isPending}
          >
            <RotateCw className="size-4" aria-hidden />
            {t.search.detail.retry}
          </Button>
        </motion.div>
      </>
    );
  } else if (!done) {
    body = (
      <>
        {header}
        <motion.section
          variants={appBlurIn}
          aria-live="polite"
          className="rounded-[28px] bg-white p-6 shadow-soft sm:p-8"
        >
          <StatusSteps steps={steps} current={stepForStatus(s.status)} />
          <p className="mt-5 text-sm text-navy/70">{t.search.detail.waiting}</p>
        </motion.section>
      </>
    );
  } else {
    const list = results.data ?? [];
    body = (
      <>
        {header}
        <motion.div variants={appBlurIn}>
          <Tabs
            label={t.search.tabs.label}
            idPrefix="search"
            value={tab}
            onChange={setTab}
            tabs={[
              {
                value: "matches",
                label: results.data
                  ? t.search.tabs.matches(list.length)
                  : t.search.tabs.matchesPlain,
              },
              { value: "stores", label: t.search.tabs.stores },
              { value: "suppliers", label: t.search.tabs.suppliers },
            ]}
          />
          <TabPanel idPrefix="search" value={tab} className="pt-5">
            {tab === "matches" ? (
              results.isPending ? (
                <CardGridSkeleton count={8} />
              ) : results.isError ? (
                <ErrorState onRetry={() => void results.refetch()} />
              ) : (
                <Matches results={list} threshold={threshold} onOpen={setOpen} />
              )
            ) : tab === "stores" ? (
              <StoresPanel searchId={id} imageHash={s.image_hash} />
            ) : (
              <SuppliersPanel
                searchId={id}
                imageHash={s.image_hash}
                productId={s.product_id}
                onNeedProduct={() => setSaving(true)}
              />
            )}
          </TabPanel>
        </motion.div>
      </>
    );
  }

  return (
    <div className="grid gap-8 xl:grid-cols-[280px_minmax(0,1fr)]">
      <SearchHistory activeId={id} className="order-last xl:order-first" />
      <motion.div
        variants={appStagger}
        initial="hidden"
        animate="visible"
        className={cn("flex min-w-0 flex-col gap-6")}
      >
        {body}
      </motion.div>

      <CreativeDrawer
        creative={open?.creative ?? null}
        frame={open?.frame ?? null}
        onClose={() => setOpen(null)}
      />
      {s ? (
        <SaveProductDialog
          open={saving}
          onClose={() => setSaving(false)}
          searchId={id}
          defaultCategoryId={viewer.data?.profile.category_ids[0] ?? null}
        />
      ) : null}
    </div>
  );
}
