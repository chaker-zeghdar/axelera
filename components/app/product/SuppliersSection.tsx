"use client";

import { BadgeCheck, MapPin, MessageCircle, Pin, Star, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { EmptyState } from "@/components/app/EmptyState";
import { ErrorState } from "@/components/app/ErrorState";
import { IllustrativeTag } from "@/components/app/IllustrativeTag";
import { CardGridSkeleton, ListSkeleton } from "@/components/app/PageSkeletons";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { SITE_LABELS } from "@/components/app/search/sites";
import { SuppliersPanel } from "@/components/app/search/SuppliersPanel";
import { TabPanel, Tabs } from "@/components/app/ui/Segmented";
import { wilayaLabel } from "@/components/app/WilayaSelect";
import { Button } from "@/components/ui/Button";
import {
  useKeptSupplierActions,
  useKeptSuppliers,
  useLocalPrices,
  useProductSearchRef,
} from "@/hooks/useProductPage";
import { useAppSettings, useWilayas } from "@/hooks/useReference";
import { isolate } from "@/lib/bidi";
import { cn } from "@/lib/cn";
import type { KeptSupplier } from "@/lib/data/sourcing";
import { formatDate } from "@/lib/dates";
import { isDemoMode } from "@/lib/env";
import { formatDA, formatSupplierPrice } from "@/lib/money";
import type { LocalSupplier, LocalSupplierPriceWithSupplier } from "@/lib/types";
import { whatsappLink } from "@/lib/whatsapp";
import { PhotoSearchLink } from "./StoresSection";
import { ProductSection } from "./Section";

type Tab = "local" | "china";

function WhatsAppButton({
  supplier,
  compact = false,
}: {
  supplier: LocalSupplier;
  compact?: boolean;
}) {
  const { t } = useLocale();
  const s = t.product.suppliers;
  const href = whatsappLink(supplier.whatsapp ?? supplier.phone);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={s.whatsappLabel(supplier.name)}
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-full bg-emerald-700 text-sm font-bold text-white transition hover:bg-emerald-800",
        compact ? "w-10" : "px-4",
      )}
    >
      <MessageCircle className="size-4" aria-hidden />
      {compact ? null : s.whatsapp}
    </a>
  );
}

