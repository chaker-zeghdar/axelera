"use client";

import { BadgeCheck, MapPin, Pin, Search as SearchIcon, Star, Truck } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { BudgetBanner } from "@/components/app/BudgetBanner";
import { EmptyState } from "@/components/app/EmptyState";
import { ErrorState } from "@/components/app/ErrorState";
import { IllustrativeTag } from "@/components/app/IllustrativeTag";
import { ImportForm } from "@/components/app/imports/ImportForm";
import { CardGridSkeleton } from "@/components/app/PageSkeletons";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { StorageImage } from "@/components/app/StorageImage";
import { Modal } from "@/components/app/ui/Drawer";
import { TabPanel, Tabs } from "@/components/app/ui/Segmented";
import { Button } from "@/components/ui/Button";
import { useAppSettings } from "@/hooks/useReference";
import { useImportPartners } from "@/hooks/useImports";
import {
  useFindSuppliers,
  useKeepSupplier,
  useProductSuppliers,
  useSupplierOffers,
} from "@/hooks/useSearch";
import { isolate } from "@/lib/bidi";
import { cn } from "@/lib/cn";
import { WorkerError } from "@/lib/data/worker";
import { isDemoMode } from "@/lib/env";
import { formatCompact, formatPercentScore, formatSupplierPrice, formatUSD } from "@/lib/money";
import { SUPPLIER_SITES, type SupplierOffer, type SupplierSite } from "@/lib/types";
import { SITE_LABELS } from "./sites";
import { SupplierDetailsDrawer } from "./SupplierDetailsDrawer";

/** A Chinese supplier offer: price range, MOQ, sold, rating, supplier, similarity. */
export function SupplierOfferCard({
  offer,
  kept,
  onDetails,
  onKeep,
  onImport,
  keeping,
  preferred = false,
}: {
  offer: SupplierOffer;
  /** "Import with our partner" (shown when an import partner is set up). */
  onImport?: () => void;
  kept: boolean;
  /** Your preferred supplier for the product: pinned first and marked. */
  preferred?: boolean;
  onDetails: () => void;
  onKeep: () => void;
  keeping: boolean;
}) {
  const { t, localeTag } = useLocale();
  const s = t.search.suppliers;
  const rate = useAppSettings().data?.usdToDzd ?? null;
  const num = (n: number) => isolate(formatCompact(n, localeTag));

  const priceText =
    offer.price_usd == null
      ? "—"
      : offer.price_max_usd != null && offer.price_max_usd > offer.price_usd
        ? `${formatUSD(offer.price_usd)} – ${formatUSD(offer.price_max_usd)}`
        : formatSupplierPrice(offer.price_usd, rate);

  return (
    <article
      className={cn(
        "flex h-full flex-col rounded-[22px] bg-white p-4 shadow-soft transition duration-300 ease-brand hover:-translate-y-0.5",
        preferred && "ring-2 ring-deep",
      )}
    >
      {preferred ? (
        <p className="mb-3 inline-flex w-fit items-center gap-1 rounded-full bg-deep px-2.5 py-0.5 text-[11px] font-bold text-white">
          <Pin className="size-3" aria-hidden />
          {s.preferred}
        </p>
      ) : null}
      <div className="flex gap-3">
        <StorageImage
          src={offer.images?.[0] ?? null}
          alt=""
          className="size-20 shrink-0 rounded-[14px]"
        />
        <div className="min-w-0 flex-1">
          <h3 dir="auto" className="line-clamp-2 text-start text-sm font-bold text-navy">
            {offer.title ?? SITE_LABELS[offer.site]}
          </h3>
          <p dir="ltr" className="mt-1 text-start text-base font-bold tabular-nums text-navy">
            {priceText}
          </p>
          {offer.original_price_usd != null && offer.discount_pct != null ? (
            <p className="text-xs text-navy/65">
              <s dir="ltr">{formatUSD(offer.original_price_usd)}</s>{" "}
              <span className="font-bold text-emerald-800">{s.discount(offer.discount_pct)}</span>
            </p>
          ) : null}
        </div>
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-navy/75">
        {offer.moq != null ? <li>{s.moq(isolate(offer.moq.toLocaleString(localeTag)))}</li> : null}
        {offer.sold != null ? <li>{s.sold(num(offer.sold))}</li> : null}
        {offer.rating != null ? (
          <li className="inline-flex items-center gap-1">
            <Star className="size-3.5 fill-current text-amber-500" aria-hidden />
            {s.rating(isolate(offer.rating.toFixed(1)), num(offer.reviews ?? 0))}
          </li>
        ) : null}
      </ul>

      <div className="mt-3 rounded-[14px] bg-light/60 p-3 text-xs">
        <p className="flex items-center gap-1.5 font-bold text-navy">
          <span className="truncate">{offer.supplier_name ?? SITE_LABELS[offer.site]}</span>
          {offer.badge ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] text-deep">
              <BadgeCheck className="size-3" aria-hidden />
              {offer.badge}
            </span>
          ) : null}
        </p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-navy/70">
          {offer.supplier_location ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3" aria-hidden />
              {offer.supplier_location}
            </span>
          ) : null}
          {offer.supplier_years != null ? <span>{s.years(offer.supplier_years)}</span> : null}
        </p>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        {offer.similarity != null ? (
          <span className="text-xs font-bold text-deep">
            {s.similarity(formatPercentScore(offer.similarity, localeTag))}
          </span>
        ) : (
          <span />
        )}
        {isDemoMode ? <IllustrativeTag /> : null}
      </div>

      <div className="mt-4 flex flex-wrap gap-2 pt-1">
        <Button type="button" variant="soft" size="sm" onClick={onDetails} className="flex-1">
          {s.details}
        </Button>
        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={onKeep}
          disabled={kept || keeping}
          className="flex-1"
        >
          {kept ? s.alreadyKept : s.keep}
        </Button>
        {onImport ? (
          <Button type="button" variant="navy" size="sm" onClick={onImport} className="w-full">
            <Truck className="size-4" aria-hidden />
            {t.imports.button}
          </Button>
        ) : null}
      </div>
    </article>
  );
}

