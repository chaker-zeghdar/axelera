import type { AppSetting, AppSettings, Category, Wilaya } from "@/lib/types";
import { demoRead } from "@/lib/demo/store";
import { isDemoMode, rows, sb } from "./core";

/** The 69 wilayas, in id order (the 58 official codes first, then the 11 new ones). */
export async function getWilayas(): Promise<Wilaya[]> {
  if (isDemoMode) return demoRead((db) => db.wilayas);
  return rows<Wilaya[]>(await sb().from("wilayas").select("*").order("id"));
}

export async function getCategories(): Promise<Category[]> {
  if (isDemoMode) return demoRead((db) => db.categories);
  return rows<Category[]>(await sb().from("categories").select("*").order("id"));
}

const num = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

/** Parses `app_settings` rows into typed values, with the migration's defaults as fallback. */
export function parseAppSettings(list: AppSetting[]): AppSettings {
  const get = (key: string) => list.find((s) => s.key === key)?.value ?? null;
  const weights = get("score_weights");
  const w = weights && typeof weights === "object" && !Array.isArray(weights) ? weights : {};
  const rate = get("usd_to_dzd");
  const partner = get("import_partner");
  const pa = partner && typeof partner === "object" && !Array.isArray(partner) ? partner : null;
  return {
    usdToDzd: typeof rate === "number" && rate > 0 ? rate : null,
    scoreWeights: {
      delivered: num(w.delivered, 0.35),
      demand: num(w.demand, 0.25),
      margin: num(w.margin, 0.25),
      competition: num(w.competition, 0.15),
    },
    likelyMatchThreshold: num(get("likely_match_threshold"), 0.6),
    minSellersForStats: num(get("min_sellers_for_stats"), 3),
    importPartner:
      pa && typeof pa.name === "string" && typeof pa.whatsapp === "string"
        ? {
            name: pa.name,
            whatsapp: pa.whatsapp,
            website: typeof pa.website === "string" ? pa.website : null,
            placeholder: pa.placeholder === true,
          }
        : null,
  };
}

export async function getAppSettings(): Promise<AppSettings> {
  const list = isDemoMode
    ? await demoRead((db) => db.app_settings)
    : rows<AppSetting[]>(await sb().from("app_settings").select("*"));
  return parseAppSettings(list);
}
