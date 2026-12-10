"use client";

import { ArrowDownRight, ArrowUpRight, Bell, Flame, Users } from "lucide-react";
import Link from "next/link";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { cn } from "@/lib/cn";
import { formatRelative } from "@/lib/dates";
import type { Alert, AlertKind } from "@/lib/types";

const ICONS: Record<AlertKind, typeof Bell> = {
  saturation: Users,
  score_up: ArrowUpRight,
  score_down: ArrowDownRight,
  trending: Flame,
  system: Bell,
};

/** One alert: kind icon + label, title, body, time, unread dot. Links to the product. */
export function AlertItem({
  alert,
  onOpen,
  compact = false,
}: {
  alert: Alert;
  /** Called when the alert is opened (marks it read). */
  onOpen?: (alert: Alert) => void;
  compact?: boolean;
}) {
  const { t, localeTag } = useLocale();
  const Icon = ICONS[alert.kind];
  const unread = alert.read_at === null;
  const href = alert.product_id ? `/app/products/${alert.product_id}` : "/app/watchlist";

  return (
    <Link
      href={href}
      onClick={() => onOpen?.(alert)}
      className={cn(
        "group flex gap-3 rounded-[18px] p-3 transition hover:bg-light/70 focus-visible:bg-light/70",
        unread && "bg-light/40",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-xl",
          alert.kind === "score_down" || alert.kind === "saturation"
            ? "bg-amber-50 text-amber-700"
            : "bg-light text-deep",
        )}
      >
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-navy/60">
          {t.alerts.kinds[alert.kind]}
          <span aria-hidden>·</span>
          <time dateTime={alert.created_at} className="font-medium normal-case tracking-normal">
            {formatRelative(alert.created_at, localeTag)}
          </time>
        </span>
        <span
          className={cn("mt-0.5 block text-sm text-navy", unread ? "font-bold" : "font-medium")}
        >
          {alert.title}
        </span>
        {!compact && alert.body ? (
          <span className="mt-0.5 block text-[13px] leading-snug text-navy/70">{alert.body}</span>
        ) : null}
      </span>
      {unread ? (
        <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary">
          <span className="sr-only">{t.alerts.unread}</span>
        </span>
      ) : null}
    </Link>
  );
}
