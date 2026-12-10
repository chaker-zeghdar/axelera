"use client";

import { ArrowDown, ArrowUp, CheckCheck, Minus, Trophy } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertItem } from "@/components/app/AlertItem";
import { DeliveredRateChip } from "@/components/app/DeliveredRateChip";
import { EmptyState } from "@/components/app/EmptyState";
import { ErrorState } from "@/components/app/ErrorState";
import { IllustrativeTag } from "@/components/app/IllustrativeTag";
import { ListSkeleton } from "@/components/app/PageSkeletons";
import { productName } from "@/components/app/ProductCard";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { useWilaya } from "@/components/app/providers/WilayaProvider";
import { ScoreChip } from "@/components/app/ScoreChip";
import { StorageImage } from "@/components/app/StorageImage";
import { Segmented } from "@/components/app/ui/Segmented";
import { Switch } from "@/components/app/ui/Switch";
import { WatchStar } from "@/components/app/WatchStar";
import { Button } from "@/components/ui/Button";
import { useAlerts, useMarkAlertRead, useMarkAllAlertsRead } from "@/hooks/useAlerts";
import { useSetWatchNotify, useWatchlist } from "@/hooks/useWatchlist";
import { cn } from "@/lib/cn";
import type { WatchlistItem } from "@/lib/types";
import { readSeen, rememberSeen, scoreChange, seenKey, type SeenScores } from "@/lib/watchSeen";

const CARD = "rounded-[28px] bg-white p-4 shadow-soft sm:p-6";
type AlertFilter = "all" | "unread";

/** Watchlist and alerts (prompt §5.7). */
export function WatchlistPage() {
  const { t } = useLocale();
  const w = t.watchlist;
  return (
    <div className="flex flex-col gap-6">
      <p className="max-w-2xl text-sm text-navy/75">{w.intro}</p>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <WatchedProducts />
        <AlertsPanel />
      </div>
    </div>
  );
}

