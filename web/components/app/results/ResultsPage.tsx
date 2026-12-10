"use client";

import { Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import { DeliveredRateChart, OrdersByWilayaChart } from "@/components/app/charts/Charts";
import { DeliveredRateChip } from "@/components/app/DeliveredRateChip";
import { EmptyState } from "@/components/app/EmptyState";
import { ErrorState } from "@/components/app/ErrorState";
import { inputClasses } from "@/components/app/forms/Field";
import { IllustrativeTag } from "@/components/app/IllustrativeTag";
import { OutcomeForm } from "@/components/app/OutcomeForm";
import { ListSkeleton, Skeleton } from "@/components/app/PageSkeletons";
import { productName } from "@/components/app/ProductCard";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { useWilaya } from "@/components/app/providers/WilayaProvider";
import { Modal } from "@/components/app/ui/Drawer";
import { WilayaSelect, wilayaLabel } from "@/components/app/WilayaSelect";
import { Button } from "@/components/ui/Button";
import { useDeleteOutcome, useOutcomeLogs } from "@/hooks/useOutcomes";
import { useProducts } from "@/hooks/useProducts";
import { useWilayas } from "@/hooks/useReference";
import { isolate } from "@/lib/bidi";
import { cn } from "@/lib/cn";
import type { OutcomeFilters } from "@/lib/data/outcomes";
import { formatDate } from "@/lib/dates";
import { isDemoMode } from "@/lib/env";
import { formatRate } from "@/lib/money";
import { ordersByWilaya, outcomeTotals, weeklyDeliveredRate } from "@/lib/outcomeStats";
import type { OutcomeLog } from "@/lib/types";

const CARD = "rounded-[28px] bg-white p-4 shadow-soft sm:p-6";

/** Results (prompt §5.6): log form, filtered logs with edit/delete, two charts, privacy note. */
export function ResultsPage() {
  const { t, language, localeTag } = useLocale();
  const r = t.results;
  const { wilayaId: topWilaya } = useWilaya();
  const [filters, setFilters] = useState<OutcomeFilters>({});
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<OutcomeLog | null>(null);
  const [deleting, setDeleting] = useState<OutcomeLog | null>(null);
  const logs = useOutcomeLogs(filters);
  const allLogs = useOutcomeLogs();
  const products = useProducts({ wilayaId: null });
  const wilayas = useWilayas();
  const remove = useDeleteOutcome();

  const nameOf = (id: string) => {
    const p = products.data?.find((x) => x.id === id);
    return p ? productName(p, language) : "…";
  };
  const wilayaOf = (id: number) => {
    const w = wilayas.data?.find((x) => x.id === id);
    return w ? wilayaLabel(w, language) : String(id);
  };
  const periodOf = (l: OutcomeLog) =>
    `${formatDate(l.period_start, localeTag)} – ${formatDate(l.period_end, localeTag)}`;

  const list = logs.data ?? [];
  const totals = outcomeTotals(list);
  const weeks = weeklyDeliveredRate(list);
  const byWilaya = ordersByWilaya(list);
  const loggedProductIds = [...new Set((allLogs.data ?? []).map((l) => l.product_id))];
  const filtered = Object.values(filters).some((v) => v !== undefined && v !== "");
  const hasAnyLogs = (allLogs.data?.length ?? 0) > 0;

  const setFilter = <K extends keyof OutcomeFilters>(key: K, value: OutcomeFilters[K]) =>
    setFilters((prev) => ({ ...prev, [key]: value || undefined }));

  const logButton = (
    <Button type="button" variant="primary" size="sm" onClick={() => setFormOpen(true)}>
      <Plus className="size-4" aria-hidden />
      {r.log}
    </Button>
  );

  let body;
  if (logs.isPending || allLogs.isPending) {
    body = (
      <>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-72 rounded-[28px]" />
          <Skeleton className="h-72 rounded-[28px]" />
        </div>
        <ListSkeleton rows={6} />
      </>
    );
  } else if (logs.isError) {
    body = <ErrorState onRetry={() => void logs.refetch()} message={logs.error.message} />;
  } else if (!hasAnyLogs) {
    body = <EmptyState title={r.empty} body={r.emptyHint} action={logButton} />;
  } else {
    body = (
      <>
        <p className="text-sm font-bold text-navy" aria-live="polite">
          {r.totals(
            isolate(totals.orders.toLocaleString(localeTag)),
            isolate(totals.rate === null ? "—" : formatRate(totals.rate)),
            list.length,
          )}
        </p>

        <div className="grid gap-6 lg:grid-cols-2">
          <section aria-labelledby="rate-chart" className={CARD}>
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 id="rate-chart" className="text-lg font-bold text-navy">
                  {r.charts.rate}
                </h2>
                <p className="text-xs text-navy/65">{r.charts.rateHint}</p>
              </div>
              {isDemoMode ? <IllustrativeTag /> : null}
            </div>
            {weeks.length === 0 ? (
              <EmptyState compact title={r.charts.empty} />
            ) : (
              <DeliveredRateChart points={weeks} title={r.charts.rate} />
            )}
          </section>
          <section aria-labelledby="orders-chart" className={CARD}>
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 id="orders-chart" className="text-lg font-bold text-navy">
                  {r.charts.orders}
                </h2>
                <p className="text-xs text-navy/65">{r.charts.ordersHint}</p>
              </div>
              {isDemoMode ? <IllustrativeTag /> : null}
            </div>
            {byWilaya.length === 0 ? (
              <EmptyState compact title={r.charts.empty} />
            ) : (
              <OrdersByWilayaChart rows={byWilaya} title={r.charts.orders} />
            )}
          </section>
        </div>

        {list.length === 0 ? (
          <EmptyState
            compact
            title={r.filteredEmpty}
            action={
              <Button type="button" variant="soft" size="sm" onClick={() => setFilters({})}>
                {r.filters.clear}
              </Button>
            }
          />
        ) : (
          <LogsList
            logs={list}
            nameOf={nameOf}
            wilayaOf={wilayaOf}
            periodOf={periodOf}
            onEdit={setEditing}
            onDelete={setDeleting}
          />
        )}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={null}>
        <OpenFromLink onOpen={() => setFormOpen(true)} />
      </Suspense>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-navy/75">{r.intro}</p>
        {logButton}
      </div>

      <section
        aria-label={r.filters.label}
        className="grid gap-4 rounded-[28px] bg-white p-4 shadow-soft sm:grid-cols-2 sm:p-5 xl:grid-cols-4"
      >
        <label className="flex flex-col gap-1.5 text-sm font-bold text-navy">
          {r.filters.product}
          <select
            value={filters.productId ?? ""}
            onChange={(e) => setFilter("productId", e.target.value)}
            className={inputClasses}
          >
            <option value="">{r.filters.allProducts}</option>
            {loggedProductIds.map((id) => (
              <option key={id} value={id}>
                {nameOf(id)}
              </option>
            ))}
          </select>
        </label>
        <WilayaSelect
          allowAll
          label={r.filters.wilaya}
          value={filters.wilayaId ?? null}
          onChange={(id) => setFilter("wilayaId", id ?? undefined)}
        />
        <div className="grid grid-cols-2 gap-3 sm:contents">
          <label className="flex flex-col gap-1.5 text-sm font-bold text-navy">
            {r.filters.from}
            <input
              type="date"
              value={filters.from ?? ""}
              onChange={(e) => setFilter("from", e.target.value)}
              className={inputClasses}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-bold text-navy">
            {r.filters.to}
            <input
              type="date"
              value={filters.to ?? ""}
              onChange={(e) => setFilter("to", e.target.value)}
              className={inputClasses}
            />
          </label>
        </div>
        {filtered ? (
          <div className="flex justify-end sm:col-span-2 xl:col-span-4">
            <Button type="button" variant="soft" size="sm" onClick={() => setFilters({})}>
              {r.filters.clear}
            </Button>
          </div>
        ) : null}
      </section>

      {body}

      <p className="flex items-start gap-2.5 rounded-[20px] bg-light/70 p-4 text-sm text-navy/80">
        <Lock className="mt-0.5 size-4 shrink-0 text-deep" aria-hidden />
        {t.outcome.privacy}
      </p>

      <Modal
        open={formOpen || editing !== null}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        title={editing ? r.editTitle : t.outcome.title}
        description={t.outcome.description}
        size="lg"
      >
        {formOpen || editing ? (
          <OutcomeForm
            key={editing?.id ?? `new-${topWilaya ?? "all"}`}
            log={editing ?? undefined}
            logProductName={editing ? nameOf(editing.product_id) : ""}
            defaultWilayaId={filters.wilayaId ?? topWilaya}
            onSaved={() => {
              setFormOpen(false);
              setEditing(null);
            }}
            onCancel={() => {
              setFormOpen(false);
              setEditing(null);
            }}
          />
        ) : null}
      </Modal>

      <Modal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={r.confirmTitle}
        description={
          deleting ? r.confirmBody(nameOf(deleting.product_id), periodOf(deleting)) : undefined
        }
      >
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="soft" size="sm" onClick={() => setDeleting(null)}>
            {t.common.cancel}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            className="bg-red-700 hover:bg-red-800"
            disabled={remove.isPending}
            onClick={() => {
              if (!deleting) return;
              remove.mutate(deleting.id, {
                onSuccess: () => {
                  toast.success(r.deleted);
                  setDeleting(null);
                },
                onError: (e) => toast.error(e.message),
              });
            }}
          >
            {r.confirm}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

/** "Log results" quick actions link here with ?log=1: open the form once, then drop the flag. */
function OpenFromLink({ onOpen }: { onOpen: () => void }) {
  const router = useRouter();
  const wantsLog = useSearchParams().get("log") === "1";
  useEffect(() => {
    if (!wantsLog) return;
    onOpen();
    router.replace("/app/results", { scroll: false });
  }, [wantsLog, onOpen, router]);
  return null;
}

function LogsList({
  logs,
  nameOf,
  wilayaOf,
  periodOf,
  onEdit,
  onDelete,
}: {
  logs: OutcomeLog[];
  nameOf: (id: string) => string;
  wilayaOf: (id: number) => string;
  periodOf: (l: OutcomeLog) => string;
  onEdit: (l: OutcomeLog) => void;
  onDelete: (l: OutcomeLog) => void;
}) {
  const { t } = useLocale();
  const r = t.results;
  const th = "border-b border-navy/10 px-3 pb-2.5 font-bold text-navy/70";
  const td = "border-b border-navy/[0.06] px-3 py-2.5";

  const actions = (l: OutcomeLog) => (
    <span className="inline-flex gap-1">
      <button
        type="button"
        onClick={() => onEdit(l)}
        aria-label={r.editLabel(nameOf(l.product_id), periodOf(l))}
        className="grid size-10 place-items-center rounded-full text-navy/70 transition hover:bg-light hover:text-navy"
      >
        <Pencil className="size-4" aria-hidden />
      </button>
      <button
        type="button"
        onClick={() => onDelete(l)}
        aria-label={r.deleteLabel(nameOf(l.product_id), periodOf(l))}
        className="grid size-10 place-items-center rounded-full text-navy/70 transition hover:bg-red-50 hover:text-red-700"
      >
        <Trash2 className="size-4" aria-hidden />
      </button>
    </span>
  );

  return (
    <section aria-label={r.table.caption}>
      {/* Below xl the content column is too narrow for eight columns: one card per log. */}
      <ul className="grid gap-3 md:grid-cols-2 xl:hidden">
        {logs.map((l) => (
          <li key={l.id} className="rounded-[22px] bg-white p-4 shadow-soft">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold text-navy">
                  <bdi>{nameOf(l.product_id)}</bdi>
                </p>
                <p className="text-xs text-navy/65">
                  {wilayaOf(l.wilaya_id)} · {periodOf(l)}
                </p>
              </div>
              <DeliveredRateChip rate={l.delivered / l.orders_total} />
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
              <div>
                <dt className="text-navy/65">{r.table.orders}</dt>
                <dd className="font-bold tabular-nums text-navy">{l.orders_total}</dd>
              </div>
              <div>
                <dt className="text-navy/65">{r.table.delivered}</dt>
                <dd className="font-bold tabular-nums text-navy">{l.delivered}</dd>
              </div>
              <div>
                <dt className="text-navy/65">{r.table.returned}</dt>
                <dd className="font-bold tabular-nums text-navy">{l.returned}</dd>
              </div>
            </dl>
            <div className="mt-2 flex items-center justify-between gap-2">
              {l.is_demo ? <IllustrativeTag /> : <span />}
              {actions(l)}
            </div>
          </li>
        ))}
      </ul>

      {/* Wide screens: a table. */}
      <div className="relative hidden overflow-x-auto rounded-[28px] bg-white p-3 shadow-soft sm:p-4 xl:block">
        <table className="w-full min-w-[760px] border-separate border-spacing-0 text-sm">
          <caption className="sr-only">{r.table.caption}</caption>
          <thead>
            <tr>
              <th scope="col" className={cn(th, "text-start")}>
                {r.table.product}
              </th>
              <th scope="col" className={cn(th, "text-start")}>
                {r.table.period}
              </th>
              <th scope="col" className={cn(th, "text-start")}>
                {r.table.wilaya}
              </th>
              <th scope="col" className={cn(th, "text-end")}>
                {r.table.orders}
              </th>
              <th scope="col" className={cn(th, "text-end")}>
                {r.table.delivered}
              </th>
              <th scope="col" className={cn(th, "text-end")}>
                {r.table.returned}
              </th>
              <th scope="col" className={cn(th, "text-end")}>
                {r.table.rate}
              </th>
              <th scope="col" className={cn(th, "text-end")}>
                <span className="sr-only">{r.table.actions}</span>
              </th>
            </tr>
          </thead>
          <tbody className="text-navy">
            {logs.map((l) => (
              <tr key={l.id} className="transition hover:bg-soft-white">
                <th scope="row" className={cn(td, "text-start font-bold")}>
                  <bdi>{nameOf(l.product_id)}</bdi>
                  {l.is_demo ? <IllustrativeTag className="ms-2 align-middle" /> : null}
                </th>
                <td className={cn(td, "whitespace-nowrap")}>{periodOf(l)}</td>
                <td className={td}>{wilayaOf(l.wilaya_id)}</td>
                <td className={cn(td, "text-end tabular-nums")}>{l.orders_total}</td>
                <td className={cn(td, "text-end tabular-nums")}>{l.delivered}</td>
                <td className={cn(td, "text-end tabular-nums")}>{l.returned}</td>
                <td className={cn(td, "text-end")}>
                  <DeliveredRateChip rate={l.delivered / l.orders_total} />
                </td>
                <td className={cn(td, "text-end")}>{actions(l)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
