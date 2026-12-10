/** Spend and costs (api_usage, monthly_spend), plus the admin's index jobs. */
import type { ApiUsage, IndexJob, Provider } from "@/lib/types";
import { demoRead } from "@/lib/demo/store";
import { monthStart } from "@/lib/demo/time";
import { isDemoMode, rows, sb } from "./core";

function currentMonthStart(): string {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString();
}

export interface SpendSummary {
  spentUsd: number;
  budgetUsd: number;
  calls: number;
}

/** Your spend this month vs your budget (drives the sidebar bar and the 402 banner). */
export async function getMonthlySpend(): Promise<SpendSummary> {
  if (isDemoMode) {
    return demoRead((db) => {
      const since = Date.parse(monthStart());
      const mine = db.api_usage.filter(
        (u) => u.user_id === db.profile.id && Date.parse(u.created_at) >= since,
      );
      return {
        spentUsd: mine.reduce((s, u) => s + u.cost_usd, 0),
        budgetUsd: db.profile.monthly_budget_usd,
        calls: mine.length,
      };
    });
  }
  const { data: auth } = await sb().auth.getUser();
  const userId = auth.user?.id;
  if (!userId) return { spentUsd: 0, budgetUsd: 0, calls: 0 };
  const [spend, profile] = await Promise.all([
    sb()
      .from("monthly_spend")
      .select("cost_usd, calls")
      .eq("user_id", userId)
      .eq("month", currentMonthStart())
      .maybeSingle(),
    sb().from("profiles").select("monthly_budget_usd").eq("id", userId).single(),
  ]);
  const s = rows<{ cost_usd: number | null; calls: number | null } | null>(spend);
  const p = rows<{ monthly_budget_usd: number }>(profile);
  return { spentUsd: Number(s?.cost_usd ?? 0), budgetUsd: Number(p.monthly_budget_usd), calls: s?.calls ?? 0 };
}

export interface UsageQuery {
  limit?: number;
  sinceMonthStart?: boolean;
  /** RLS lets admins read everyone's usage; the Settings page passes the user's own id. */
  userId?: string;
}

/** Paid API calls, newest first. */
export async function getApiUsage({
  limit = 20,
  sinceMonthStart = false,
  userId,
}: UsageQuery = {}): Promise<ApiUsage[]> {
  if (isDemoMode) {
    return demoRead((db) =>
      [...db.api_usage]
        .filter((u) => !userId || u.user_id === userId)
        .filter((u) => !sinceMonthStart || Date.parse(u.created_at) >= Date.parse(monthStart()))
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
        .slice(0, limit),
    );
  }
  let query = sb().from("api_usage").select("*").order("created_at", { ascending: false }).limit(limit);
  if (sinceMonthStart) query = query.gte("created_at", currentMonthStart());
  if (userId) query = query.eq("user_id", userId);
  return rows<ApiUsage[]>(await query);
}

export interface CostLine {
  key: string;
  costUsd: number;
  calls: number;
}

/** Sums usage rows by provider or by user. */
export function sumCosts(list: ApiUsage[], by: "provider" | "user"): CostLine[] {
  const map = new Map<string, CostLine>();
  for (const u of list) {
    const key = by === "provider" ? u.provider : (u.user_id ?? "system");
    const line = map.get(key) ?? { key, costUsd: 0, calls: 0 };
    line.costUsd += Number(u.cost_usd);
    line.calls += 1;
    map.set(key, line);
  }
  return [...map.values()].sort((a, b) => b.costUsd - a.costUsd);
}

export async function getCostsThisMonth(by: "provider" | "user"): Promise<CostLine[]> {
  return sumCosts(await getApiUsage({ limit: 5000, sinceMonthStart: true }), by);
}

export const providerLabel: Record<Provider, string> = {
  apify: "Apify",
  jina: "Jina",
  serpapi: "SerpApi",
  llm: "LLM",
};

// ---------------------------------------------------------------- Index jobs (admin)

export async function getIndexJobs(limit = 30): Promise<IndexJob[]> {
  if (isDemoMode) {
    return demoRead((db) =>
      [...db.index_jobs].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)).slice(0, limit),
    );
  }
  return rows<IndexJob[]>(
    await sb().from("index_jobs").select("*").order("created_at", { ascending: false }).limit(limit),
  );
}

/** What each ad kit generation cost (api_usage rows with ref `ad_kit:<id>`), by kit id. */
export async function getAdKitCosts(kitIds: number[]): Promise<Record<number, number>> {
  if (kitIds.length === 0) return {};
  const refs = kitIds.map((id) => `ad_kit:${id}`);
  const usage = isDemoMode
    ? await demoRead((db) => db.api_usage.filter((u) => u.ref !== null && refs.includes(u.ref)))
    : rows<Pick<ApiUsage, "ref" | "cost_usd">[]>(
        await sb().from("api_usage").select("ref, cost_usd").in("ref", refs),
      );
  const costs: Record<number, number> = {};
  for (const u of usage) {
    const id = Number(u.ref?.slice("ad_kit:".length));
    if (Number.isFinite(id)) costs[id] = (costs[id] ?? 0) + Number(u.cost_usd);
  }
  return costs;
}
