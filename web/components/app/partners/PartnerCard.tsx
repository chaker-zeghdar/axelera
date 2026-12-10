"use client";

import { MapPin, Plane, Star } from "lucide-react";
import type { ReactNode } from "react";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { cn } from "@/lib/cn";
import type { ImportPartnerRow } from "@/lib/types";
import { shortDate } from "./format";

/** Where the partner is and when they fly: "In China · flies to Algeria on 18 Dec". */
export function TripLine({ partner }: { partner: ImportPartnerRow }) {
  const { t, localeTag } = useLocale();
  const p = t.partners;
  const date = shortDate(partner.next_trip_date, localeTag);
  return (
    <p className="flex items-start gap-1.5 text-xs font-bold text-deep">
      <Plane
        className={cn(
          "mt-px size-3.5 shrink-0",
          partner.trip_status === "in_china" && "-scale-x-100",
        )}
        aria-hidden
      />
      {partner.trip_status === "in_china" ? p.inChina(date) : p.headingToChina(date)}
      {partner.trip_status === "heading_to_china" && partner.return_date
        ? ` · ${p.back(shortDate(partner.return_date, localeTag))}`
        : ""}
    </p>
  );
}

/** An import partner: price per kg, trip, delivery time, rating, services. */
export function PartnerCard({
  partner,
  action,
  selected = false,
  compact = false,
}: {
  partner: ImportPartnerRow;
  action?: ReactNode;
  selected?: boolean;
  compact?: boolean;
}) {
  const { t, localeTag } = useLocale();
  const p = t.partners;
  return (
    <div
      className={cn(
        "flex h-full flex-col rounded-[22px] bg-white p-4 shadow-soft transition",
        selected && "ring-2 ring-deep",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="flex flex-wrap items-center gap-2 text-base font-bold text-navy">
            {partner.name}
            {compact && partner.is_demo ? (
              <span
                className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-900"
                title={p.exampleHint}
              >
                {p.example}
              </span>
            ) : null}
          </h3>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-navy/70">
            {partner.city ? (
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <MapPin className="size-3" aria-hidden />
                {partner.city}
              </span>
            ) : null}
            {partner.rating != null ? (
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <Star className="size-3 fill-current text-amber-500" aria-hidden />
                {partner.rating.toFixed(1)} ·{" "}
                {p.orders(partner.orders_done.toLocaleString(localeTag))}
              </span>
            ) : null}
          </p>
        </div>
        <p
          dir="ltr"
          className="shrink-0 rounded-full bg-light px-3 py-1 text-sm font-bold tabular-nums text-navy"
        >
          {p.perKg(partner.price_per_kg_da.toLocaleString(localeTag))}
        </p>
      </div>
      <div className={compact ? "mt-2" : "mt-3"}>
        <TripLine partner={partner} />
      </div>
      <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-navy/75">
        {partner.transit_days_min != null && partner.transit_days_max != null ? (
          <li className="whitespace-nowrap">
            {p.transit(partner.transit_days_min, partner.transit_days_max)}
          </li>
        ) : null}
        <li className="whitespace-nowrap">
          {p.minWeight(partner.min_weight_kg.toLocaleString(localeTag))}
        </li>
      </ul>
      {!compact ? (
        <>
          {partner.description ? (
            <p className="mt-3 text-sm text-navy/80">{partner.description}</p>
          ) : null}
          {partner.services.length ? (
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {partner.services.map((s) => (
                <li
                  key={s}
                  className="rounded-full bg-light/70 px-2.5 py-0.5 text-[11px] font-bold text-navy/80"
                >
                  {s}
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : null}
      {!compact && partner.is_demo ? (
        <p
          className="mt-3 w-fit rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-900"
          title={p.exampleHint}
        >
          {p.example}
        </p>
      ) : null}
      {action ? <div className="mt-auto pt-4">{action}</div> : null}
    </div>
  );
}