/** "Find suppliers": offers from 1688 / Alibaba / AliExpress, cached per photo and site. */
export function SuppliersPanel({
  searchId,
  imageHash,
  productId,
  onNeedProduct,
  noSearch,
}: {
  searchId: number | null;
  imageHash: string | null;
  productId: string | null;
  /** Called when "Keep" needs a product first (opens "Save as product"). */
  onNeedProduct?: () => void;
  /** Shown when there is no search to ask the worker with (product page). */
  noSearch?: ReactNode;
}) {
  const { t } = useLocale();
  const s = t.search.suppliers;
  const [site, setSite] = useState<SupplierSite>("1688");
  const [details, setDetails] = useState<SupplierOffer | null>(null);
  const [importing, setImporting] = useState<SupplierOffer | null>(null);
  const importPartners = useImportPartners();
  const canImport = (importPartners.data ?? []).length > 0;
  const offers = useSupplierOffers(imageHash);
  const find = useFindSuppliers(searchId, imageHash);
  const keep = useKeepSupplier();
  const kept = useProductSuppliers(productId);
  const keptIds = new Set((kept.data ?? []).map((k) => k.supplier_offer_id));
  // The preferred kept offer first, then the rest in the site's order.
  const preferredId = (kept.data ?? []).find((k) => k.is_preferred)?.supplier_offer_id ?? null;
  const budget = find.error instanceof WorkerError && find.error.isBudgetReached;

  const run = () =>
    find.mutate([...SUPPLIER_SITES], {
      onError: (e) => {
        if (!(e instanceof WorkerError && e.isBudgetReached)) toast.error(e.message);
      },
    });

  const onKeep = (offer: SupplierOffer) => {
    if (!productId) {
      toast.info(s.needsProduct);
      onNeedProduct?.();
      return;
    }
    keep.mutate(
      { productId, supplierOfferId: offer.id },
      {
        onSuccess: () => toast.success(s.kept),
        onError: (e) => toast.error(e.message),
      },
    );
  };

  const all = offers.data ?? [];
  const forSite = all
    .filter((o) => o.site === site)
    .sort((a, b) => Number(b.id === preferredId) - Number(a.id === preferredId));
  const canFind = searchId !== null;
  const findButton = (label: string) =>
    canFind ? (
      <Button type="button" variant="primary" size="sm" onClick={run} disabled={find.isPending}>
        <SearchIcon className="size-4" aria-hidden />
        {find.isPending ? s.finding : label}
      </Button>
    ) : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="max-w-xl text-sm text-navy/70">{s.intro}</p>
        {all.length > 0 ? findButton(s.refresh) : null}
      </div>
      {budget ? <BudgetBanner /> : null}

      {(offers.isPending && imageHash) || find.isPending ? (
        <CardGridSkeleton count={3} />
      ) : offers.isError ? (
        <ErrorState onRetry={() => void offers.refetch()} />
      ) : all.length === 0 ? (
        canFind ? (
          <EmptyState title={s.none} action={findButton(s.find)} />
        ) : (
          <EmptyState title={s.emptyAll} action={noSearch} />
        )
      ) : (
        <div>
          <Tabs
            label={s.sites}
            idPrefix="sites"
            value={site}
            onChange={setSite}
            tabs={SUPPLIER_SITES.map((value) => ({
              value,
              label: (
                <>
                  {SITE_LABELS[value]}
                  <span className="rounded-full bg-light px-1.5 text-[11px] tabular-nums text-navy/80">
                    {all.filter((o) => o.site === value).length}
                  </span>
                </>
              ),
            }))}
          />
          <TabPanel idPrefix="sites" value={site} className="pt-5">
            {forSite.length === 0 ? (
              <EmptyState compact title={s.empty} />
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                {forSite.map((offer) => (
                  <li key={offer.id}>
                    <SupplierOfferCard
                      offer={offer}
                      kept={keptIds.has(offer.id)}
                      preferred={offer.id === preferredId}
                      keeping={keep.isPending && keep.variables?.supplierOfferId === offer.id}
                      onDetails={() => setDetails(offer)}
                      onKeep={() => onKeep(offer)}
                      onImport={canImport ? () => setImporting(offer) : undefined}
                    />
                  </li>
                ))}
              </ul>
            )}
          </TabPanel>
        </div>
      )}

      <SupplierDetailsDrawer offer={details} onClose={() => setDetails(null)} />
      <Modal
        open={importing !== null}
        onClose={() => setImporting(null)}
        title={t.imports.title}
        size="lg"
      >
        {importing ? (
          <ImportForm
            key={importing.id}
            offer={importing}
            productId={productId}
            onDone={() => setImporting(null)}
          />
        ) : null}
      </Modal>
    </div>
  );
}
