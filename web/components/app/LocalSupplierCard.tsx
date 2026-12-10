"use client";

import { BadgeCheck, Clock, MapPin, MessageCircle, Phone, Plus } from "lucide-react";
import { categoryName } from "@/components/app/CategoryChips";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { wilayaLabel } from "@/components/app/WilayaSelect";
import { cn } from "@/lib/cn";
import type { Category, LocalSupplier, Wilaya } from "@/lib/types";
import { whatsappLink } from "@/lib/whatsapp";

/** WhatsApp link for a local supplier (wa.me, +213), or nothing when there is no number. */
export function WhatsAppButton({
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

/** "tel:" link: digits and a leading + only. */
function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

/**
 * A directory card (prompt §5.8): name, Verified or Pending review, city · wilaya,
 * categories, phone and WhatsApp, and "Add a price".
 */
export function LocalSupplierCard({
  supplier,
  wilayas,
  categories,
  onAddPrice,
}: {
  supplier: LocalSupplier;
  wilayas: readonly Wilaya[];
  categories: readonly Category[];
  onAddPrice: (supplier: LocalSupplier) => void;
}) {
  const { t, language } = useLocale();
  const s = t.suppliers;
  const wilaya = wilayas.find((w) => w.id === supplier.wilaya_id);
  const place = [supplier.city, wilaya ? wilayaLabel(wilaya, language) : null]
    .filter(Boolean)
    .join(" · ");
  const cats = supplier.category_ids
    .map((id) => categories.find((c) => c.id === id))
    .filter((c): c is Category => c !== undefined);

  return (
    <article className="flex h-full flex-col rounded-[24px] bg-white p-5 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 dir="auto" className="min-w-0 text-start text-lg font-bold text-navy">
          {supplier.name}
        </h3>
        {supplier.verified ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-light px-2.5 py-1 text-xs font-bold text-deep">
            <BadgeCheck className="size-3.5" aria-hidden />
            {s.verified}
          </span>
        ) : (
          <span
            title={s.pendingHint}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-600/40 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-900"
          >
            <Clock className="size-3.5" aria-hidden />
            {s.pending}
          </span>
        )}
      </div>
      {place ? (
        <p className="mt-1 inline-flex items-center gap-1 text-sm text-navy/70">
          <MapPin className="size-3.5 shrink-0" aria-hidden />
          {place}
        </p>
      ) : null}
      {!supplier.verified ? <p className="mt-1 text-xs text-navy/65">{s.pendingHint}</p> : null}

      {cats.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {cats.map((c) => (
            <li
              key={c.id}
              className="rounded-full border border-navy/10 px-2.5 py-0.5 text-xs text-navy/80"
            >
              {categoryName(c, language)}
            </li>
          ))}
        </ul>
      ) : null}
      {supplier.notes ? (
        <p dir="auto" className="mt-3 line-clamp-3 text-start text-sm text-navy/75">
          {supplier.notes}
        </p>
      ) : null}

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
        {supplier.phone ? (
          <a
            href={telHref(supplier.phone)}
            aria-label={s.call(supplier.name)}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-navy/15 px-3.5 text-sm font-bold text-navy transition hover:border-primary/60"
          >
            <Phone className="size-4" aria-hidden />
            <span dir="ltr" className="tabular-nums">
              {supplier.phone}
            </span>
          </a>
        ) : null}
        <WhatsAppButton supplier={supplier} />
        <button
          type="button"
          onClick={() => onAddPrice(supplier)}
          aria-label={s.addPriceLabel(supplier.name)}
          className="ms-auto inline-flex h-10 items-center gap-1.5 rounded-full bg-light px-3.5 text-sm font-bold text-deep transition hover:bg-light/70"
        >
          <Plus className="size-4" aria-hidden />
          {s.addPrice}
        </button>
      </div>
    </article>
  );
}
