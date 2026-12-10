"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { EmptyState } from "@/components/app/EmptyState";
import { ErrorState } from "@/components/app/ErrorState";
import { IllustrativeTag } from "@/components/app/IllustrativeTag";
import { OutcomeForm } from "@/components/app/OutcomeForm";
import { ListSkeleton } from "@/components/app/PageSkeletons";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { Modal } from "@/components/app/ui/Drawer";
import { wilayaLabel } from "@/components/app/WilayaSelect";
import { Button } from "@/components/ui/Button";
import { useProductOutcomes } from "@/hooks/useProductPage";
import { useWilayas } from "@/hooks/useReference";
import { isolate } from "@/lib/bidi";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/dates";
import { formatDA, formatRate } from "@/lib/money";
import { ProductSection } from "./Section";

/** Delivered-rate chip: the number is always written, colour only reinforces it. */
export function DeliveredRateChip({ rate }: { rate: number }) {
  return (
    <span
      className={cn(
        "inline-flex min-w-[3.25rem] justify-center rounded-full px-2 py-0.5 text-xs font-bold tabular-nums",
        rate >= 0.8
          ? "bg-deep text-white"
          : rate >= 0.6
            ? "border-[1.5px] border-deep text-deep"
            : "bg-slate-100 text-slate-700",
      )}
    >
      {isolate(formatRate(rate))}
    </span>
  );
}

/** Section 8: your logged results for this product, and "Log results". */
export function ResultsSection({
  productId,
  productName,
  wilayaId,
}: {
  productId: string;
  productName: string;
  wilayaId: number | null;
}) {
  const { t, language, localeTag } = useLocale();
  const r = t.product.results;
  const [open, setOpen] = useState(false);
  const logs = useProductOutcomes(productId);
  const wilayas = useWilayas().data ?? [];
  const list = logs.data ?? [];

  const totalOrders = list.reduce((s, l) => s + l.orders_total, 0);
  const totalDelivered = list.reduce((s, l) => s + l.delivered, 0);
  const wilayaName = (id: number) => {
    const w = wilayas.find((x) => x.id === id);
    return w ? wilayaLabel(w, language) : String(id);
  };

  const logButton = (
    <Button type="button" variant="primary" size="sm" onClick={() => setOpen(true)}>
      <Plus className="size-4" aria-hidden />
      {r.log}
    </Button>
  );

  return (
    <ProductSection
      id="results"
      title={r.title}
      intro={r.intro}
      actions={list.length > 0 ? logButton : null}
    >
      {logs.isPending ? (
        <ListSkeleton rows={3} />
      ) : logs.isError ? (
        <ErrorState onRetry={() => void logs.refetch()} />
      ) : list.length === 0 ? (
        <EmptyState compact title={r.empty} body={r.emptyHint} action={logButton} />
      ) : (
        <>
          <p className="mb-3 text-sm font-bold text-navy">
            {r.totals(
              isolate(totalOrders.toLocaleString(localeTag)),
              isolate(formatRate(totalOrders > 0 ? totalDelivered / totalOrders : 0)),
            )}
          </p>

          {/* Phones: one card per log. */}
          <ul className="flex flex-col gap-2 md:hidden">
            {list.map((log) => (
              <li key={log.id} className="rounded-[18px] bg-soft-white p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-navy">{wilayaName(log.wilaya_id)}</p>
                    <p className="text-xs text-navy/65">
                      {formatDate(log.period_start, localeTag)} –{" "}
                      {formatDate(log.period_end, localeTag)}
                    </p>
                  </div>
                  <DeliveredRateChip rate={log.delivered / log.orders_total} />
                </div>
                <dl className="mt-2.5 grid grid-cols-3 gap-2 text-center text-xs">
                  <div>
                    <dt className="text-navy/65">{r.orders}</dt>
                    <dd className="font-bold tabular-nums text-navy">{log.orders_total}</dd>
                  </div>
                  <div>
                    <dt className="text-navy/65">{r.delivered}</dt>
                    <dd className="font-bold tabular-nums text-navy">{log.delivered}</dd>
                  </div>
                  <div>
                    <dt className="text-navy/65">{r.returned}</dt>
                    <dd className="font-bold tabular-nums text-navy">{log.returned}</dd>
                  </div>
                </dl>
                {log.is_demo ? <IllustrativeTag className="mt-2" /> : null}
              </li>
            ))}
          </ul>

          {/* Tablets and up: a table. */}
          <div className="hidden md:block">
            <table className="w-full border-separate border-spacing-0 text-sm">
              <caption className="sr-only">{r.caption}</caption>
              <thead>
                <tr className="text-navy/70">
                  <th scope="col" className="border-b border-navy/10 pb-2 text-start font-bold">
                    {r.period}
                  </th>
                  <th scope="col" className="border-b border-navy/10 pb-2 text-start font-bold">
                    {r.wilaya}
                  </th>
                  <th scope="col" className="border-b border-navy/10 pb-2 text-end font-bold">
                    {r.orders}
                  </th>
                  <th scope="col" className="border-b border-navy/10 pb-2 text-end font-bold">
                    {r.delivered}
                  </th>
                  <th scope="col" className="border-b border-navy/10 pb-2 text-end font-bold">
                    {r.returned}
                  </th>
                  <th scope="col" className="border-b border-navy/10 pb-2 text-end font-bold">
                    {r.rate}
                  </th>
                  <th scope="col" className="border-b border-navy/10 pb-2 text-end font-bold">
                    {r.sellPrice}
                  </th>
                </tr>
              </thead>
              <tbody className="text-navy">
                {list.map((log) => (
                  <tr key={log.id}>
                    <td className="border-b border-navy/[0.06] py-2.5">
                      {formatDate(log.period_start, localeTag)} –{" "}
                      {formatDate(log.period_end, localeTag)}
                      {log.is_demo ? <IllustrativeTag className="ms-2" /> : null}
                    </td>
                    <td className="border-b border-navy/[0.06] py-2.5 font-bold">
                      {wilayaName(log.wilaya_id)}
                    </td>
                    <td className="border-b border-navy/[0.06] py-2.5 text-end tabular-nums">
                      {log.orders_total}
                    </td>
                    <td className="border-b border-navy/[0.06] py-2.5 text-end tabular-nums">
                      {log.delivered}
                    </td>
                    <td className="border-b border-navy/[0.06] py-2.5 text-end tabular-nums">
                      {log.returned}
                    </td>
                    <td className="border-b border-navy/[0.06] py-2.5 text-end">
                      <DeliveredRateChip rate={log.delivered / log.orders_total} />
                    </td>
                    <td className="border-b border-navy/[0.06] py-2.5 text-end tabular-nums">
                      <span dir="ltr">
                        {log.sell_price_da != null ? formatDA(log.sell_price_da) : "—"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t.outcome.title}
        description={t.outcome.description}
        size="lg"
      >
        <OutcomeForm
          productId={productId}
          productName={productName}
          defaultWilayaId={wilayaId}
          onSaved={() => setOpen(false)}
          onCancel={() => setOpen(false)}
        />
      </Modal>
    </ProductSection>
  );
}
