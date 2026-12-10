"use client";

import { Calculator, Camera, ClipboardList, Eye, Search, Truck, Wallet } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { AlertItem } from "@/components/app/AlertItem";
import { DeliveredRateChart } from "@/components/app/charts/Charts";
import { EmptyState } from "@/components/app/EmptyState";
import { ErrorState } from "@/components/app/ErrorState";
import { IllustrativeTag } from "@/components/app/IllustrativeTag";
import { KpiTile } from "@/components/app/KpiTile";
import { CardGridSkeleton, ListSkeleton, Skeleton } from "@/components/app/PageSkeletons";
import { ProductCard, productName } from "@/components/app/ProductCard";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { useWilaya } from "@/components/app/providers/WilayaProvider";
import { wilayaLabel } from "@/components/app/WilayaSelect";
import { buttonClasses } from "@/components/ui/Button";
import { useAlerts, useMarkAlertRead } from "@/hooks/useAlerts";
import { useOutcomeLogs } from "@/hooks/useOutcomes";
import { useSearchCountSince, useWatchlistCount } from "@/hooks/useOverview";
import { useProducts } from "@/hooks/useProducts";
import { useWilayas } from "@/hooks/useReference";
import { useMonthlySpend } from "@/hooks/useSpend";
import { useViewer } from "@/hooks/useViewer";
import { isolate } from "@/lib/bidi";
import { isDemoMode } from "@/lib/env";
import { formatRate, formatUSD } from "@/lib/money";
import { appBlurIn, appStagger } from "@/lib/motion";
import { outcomeTotals, weeklyDeliveredRate } from "@/lib/outcomeStats";

const CARD = "rounded-[28px] bg-white p-4 shadow-soft sm:p-6";

