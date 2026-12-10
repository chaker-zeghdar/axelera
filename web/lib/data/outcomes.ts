import type { TablesInsert } from "@/lib/database.types";
import type { OutcomeLog } from "@/lib/types";
import { demoRead, demoWrite, nextId } from "@/lib/demo/store";
import { isDemoMode, requireUserId, row, rows, sb } from "./core";

export interface OutcomeFilters {
  productId?: string;
  wilayaId?: number;
  /** Logs whose period ends on or after this date (YYYY-MM-DD). */
  from?: string;
  /** Logs whose period ends on or before this date (YYYY-MM-DD). */
  to?: string;
}

/** Your logged results, most recent period first. Private to you (RLS). */
export async function getOutcomeLogs(filters: OutcomeFilters = {}): Promise<OutcomeLog[]> {
  if (isDemoMode) {
    return demoRead((db) =>
      db.outcome_logs
        .filter((l) => l.user_id === db.profile.id)
        .filter((l) => !filters.productId || l.product_id === filters.productId)
        .filter((l) => !filters.wilayaId || l.wilaya_id === filters.wilayaId)
        .filter((l) => !filters.from || l.period_end >= filters.from)
        .filter((l) => !filters.to || l.period_end <= filters.to)
        .sort((a, b) => b.period_end.localeCompare(a.period_end) || b.id - a.id),
    );
  }
  let query = sb()
    .from("outcome_logs")
    .select("*")
    .order("period_end", { ascending: false })
    .order("id", { ascending: false });
  if (filters.productId) query = query.eq("product_id", filters.productId);
  if (filters.wilayaId) query = query.eq("wilaya_id", filters.wilayaId);
  if (filters.from) query = query.gte("period_end", filters.from);
  if (filters.to) query = query.lte("period_end", filters.to);
  return rows<OutcomeLog[]>(await query);
}

/** What the "Log results" form sends (validated by the form schema before this). */
export type OutcomeInput = Omit<TablesInsert<"outcome_logs">, "id" | "user_id" | "is_demo" | "created_at">;

export async function logOutcome(input: OutcomeInput): Promise<OutcomeLog> {
  if (isDemoMode) {
    return demoWrite((db) => {
      const log: OutcomeLog = {
        id: nextId(db.outcome_logs),
        user_id: db.profile.id,
        product_id: input.product_id,
        wilaya_id: input.wilaya_id,
        period_start: input.period_start,
        period_end: input.period_end,
        orders_total: input.orders_total,
        delivered: input.delivered ?? 0,
        returned: input.returned ?? 0,
        sell_price_da: input.sell_price_da ?? null,
        buy_price_da: input.buy_price_da ?? null,
        ad_spend_da: input.ad_spend_da ?? null,
        delivery_fee_da: input.delivery_fee_da ?? null,
        return_fee_da: input.return_fee_da ?? null,
        channel: (input.channel as OutcomeLog["channel"]) ?? null,
        // Logged during the demo, so it is demo data too.
        is_demo: true,
        created_at: new Date().toISOString(),
      };
      db.outcome_logs.push(log);
      return log;
    });
  }
  const userId = await requireUserId();
  return row<OutcomeLog>(
    await sb()
      .from("outcome_logs")
      .insert({ ...input, user_id: userId })
      .select("*")
      .single(),
  );
}

export async function updateOutcome(id: number, input: OutcomeInput): Promise<OutcomeLog> {
  if (isDemoMode) {
    return demoWrite((db) => {
      const index = db.outcome_logs.findIndex((l) => l.id === id);
      if (index < 0) throw new Error("Log not found.");
      const updated = { ...db.outcome_logs[index], ...input } as OutcomeLog;
      db.outcome_logs[index] = updated;
      return updated;
    });
  }
  return row<OutcomeLog>(
    await sb().from("outcome_logs").update(input).eq("id", id).select("*").single(),
  );
}

export async function deleteOutcome(id: number): Promise<void> {
  if (isDemoMode) {
    await demoWrite((db) => {
      db.outcome_logs = db.outcome_logs.filter((l) => l.id !== id);
    });
    return;
  }
  rows(await sb().from("outcome_logs").delete().eq("id", id));
}