/** Section 5: your kept suppliers (preferred pinned first), then Local and China tabs. */
export function SuppliersSection({ productId }: { productId: string }) {
  const { t } = useLocale();
  const s = t.product.suppliers;
  const [tab, setTab] = useState<Tab>("local");
  const kept = useKeptSuppliers(productId);
  const prices = useLocalPrices(productId);
  const ref = useProductSearchRef(productId);
  const actions = useKeptSupplierActions(productId);

  const keptList = kept.data ?? [];
  const keptLocalIds = new Set(
    keptList.flatMap((k) => (k.local_supplier_id ? [k.local_supplier_id] : [])),
  );
  const preferredLocalId = keptList.find((k) => k.is_preferred)?.local_supplier_id ?? null;
  // The preferred local supplier first, then cheapest first (the data layer's order).
  const localList = [...(prices.data ?? [])].sort(
    (a, b) =>
      Number(b.local_supplier_id === preferredLocalId) -
      Number(a.local_supplier_id === preferredLocalId),
  );

  const keepLocal = (price: LocalSupplierPriceWithSupplier) =>
    actions.keepLocal.mutate(
      { localSupplierId: price.local_supplier_id, preferred: keptList.length === 0 },
      { onSuccess: () => toast.success(s.keptToast), onError: (e) => toast.error(e.message) },
    );

  return (
    <ProductSection id="suppliers" title={s.title}>
      <div className="mb-6">
        <h3 className="mb-2.5 text-sm font-bold text-navy">{s.yours}</h3>
        {kept.isPending ? (
          <ListSkeleton rows={2} />
        ) : kept.isError ? (
          <ErrorState onRetry={() => void kept.refetch()} />
        ) : keptList.length === 0 ? (
          <p className="rounded-[18px] border border-dashed border-navy/15 p-4 text-sm text-navy/70">
            {s.yoursEmpty}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {keptList.map((k) => (
              <KeptRow
                key={k.id}
                kept={k}
                busy={
                  (actions.prefer.isPending && actions.prefer.variables === k.id) ||
                  (actions.remove.isPending && actions.remove.variables === k.id)
                }
                onPrefer={() =>
                  actions.prefer.mutate(k.id, {
                    onSuccess: () => toast.success(s.preferredToast),
                    onError: (e) => toast.error(e.message),
                  })
                }
                onRemove={() =>
                  actions.remove.mutate(k.id, {
                    onSuccess: () => toast.success(s.removed),
                    onError: (e) => toast.error(e.message),
                  })
                }
              />
            ))}
          </ul>
        )}
      </div>

      <Tabs
        label={s.tabsLabel}
        idPrefix="supplier-kind"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "local", label: s.local },
          { value: "china", label: s.china },
        ]}
      />
      <TabPanel
        idPrefix="supplier-kind"
        value="local"
        className={cn("pt-5", tab !== "local" && "hidden")}
      >
        <p className="mb-4 text-sm text-navy/70">{s.localIntro}</p>
        {prices.isPending ? (
          <CardGridSkeleton count={3} />
        ) : prices.isError ? (
          <ErrorState onRetry={() => void prices.refetch()} />
        ) : localList.length === 0 ? (
          <EmptyState compact title={s.localEmpty} />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
            {localList.map((price) => (
              <li key={price.id}>
                <LocalPriceCard
                  price={price}
                  preferred={price.local_supplier_id === preferredLocalId}
                  kept={keptLocalIds.has(price.local_supplier_id)}
                  keeping={
                    actions.keepLocal.isPending &&
                    actions.keepLocal.variables?.localSupplierId === price.local_supplier_id
                  }
                  onKeep={() => keepLocal(price)}
                />
              </li>
            ))}
          </ul>
        )}
      </TabPanel>
      <TabPanel
        idPrefix="supplier-kind"
        value="china"
        className={cn("pt-5", tab !== "china" && "hidden")}
      >
        {ref.isPending ? (
          <CardGridSkeleton count={3} />
        ) : ref.isError ? (
          <ErrorState onRetry={() => void ref.refetch()} />
        ) : (
          <>
            {ref.data.searchId === null ? (
              <p className="mb-4 text-sm text-navy/70">{s.noSearch}</p>
            ) : null}
            <SuppliersPanel
              searchId={ref.data.searchId}
              imageHash={ref.data.imageHash}
              productId={productId}
              noSearch={<PhotoSearchLink />}
            />
          </>
        )}
      </TabPanel>
    </ProductSection>
  );
}

/** One kept supplier: name, kind, price, and make-preferred / remove. */
function KeptRow({
  kept,
  busy,
  onPrefer,
  onRemove,
}: {
  kept: KeptSupplier;
  busy: boolean;
  onPrefer: () => void;
  onRemove: () => void;
}) {
  const { t } = useLocale();
  const s = t.product.suppliers;
  const rate = useAppSettings().data?.usdToDzd ?? null;
  const name =
    kept.local?.name ??
    kept.offer?.supplier_name ??
    kept.offer?.title ??
    (kept.offer ? SITE_LABELS[kept.offer.site] : s.chinaOffer);
  const kind = kept.local ? s.local : kept.offer ? SITE_LABELS[kept.offer.site] : s.chinaOffer;
  const price = kept.localPrice
    ? formatDA(kept.localPrice.price_da)
    : kept.offer?.price_usd != null
      ? formatSupplierPrice(kept.offer.price_usd, rate)
      : null;

  return (
    <li
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[18px] p-3 sm:flex-nowrap",
        kept.is_preferred ? "bg-light ring-2 ring-deep" : "bg-soft-white",
      )}
    >
      {/* At least 14rem for the name: on phones the actions wrap under it instead. */}
      <div className="min-w-[min(100%,14rem)] flex-1">
        <p className="flex flex-wrap items-center gap-2">
          {kept.is_preferred ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-deep px-2 py-0.5 text-[11px] font-bold text-white">
              <Pin className="size-3" aria-hidden />
              {t.search.suppliers.preferred}
            </span>
          ) : null}
          <span dir="auto" className="min-w-0 truncate text-start font-bold text-navy">
            {name}
          </span>
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-navy/70">
          <span className="font-bold">{kind}</span>
          {price ? (
            <span dir="ltr" className="tabular-nums">
              {price}
            </span>
          ) : null}
          {kept.note ? (
            <span dir="auto" className="truncate">
              · {kept.note}
            </span>
          ) : null}
        </p>
      </div>
      <div className="flex items-center gap-1.5">
        {kept.local ? <WhatsAppButton supplier={kept.local} compact /> : null}
        {!kept.is_preferred ? (
          <Button type="button" variant="soft" size="sm" onClick={onPrefer} disabled={busy}>
            <Star className="size-4" aria-hidden />
            {s.makePreferred}
          </Button>
        ) : null}
        <button
          type="button"
          onClick={onRemove}
          disabled={busy}
          aria-label={s.removeLabel(name)}
          className="grid size-10 place-items-center rounded-full text-navy/70 transition hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
        >
          <Trash2 className="size-4" aria-hidden />
        </button>
      </div>
    </li>
  );
}

