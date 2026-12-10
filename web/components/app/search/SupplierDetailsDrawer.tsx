"use client";

import { ExternalLink } from "lucide-react";
import type { ReactNode } from "react";
import { BudgetBanner } from "@/components/app/BudgetBanner";
import { ErrorState } from "@/components/app/ErrorState";
import { IllustrativeTag } from "@/components/app/IllustrativeTag";
import { Skeleton } from "@/components/app/PageSkeletons";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { Drawer } from "@/components/app/ui/Drawer";
import { useAppSettings } from "@/hooks/useReference";
import { useOfferDetails } from "@/hooks/useSearch";
import { isolate } from "@/lib/bidi";
import { WorkerError } from "@/lib/data/worker";
import type { Json } from "@/lib/database.types";
import { isDemoMode } from "@/lib/env";
import { formatCompact, formatRate, formatSupplierPrice } from "@/lib/money";
import type { PriceTier, SupplierOffer } from "@/lib/types";
import { SITE_LABELS } from "./sites";

// The details columns are free JSON from scrapers: read them defensively.
type Obj = { [key: string]: Json | undefined };
const asObj = (v: Json | null | undefined): Obj | null =>
  v && typeof v === "object" && !Array.isArray(v) ? v : null;
const asNum = (v: Json | undefined): number | null => (typeof v === "number" ? v : null);
const asStr = (v: Json | undefined): string | null => (typeof v === "string" ? v : null);

function tiersOf(v: Json | null): PriceTier[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((t) => {
    const o = asObj(t);
    const min = asNum(o?.min_qty);
    const price = asNum(o?.price_usd);
    return o && min !== null && price !== null
      ? [{ min_qty: min, max_qty: asNum(o.max_qty), price_usd: price }]
      : [];
  });
}

function variantsOf(v: Json | null): { name: string; options: string[] }[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((x) => {
    const o = asObj(x);
    const name = asStr(o?.name);
    const options = Array.isArray(o?.options) ? o.options.filter((s) => typeof s === "string") : [];
    return name ? [{ name, options: options as string[] }] : [];
  });
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-navy/70">{title}</h3>
      <div className="mt-2.5">{children}</div>
    </section>
  );
}

/** "Load full details": price tiers, variants, shipping, sample, services, supplier. */
export function SupplierDetailsDrawer({
  offer,
  onClose,
}: {
  offer: SupplierOffer | null;
  onClose: () => void;
}) {
  const { t, localeTag } = useLocale();
  const d = t.search.details;
  const details = useOfferDetails(offer?.product_url ?? null);
  const rate = useAppSettings().data?.usdToDzd ?? null;
  const price = (usd: number) => formatSupplierPrice(usd, rate);
  const qty = (n: number) => isolate(n.toLocaleString(localeTag));

  if (!offer)
    return (
      <Drawer open={false} onClose={onClose} title="">
        {null}
      </Drawer>
    );

  const data = details.data;
  const budget = details.error instanceof WorkerError && details.error.isBudgetReached;
  const tiers = tiersOf(data?.price_tiers ?? null);
  const variants = variantsOf(data?.variants ?? null);
  const shipping = asObj(data?.shipping);
  const sample = asObj(data?.sample);
  const supplier = asObj(data?.supplier);

  return (
    <Drawer
      open
      onClose={onClose}
      title={data?.title ?? offer.title ?? d.title}
      subtitle={<span className="font-bold">{SITE_LABELS[offer.site]}</span>}
      footer={
        <a
          href={offer.product_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-deep px-6 text-[15px] font-bold text-white transition hover:bg-navy"
        >
          {d.open}
          <ExternalLink className="size-4" aria-hidden />
        </a>
      }
    >
      {details.isPending ? (
        <div className="flex flex-col gap-4" aria-busy="true" aria-label={d.loading}>
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-4 w-1/4" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : budget ? (
        <BudgetBanner />
      ) : details.isError ? (
        <ErrorState onRetry={() => void details.refetch()} message={details.error.message} />
      ) : (
        <div className="flex flex-col gap-7">
          {isDemoMode ? <IllustrativeTag className="self-start" /> : null}

          {tiers.length ? (
            <Section title={d.tiers}>
              <table className="w-full overflow-hidden rounded-[16px] text-sm">
                <thead className="bg-light text-start text-xs text-navy/75">
                  <tr>
                    <th scope="col" className="px-3 py-2 text-start font-bold">
                      {d.qty}
                    </th>
                    <th scope="col" className="px-3 py-2 text-end font-bold">
                      {d.unitPrice}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy/[0.06]">
                  {tiers.map((tier) => (
                    <tr key={tier.min_qty}>
                      <td className="px-3 py-2.5 text-navy">
                        {tier.max_qty === null
                          ? d.qtyFrom(qty(tier.min_qty))
                          : d.qtyRange(qty(tier.min_qty), qty(tier.max_qty))}
                      </td>
                      <td className="px-3 py-2.5 text-end font-bold tabular-nums text-navy">
                        {price(tier.price_usd)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Section>
          ) : null}

          {variants.length ? (
            <Section title={d.variants}>
              <dl className="flex flex-col gap-2 text-sm">
                {variants.map((v) => (
                  <div key={v.name} className="flex flex-wrap items-center gap-2">
                    <dt className="font-bold text-navy">{v.name}</dt>
                    {v.options.map((o) => (
                      <dd key={o} className="rounded-full bg-light px-2.5 py-0.5 text-xs text-navy">
                        {o}
                      </dd>
                    ))}
                  </div>
                ))}
              </dl>
            </Section>
          ) : null}

          {shipping ? (
            <Section title={d.shipping}>
              <p className="text-sm text-navy">
                {d.shippingLine(
                  asStr(shipping.method) ?? "—",
                  asNum(shipping.days_min) ?? 0,
                  asNum(shipping.days_max) ?? 0,
                )}
                {asNum(shipping.cost_usd) !== null
                  ? ` · ${price(asNum(shipping.cost_usd) as number)}`
                  : ""}
              </p>
            </Section>
          ) : null}

          {sample ? (
            <Section title={d.sample}>
              <p className="text-sm text-navy">
                {sample.available === true && asNum(sample.price_usd) !== null
                  ? price(asNum(sample.price_usd) as number)
                  : d.sampleNo}
              </p>
            </Section>
          ) : null}

          {data?.services?.length ? (
            <Section title={d.services}>
              <ul className="flex flex-wrap gap-2">
                {data.services.map((s) => (
                  <li
                    key={s}
                    className="rounded-full bg-light px-3 py-1 text-xs font-bold text-navy"
                  >
                    {s}
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}

          {supplier ? (
            <Section title={d.supplier}>
              <div className="rounded-[16px] bg-light/60 p-4 text-sm">
                <p className="font-bold text-navy">{asStr(supplier.name) ?? offer.supplier_name}</p>
                <p className="mt-1 text-navy/75">
                  {[
                    asStr(supplier.location),
                    asNum(supplier.years) !== null
                      ? t.search.suppliers.years(asNum(supplier.years) as number)
                      : null,
                    asNum(supplier.response_rate) !== null
                      ? d.responseRate(formatRate(asNum(supplier.response_rate) as number))
                      : null,
                    data?.stock != null
                      ? d.stock(isolate(formatCompact(data.stock, localeTag)))
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            </Section>
          ) : null}
        </div>
      )}
    </Drawer>
  );
}
