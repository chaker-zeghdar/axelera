/**
 * Realtime subscriptions (migration §15 publishes searches, index_jobs and alerts).
 * Each function returns an unsubscribe callback. In demo mode they listen to the demo
 * store's change events instead, so the same UI code reacts to simulated worker updates.
 */
import type { Alert, IndexJob, Search } from "@/lib/types";
import { demoDb, onDemoChange } from "@/lib/demo/store";
import { isDemoMode, sb } from "./core";

type Unsubscribe = () => void;

/** Calls `onChange` whenever your `searches` row changes (status queued → running → done). */
export function subscribeToSearch(searchId: number, onChange: (search: Search) => void): Unsubscribe {
  if (isDemoMode) {
    let last = "";
    return onDemoChange(() => {
      const search = demoDb().searches.find((s) => s.id === searchId);
      if (search && search.status !== last) {
        last = search.status;
        onChange(structuredClone(search));
      }
    });
  }
  const channel = sb()
    .channel(`search-${searchId}`)
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "searches", filter: `id=eq.${searchId}` },
      (payload) => onChange(payload.new as Search),
    )
    .subscribe();
  return () => void sb().removeChannel(channel);
}

/** Calls `onInsert` for each new alert (drives the bell badge). */
export function subscribeToAlerts(userId: string, onInsert: (alert: Alert) => void): Unsubscribe {
  if (isDemoMode) {
    let known = new Set(demoDb().alerts.map((a) => a.id));
    return onDemoChange(() => {
      for (const alert of demoDb().alerts) {
        if (!known.has(alert.id)) onInsert(structuredClone(alert));
      }
      known = new Set(demoDb().alerts.map((a) => a.id));
    });
  }
  const channel = sb()
    .channel(`alerts-${userId}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "alerts", filter: `user_id=eq.${userId}` },
      (payload) => onInsert(payload.new as Alert),
    )
    .subscribe();
  return () => void sb().removeChannel(channel);
}

/** Admin: any change to index jobs (RLS limits non-admins to their own). */
export function subscribeToIndexJobs(onChange: (job: IndexJob) => void): Unsubscribe {
  if (isDemoMode) {
    let snapshot = JSON.stringify(demoDb().index_jobs);
    return onDemoChange(() => {
      const next = JSON.stringify(demoDb().index_jobs);
      if (next === snapshot) return;
      snapshot = next;
      for (const job of demoDb().index_jobs) onChange(structuredClone(job));
    });
  }
  const channel = sb()
    .channel("index-jobs")
    .on("postgres_changes", { event: "*", schema: "public", table: "index_jobs" }, (payload) => {
      if (payload.new && "id" in payload.new) onChange(payload.new as IndexJob);
    })
    .subscribe();
  return () => void sb().removeChannel(channel);
}