/** Overview (prompt §5.2): greeting, today's opportunity, KPIs, top products, alerts, actions, chart. */
export function OverviewPage() {
  const { t, language, localeTag } = useLocale();
  const o = t.overview;
  const { wilayaId, ready } = useWilaya();
  const viewer = useViewer();
  const wilayas = useWilayas();
  const products = useProducts(
    { wilayaId, categoryIds: viewer.data?.profile.category_ids, sort: "score", limit: 6 },
    ready && viewer.data !== undefined,
  );
  const logs = useOutcomeLogs();
  const watched = useWatchlistCount();
  // Start of this month in local time, fixed for the visit (stable query key).
  const [monthStart] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  });
  const searches = useSearchCountSince(monthStart);
  const spend = useMonthlySpend();
  const alerts = useAlerts(5);
  const markRead = useMarkAlertRead();

  const hour = new Date().getHours();
  const greeting = hour < 17 ? o.greeting.morning : o.greeting.evening;
  const firstName = viewer.data?.profile.full_name?.split(" ")[0];
  const wilaya = wilayas.data?.find((w) => w.id === wilayaId);
  const placeName = wilaya ? wilayaLabel(wilaya, language) : t.common.allAlgeria;

  const top = products.data?.[0];
  let opportunity: string | null = null;
  if (products.isSuccess) {
    if (!top) opportunity = o.opportunityNone;
    else if (top.score && top.score.sample_orders > 0 && top.score.delivered_rate !== null)
      opportunity = o.opportunity(
        productName(top, language),
        placeName,
        isolate(formatRate(top.score.delivered_rate)),
      );
    else opportunity = o.opportunityTop(productName(top, language), placeName);
  }

  const totals = outcomeTotals(logs.data ?? []);
  const weeks = weeklyDeliveredRate(logs.data ?? []);
  const num = (n: number) => n.toLocaleString(localeTag);

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={appStagger}
      className="flex flex-col gap-6"
    >
      <motion.div variants={appBlurIn}>
        <h2 className="text-2xl font-bold text-navy sm:text-3xl">
          {firstName ? o.greetingName(greeting, firstName) : greeting}
        </h2>
        {opportunity ? (
          <p className="mt-1.5 max-w-2xl text-base text-navy/75">{opportunity}</p>
        ) : (
          <Skeleton className="mt-2.5 h-4 w-80 max-w-full" />
        )}
      </motion.div>

      <motion.section variants={appBlurIn} aria-label={o.kpis.label}>
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <li>
            <KpiTile
              icon={Eye}
              label={o.kpis.tracked}
              loading={watched.isPending}
              value={watched.isError ? "—" : num(watched.data ?? 0)}
              hint={o.kpis.trackedHint}
            />
          </li>
          <li>
            <KpiTile
              icon={Truck}
              label={o.kpis.delivered}
              loading={logs.isPending}
              value={totals.rate === null ? "—" : isolate(formatRate(totals.rate))}
              hint={
                totals.rate === null
                  ? o.kpis.deliveredEmpty
                  : o.kpis.deliveredHint(isolate(num(totals.orders)))
              }
            />
          </li>
          <li>
            <KpiTile
              icon={Search}
              label={o.kpis.searches}
              loading={searches.isPending}
              value={searches.isError ? "—" : num(searches.data ?? 0)}
              hint={o.kpis.searchesHint}
            />
          </li>
          <li>
            <KpiTile
              icon={Wallet}
              label={o.kpis.spend}
              loading={spend.isPending}
              value={spend.data ? <bdi>{formatUSD(spend.data.spentUsd)}</bdi> : "—"}
              hint={spend.data ? o.kpis.spendHint(isolate(formatUSD(spend.data.budgetUsd))) : null}
            />
          </li>
        </ul>
      </motion.section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <motion.section variants={appBlurIn} aria-labelledby="top-title" className={CARD}>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="top-title" className="text-xl font-bold text-navy">
                  {o.top.title}
                </h2>
                <p className="mt-0.5 text-sm text-navy/70">{o.top.intro(placeName)}</p>
              </div>
              <Link href="/app/products" className={buttonClasses("soft", "sm")}>
                {o.top.seeAll}
              </Link>
            </div>
            {products.isPending ? (
              <CardGridSkeleton count={3} />
            ) : products.isError ? (
              <ErrorState
                onRetry={() => void products.refetch()}
                message={products.error.message}
              />
            ) : products.data.length === 0 ? (
              <EmptyState
                compact
                title={o.top.empty}
                action={
                  <Link href="/app/products" className={buttonClasses("primary", "sm")}>
                    {o.top.seeAll}
                  </Link>
                }
              />
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                {products.data.map((p, i) => (
                  <li key={p.id}>
                    <ProductCard product={p} wilayaId={wilayaId} delay={i * 0.06} />
                  </li>
                ))}
              </ul>
            )}
          </motion.section>

          <motion.section variants={appBlurIn} aria-labelledby="chart-title" className={CARD}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 id="chart-title" className="text-xl font-bold text-navy">
                {o.chart.title}
              </h2>
              {isDemoMode && weeks.length > 0 ? <IllustrativeTag /> : null}
            </div>
            {logs.isPending ? (
              <Skeleton className="h-[220px] rounded-[18px]" />
            ) : logs.isError ? (
              <ErrorState onRetry={() => void logs.refetch()} />
            ) : weeks.length === 0 ? (
              <EmptyState
                compact
                title={o.chart.empty}
                action={
                  <Link href="/app/results?log=1" className={buttonClasses("primary", "sm")}>
                    {o.quick.log}
                  </Link>
                }
              />
            ) : (
              <DeliveredRateChart points={weeks} title={o.chart.title} />
            )}
          </motion.section>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <motion.section variants={appBlurIn} aria-labelledby="quick-title" className={CARD}>
            <h2 id="quick-title" className="mb-3 text-xl font-bold text-navy">
              {o.quick.title}
            </h2>
            <ul className="flex flex-col gap-2">
              {[
                { href: "/app/search", label: o.quick.search, icon: Camera },
                { href: "/app/results?log=1", label: o.quick.log, icon: ClipboardList },
                {
                  href: top ? `/app/products/${top.id}#profit` : "/app/products",
                  label: o.quick.profit,
                  icon: Calculator,
                },
              ].map(({ href, label, icon: Icon }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="flex items-center gap-3 rounded-[18px] bg-soft-white p-3 font-bold text-navy transition hover:bg-light"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-deep shadow-soft">
                      <Icon className="size-4" aria-hidden />
                    </span>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </motion.section>

          <motion.section variants={appBlurIn} aria-labelledby="alerts-title" className={CARD}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 id="alerts-title" className="text-xl font-bold text-navy">
                {o.alerts.title}
              </h2>
              <Link
                href="/app/watchlist"
                className="rounded-full px-2 py-1 text-sm font-bold text-deep hover:bg-light"
              >
                {o.alerts.seeAll}
              </Link>
            </div>
            {alerts.isPending ? (
              <ListSkeleton rows={3} />
            ) : alerts.isError ? (
              <ErrorState onRetry={() => void alerts.refetch()} />
            ) : alerts.data.length === 0 ? (
              <EmptyState compact title={o.alerts.empty} />
            ) : (
              <ul className="-mx-2 flex flex-col gap-1">
                {alerts.data.map((alert) => (
                  <li key={alert.id}>
                    <AlertItem
                      alert={alert}
                      compact
                      onOpen={(a) => {
                        if (a.read_at === null) markRead.mutate(a.id);
                      }}
                    />
                  </li>
                ))}
              </ul>
            )}
          </motion.section>
        </div>
      </div>
    </motion.div>
  );
}
