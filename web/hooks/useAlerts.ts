"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";
import {
  getAlerts,
  getUnreadAlertCount,
  markAlertRead,
  markAllAlertsRead,
} from "@/lib/data/sellerTools";
import { subscribeToAlerts } from "@/lib/data/realtime";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { qk } from "./queryKeys";

export function useAlerts(limit = 30) {
  return useQuery({ queryKey: [...qk.alerts, limit], queryFn: () => getAlerts(limit) });
}

export function useUnreadAlertCount() {
  return useQuery({ queryKey: qk.unreadAlerts, queryFn: getUnreadAlertCount });
}

/** Live alerts: refreshes the badge and shows a toast when the worker inserts one. */
export function useAlertsRealtime(userId: string | undefined) {
  const client = useQueryClient();
  const { t } = useLocale();
  useEffect(() => {
    if (!userId) return;
    return subscribeToAlerts(userId, (alert) => {
      void client.invalidateQueries({ queryKey: qk.alerts });
      toast(t.alerts.newAlert, { description: alert.title });
    });
  }, [userId, client, t]);
}

export function useMarkAlertRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: markAlertRead,
    onSettled: () => client.invalidateQueries({ queryKey: qk.alerts }),
  });
}

export function useMarkAllAlertsRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: markAllAlertsRead,
    onSettled: () => client.invalidateQueries({ queryKey: qk.alerts }),
  });
}