function WatchedProducts() {
  const { t, language } = useLocale();
  const w = t.watchlist;
  const { wilayaId, ready } = useWilaya();
  const list = useWatchlist(wilayaId, ready);
  // The scores seen at the last visit: read once, before this visit overwrites them.
  const [baseline] = useState<SeenScores>(() => readSeen());

  useEffect(() => {
    if (!list.data) return;
    const current: SeenScores = {};
    for (const item of list.data) {
      const score = item.product.score?.winning_score;
      if (score != null) current[seenKey(item.product_id, wilayaId)] = score;
    }
    rememberSeen(current);
  }, [list.data, wilayaId]);

  const changeOf = (item: WatchlistItem) =>
    scoreChange(
      baseline[seenKey(item.product_id, wilayaId)],
      item.product.score?.winning_score ?? null,
    );

  let body;
  if (list.isPending) body = <ListSkeleton rows={4} />;
  else if (list.isError)
    body = <ErrorState onRetry={() => void list.refetch()} message={list.error.message} />;
  else if (list.data.length === 0)
    body = (
      <EmptyState
        title={w.empty}
        body={w.emptyHint}
        action={
          <Button href="/app/products" variant="primary" size="sm">
            <Trophy className="size-4" aria-hidden />
            {w.browse}
          </Button>
        }
      />
    );
  else
    body = (
      <>
        {/* Phones and tablets: one card per product. */}
        <ul className="flex flex-col gap-3 lg:hidden">
          {list.data.map((item) => (
            <li key={item.product_id} className="rounded-[22px] border border-navy/[0.08] p-3">
              <div className="flex items-start gap-3">
                <StorageImage
                  bucket="product-images"
                  path={item.product.cover_path}
                  alt=""
                  className="size-16 shrink-0 rounded-[14px]"
                />
                <div className="min-w-0 flex-1">
                  <ProductLink item={item} />
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Score item={item} />
                    <Change value={changeOf(item)} />
                    <Delivered item={item} />
                  </div>
                </div>
                <WatchStar
                  productId={item.product_id}
                  productName={productName(item.product, language)}
                  watched
                  wilayaId={wilayaId}
                />
              </div>
              <div className="mt-2 flex justify-end">
                <NotifySwitch item={item} />
              </div>
            </li>
          ))}
        </ul>

        {/* Wide screens: a table. */}
        <div className="relative hidden overflow-x-auto lg:block">
          <table className="w-full border-separate border-spacing-0 text-sm">
            <caption className="sr-only">{w.table.caption}</caption>
            <thead>
              <tr className="text-navy/70">
                <Th className="text-start">{w.table.product}</Th>
                <Th className="text-center">{w.table.score}</Th>
                <Th className="text-center">
                  <span title={w.changeHint}>{w.table.change}</span>
                </Th>
                <Th className="text-center">{w.table.delivered}</Th>
                <Th className="text-center">{w.table.notify}</Th>
                <Th className="text-end">
                  <span className="sr-only">{w.table.actions}</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {list.data.map((item) => (
                <tr key={item.product_id} className="transition hover:bg-soft-white">
                  <th scope="row" className={cn(TD, "text-start font-normal")}>
                    <div className="flex items-center gap-3">
                      <StorageImage
                        bucket="product-images"
                        path={item.product.cover_path}
                        alt=""
                        className="size-12 shrink-0 rounded-[12px]"
                      />
                      <ProductLink item={item} />
                    </div>
                  </th>
                  <td className={cn(TD, "text-center")}>
                    <Score item={item} />
                  </td>
                  <td className={cn(TD, "text-center")}>
                    <Change value={changeOf(item)} />
                  </td>
                  <td className={cn(TD, "text-center")}>
                    <Delivered item={item} />
                  </td>
                  <td className={cn(TD, "text-center")}>
                    <NotifySwitch item={item} hideLabel />
                  </td>
                  <td className={cn(TD, "text-end")}>
                    <WatchStar
                      productId={item.product_id}
                      productName={productName(item.product, language)}
                      watched
                      wilayaId={wilayaId}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-navy/65">{w.changeHint}</p>
      </>
    );

  return (
    <section aria-labelledby="watched-title" className={CARD}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="watched-title" className="text-xl font-bold text-navy">
          {w.products}
        </h2>
        {list.data && list.data.length > 0 ? (
          <p className="text-sm text-navy/70">{w.count(list.data.length)}</p>
        ) : null}
      </div>
      {body}
    </section>
  );
}

const TD = "border-b border-navy/[0.06] px-3 py-3";

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th scope="col" className={cn("border-b border-navy/10 px-3 pb-2.5 font-bold", className)}>
      {children}
    </th>
  );
}

function ProductLink({ item }: { item: WatchlistItem }) {
  const { language } = useLocale();
  const p = item.product;
  return (
    <div className="min-w-0">
      <Link
        href={`/app/products/${p.id}`}
        className="font-bold text-navy underline-offset-4 hover:underline"
      >
        <bdi>{productName(p, language)}</bdi>
      </Link>
      {p.is_demo || p.score?.is_illustrative ? (
        <IllustrativeTag className="ms-2 align-middle" />
      ) : null}
    </div>
  );
}

function Score({ item }: { item: WatchlistItem }) {
  const { t } = useLocale();
  const score = item.product.score?.winning_score;
  return score == null ? (
    <span className="text-navy/60">—</span>
  ) : (
    <ScoreChip score={Math.round(score)} label={t.common.score} />
  );
}

/** ↑/↓ with the number; never colour alone. "—" when this device has no earlier visit. */
function Change({ value }: { value: number | null }) {
  const { t } = useLocale();
  const w = t.watchlist;
  if (value === null) {
    return (
      <span title={w.changeNew} className="text-navy/60">
        <span aria-hidden>—</span>
        <span className="sr-only">{w.changeNew}</span>
      </span>
    );
  }
  const label = value > 0 ? w.changeUp(value) : value < 0 ? w.changeDown(-value) : w.changeSame;
  const Icon = value > 0 ? ArrowUp : value < 0 ? ArrowDown : Minus;
  return (
    <span
      title={label}
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-sm font-bold tabular-nums",
        value > 0 && "bg-emerald-50 text-emerald-800",
        value < 0 && "bg-red-50 text-red-800",
        value === 0 && "text-navy/65",
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      <span aria-hidden>{Math.abs(value)}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

function Delivered({ item }: { item: WatchlistItem }) {
  const { t } = useLocale();
  const s = item.product.score;
  if (!s || s.sample_orders === 0 || s.delivered_rate === null)
    return <span className="text-xs text-navy/65">{t.common.notEnoughData}</span>;
  return <DeliveredRateChip rate={s.delivered_rate} />;
}

function NotifySwitch({ item, hideLabel = false }: { item: WatchlistItem; hideLabel?: boolean }) {
  const { t, language } = useLocale();
  const w = t.watchlist;
  const notify = useSetWatchNotify();
  const name = productName(item.product, language);
  const on = notify.isPending ? Boolean(notify.variables?.notify) : item.notify;
  return (
    <Switch
      checked={on}
      label={hideLabel ? w.notifyLabel(name) : w.table.notify}
      hideLabel={hideLabel}
      onChange={(next) =>
        notify.mutate(
          { productId: item.product_id, notify: next },
          {
            onSuccess: () => toast.success(next ? w.notifyOn(name) : w.notifyOff(name)),
            onError: (e) => toast.error(e.message),
          },
        )
      }
    />
  );
}

function AlertsPanel() {
  const { t } = useLocale();
  const w = t.watchlist;
  const [filter, setFilter] = useState<AlertFilter>("all");
  const alerts = useAlerts(50);
  const markRead = useMarkAlertRead();
  const markAll = useMarkAllAlertsRead();
  const unread = (alerts.data ?? []).filter((a) => a.read_at === null);
  const shown = filter === "unread" ? unread : (alerts.data ?? []);

  let body;
  if (alerts.isPending) body = <ListSkeleton rows={4} />;
  else if (alerts.isError)
    body = <ErrorState onRetry={() => void alerts.refetch()} message={alerts.error.message} />;
  else if (shown.length === 0)
    body = <EmptyState compact title={filter === "unread" ? w.unreadEmpty : w.alertsEmpty} />;
  else
    body = (
      <ul className="-mx-1 flex flex-col gap-1">
        {shown.map((a) => (
          <li key={a.id}>
            <AlertItem alert={a} onOpen={(x) => x.read_at === null && markRead.mutate(x.id)} />
          </li>
        ))}
      </ul>
    );

  return (
    <section aria-labelledby="alerts-page-title" className={cn(CARD, "xl:sticky xl:top-24")}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="alerts-page-title" className="text-xl font-bold text-navy">
          {w.alertsTitle}
        </h2>
        {unread.length > 0 ? (
          <span className="rounded-full bg-deep px-2.5 py-0.5 text-xs font-bold text-white">
            {w.unreadCount(unread.length)}
          </span>
        ) : null}
      </div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Segmented<AlertFilter>
          label={w.filterLabel}
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: w.filters.all },
            { value: "unread", label: w.filters.unread },
          ]}
        />
        <Button
          type="button"
          variant="soft"
          size="sm"
          disabled={unread.length === 0 || markAll.isPending}
          onClick={() =>
            markAll.mutate(undefined, {
              onSuccess: () => toast.success(w.marked),
              onError: (e) => toast.error(e.message),
            })
          }
        >
          <CheckCheck className="size-4" aria-hidden />
          {t.alerts.markAll}
        </Button>
      </div>
      <div aria-live="polite">{body}</div>
    </section>
  );
}
