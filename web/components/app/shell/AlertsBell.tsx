"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { AlertItem } from "@/components/app/AlertItem";
import { EmptyState } from "@/components/app/EmptyState";
import { ErrorState } from "@/components/app/ErrorState";
import { ListSkeleton } from "@/components/app/PageSkeletons";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { useDismiss } from "@/components/app/ui/useDismiss";
import {
  useAlerts,
  useAlertsRealtime,
  useMarkAlertRead,
  useMarkAllAlertsRead,
  useUnreadAlertCount,
} from "@/hooks/useAlerts";
import { useViewer } from "@/hooks/useViewer";
import { cn } from "@/lib/cn";

/** Bell with the unread count (live via Realtime) and a popover of the latest 5 alerts. */
export function AlertsBell() {
  const { t } = useLocale();
  const { data: viewer } = useViewer();
  useAlertsRealtime(viewer?.id);

  const [open, setOpen] = useState(false);
  const unread = useUnreadAlertCount();
  const alerts = useAlerts(5);
  const markRead = useMarkAlertRead();
  const markAll = useMarkAllAlertsRead();

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, popRef, triggerRef);

  const count = unread.data ?? 0;

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={t.alerts.bell(count)}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="relative grid size-10 place-items-center rounded-full border border-navy/10 bg-white text-navy transition hover:border-primary/50"
      >
        <Bell className="size-[18px]" aria-hidden />
        {count > 0 ? (
          <span
            aria-hidden
            className="absolute -end-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-deep px-1 text-[11px] font-bold text-white ring-2 ring-soft-white"
          >
            {count > 9 ? "9+" : count}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          ref={popRef}
          role="dialog"
          aria-label={t.alerts.title}
          className="absolute end-0 top-[calc(100%+8px)] z-50 w-[min(380px,calc(100vw-2rem))] rounded-[22px] border border-navy/[0.06] bg-white p-2 shadow-lift"
        >
          <div className="flex items-center justify-between px-2 pb-1 pt-1.5">
            <p className="text-sm font-bold text-navy">{t.alerts.title}</p>
            {count > 0 ? (
              <button
                type="button"
                onClick={() => markAll.mutate()}
                disabled={markAll.isPending}
                className="rounded-full px-2 py-1 text-xs font-bold text-deep hover:bg-light disabled:opacity-60"
              >
                {t.alerts.markAll}
              </button>
            ) : null}
          </div>

          <div className="max-h-[60dvh] overflow-y-auto">
            {alerts.isPending ? (
              <ListSkeleton rows={3} className="p-2" />
            ) : alerts.isError ? (
              <ErrorState onRetry={() => alerts.refetch()} />
            ) : alerts.data.length === 0 ? (
              <EmptyState compact title={t.alerts.empty} />
            ) : (
              <ul className="flex flex-col gap-0.5">
                {alerts.data.map((a) => (
                  <li key={a.id}>
                    <AlertItem
                      alert={a}
                      compact
                      onOpen={(alert) => {
                        if (!alert.read_at) markRead.mutate(alert.id);
                        setOpen(false);
                      }}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Link
            href="/app/watchlist#alerts"
            onClick={() => setOpen(false)}
            className={cn(
              "mt-1 block rounded-[14px] px-3 py-2.5 text-center text-sm font-bold text-deep hover:bg-light",
            )}
          >
            {t.common.seeAll}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