/** A local wholesaler's price for this product: where, how much, MOQ, lead time, WhatsApp. */
function LocalPriceCard({
  price,
  preferred,
  kept,
  keeping,
  onKeep,
}: {
  price: LocalSupplierPriceWithSupplier;
  preferred: boolean;
  kept: boolean;
  keeping: boolean;
  onKeep: () => void;
}) {
  const { t, language, localeTag } = useLocale();
  const s = t.product.suppliers;
  const wilayas = useWilayas().data ?? [];
  const supplier = price.supplier;
  const wilaya = wilayas.find((w) => w.id === supplier.wilaya_id);
  const place = [supplier.city, wilaya ? wilayaLabel(wilaya, language) : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <article
      className={cn(
        "flex h-full flex-col rounded-[22px] bg-white p-4 shadow-soft ring-1 ring-navy/[0.06]",
        preferred && "ring-2 ring-deep",
      )}
    >
      {preferred ? (
        <p className="mb-3 inline-flex w-fit items-center gap-1 rounded-full bg-deep px-2.5 py-0.5 text-[11px] font-bold text-white">
          <Pin className="size-3" aria-hidden />
          {t.search.suppliers.preferred}
        </p>
      ) : null}
      <h4 dir="auto" className="flex items-center gap-1.5 text-start font-bold text-navy">
        <span className="min-w-0 truncate">{supplier.name}</span>
        {supplier.verified ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-light px-2 py-0.5 text-[10px] text-deep">
            <BadgeCheck className="size-3" aria-hidden />
            {s.verified}
          </span>
        ) : null}
      </h4>
      {place ? (
        <p className="mt-1 inline-flex items-center gap-1 text-xs text-navy/70">
          <MapPin className="size-3" aria-hidden />
          {place}
        </p>
      ) : null}

      <dl className="mt-3 grid grid-cols-3 gap-2 rounded-[14px] bg-light/60 p-3 text-center">
        <div>
          <dt className="text-[11px] text-navy/70">{s.price}</dt>
          <dd dir="ltr" className="text-sm font-bold tabular-nums text-navy">
            {formatDA(price.price_da)}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-navy/70">{s.moq}</dt>
          <dd className="text-sm font-bold tabular-nums text-navy">
            {price.moq != null ? s.moqValue(isolate(price.moq.toLocaleString(localeTag))) : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-navy/70">{s.lead}</dt>
          <dd className="text-sm font-bold tabular-nums text-navy">
            {price.lead_days != null ? s.leadValue(price.lead_days) : "—"}
          </dd>
        </div>
      </dl>

      <p className="mt-2 flex items-center justify-between gap-2 text-xs text-navy/65">
        {s.observed(formatDate(price.observed_at, localeTag))}
        {isDemoMode ? <IllustrativeTag /> : null}
      </p>

      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        <WhatsAppButton supplier={supplier} />
        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={onKeep}
          disabled={kept || keeping}
          className="flex-1"
        >
          {kept ? s.kept : s.keep}
        </Button>
      </div>
    </article>
  );
}
