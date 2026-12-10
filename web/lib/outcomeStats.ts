/**
 * Totals and chart series from your outcome logs (Overview and Results, prompt §5.2 / §5.6).
 * Pure functions, so the maths is tested without React or demo data.
 */
import type { OutcomeLog } from "@/lib/types";

export interface OutcomeTotals {
  orders: number;
  delivered: number;
  returned: number;
  /** delivered ÷ orders, or null when there are no orders. */
  rate: number | null;
}

export function outcomeTotals(logs: readonly OutcomeLog[]): OutcomeTotals {
  const orders = logs.reduce((s, l) => s + l.orders_total, 0);
  const delivered = logs.reduce((s, l) => s + l.delivered, 0);
  const returned = logs.reduce((s, l) => s + l.returned, 0);
  return { orders, delivered, returned, rate: orders > 0 ? delivered / orders : null };
}

/** Monday of the week containing a YYYY-MM-DD date, as YYYY-MM-DD (UTC, no time zone drift). */
export function weekStart(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  const day = (d.getUTCDay() + 6) % 7; // Monday = 0
  d.setUTCDate(d.getUTCDate() - day);
  return d.toISOString().slice(0, 10);
}

export interface WeekPoint {
  /** Monday of the week, YYYY-MM-DD. */
  week: string;
  orders: number;
  delivered: number;
  rate: number;
}

/**
 * Delivered rate per week, oldest first. A log counts in the week its period ends.
 * Weeks without logs are left out (no invented zeros); `maxWeeks` keeps the latest ones.
 */
export function weeklyDeliveredRate(logs: readonly OutcomeLog[], maxWeeks = 12): WeekPoint[] {
  const byWeek = new Map<string, { orders: number; delivered: number }>();
  for (const l of logs) {
    const key = weekStart(l.period_end);
    const prev = byWeek.get(key) ?? { orders: 0, delivered: 0 };
    byWeek.set(key, {
      orders: prev.orders + l.orders_total,
      delivered: prev.delivered + l.delivered,
    });
  }
  return [...byWeek.entries()]
    .filter(([, v]) => v.orders > 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-maxWeeks)
    .map(([week, v]) => ({ week, ...v, rate: v.delivered / v.orders }));
}

export interface WilayaOrders {
  wilayaId: number;
  orders: number;
  delivered: number;
  rate: number;
}

/** Orders per wilaya, most orders first. */
export function ordersByWilaya(logs: readonly OutcomeLog[]): WilayaOrders[] {
  const byWilaya = new Map<number, { orders: number; delivered: number }>();
  for (const l of logs) {
    const prev = byWilaya.get(l.wilaya_id) ?? { orders: 0, delivered: 0 };
    byWilaya.set(l.wilaya_id, {
      orders: prev.orders + l.orders_total,
      delivered: prev.delivered + l.delivered,
    });
  }
  return [...byWilaya.entries()]
    .map(([wilayaId, v]) => ({ wilayaId, ...v, rate: v.orders > 0 ? v.delivered / v.orders : 0 }))
    .sort((a, b) => b.orders - a.orders || a.wilayaId - b.wilayaId);
}

/** The first day of the current month, YYYY-MM-DD in local time. */
export function monthStartDate(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
}
