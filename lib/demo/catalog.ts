/**
 * Demo catalogue: 12 products across 4 categories, and their Winning scores for all of
 * Algeria plus 6 wilayas. Every product is `is_demo`, every score `is_illustrative`.
 * Scores follow the v1 formula from SUPABASE_WORKFLOW.md §4.4, so the numbers are
 * internally consistent, but they are made up.
 */
import type { Product, ProductScore, ScoreExplanation } from "@/lib/types";
import { DEMO_SCORE_WILAYAS, demoWilayas } from "./reference";
import { daysAgo, seeded } from "./time";

export const DEMO_USER_ID = "00000000-0000-4000-8000-000000000001";

export interface DemoProductSeed {
  slug: string;
  name: string;
  /** TODO: native review. */
  name_ar: string;
  /** French name, used by the demo ad generator. */
  name_fr: string;
  category_id: number;
  description: string;
  /** Base signals the scores are derived from (0–100, delivered as a 0–1 rate). */
  delivered: number | null;
  demand: number;
  margin: number;
  competition: number;
  /** Typical sell price (DA) and supplier price (USD), used by other fixtures. */
  sellDa: number;
  buyUsd: number;
}

export const productSeeds: DemoProductSeed[] = [
  // Home & kitchen
  {
    slug: "portable-blender",
    name: "Portable blender",
    name_ar: "خلاط محمول",
    name_fr: "blender portable",
    category_id: 1,
    description: "USB-rechargeable personal blender, 380 ml.",
    delivered: 0.79,
    demand: 84,
    margin: 72,
    competition: 46,
    sellDa: 3900,
    buyUsd: 6.2,
  },
  {
    slug: "vegetable-chopper",
    name: "Vegetable chopper",
    name_ar: "مفرمة خضار",
    name_fr: "hachoir à légumes",
    category_id: 1,
    description: "Manual pull-cord chopper with three blades.",
    delivered: 0.74,
    demand: 71,
    margin: 64,
    competition: 58,
    sellDa: 2900,
    buyUsd: 3.4,
  },
  {
    slug: "sensor-night-light",
    name: "Motion sensor night light",
    name_ar: "مصباح ليلي بحساس حركة",
    name_fr: "veilleuse à détecteur",
    category_id: 1,
    description: "Magnetic LED strip that lights up when you walk by.",
    delivered: 0.81,
    demand: 58,
    margin: 69,
    competition: 22,
    sellDa: 2400,
    buyUsd: 2.1,
  },
  // Beauty & care
  {
    slug: "ice-roller",
    name: "Facial ice roller",
    name_ar: "أسطوانة ثلج للوجه",
    name_fr: "rouleau de glace visage",
    category_id: 2,
    description: "Freezer-safe roller for the face and eyes.",
    delivered: 0.68,
    demand: 77,
    margin: 81,
    competition: 63,
    sellDa: 1900,
    buyUsd: 1.3,
  },
  {
    slug: "straightening-brush",
    name: "Hair straightening brush",
    name_ar: "فرشاة فرد الشعر",
    name_fr: "brosse lissante",
    category_id: 2,
    description: "Ceramic heated brush, 5 temperature levels.",
    delivered: 0.71,
    demand: 88,
    margin: 58,
    competition: 79,
    sellDa: 4500,
    buyUsd: 8.9,
  },
  {
    slug: "scalp-massager",
    name: "Electric scalp massager",
    name_ar: "جهاز تدليك فروة الرأس",
    name_fr: "masseur de cuir chevelu",
    category_id: 2,
    description: "Waterproof rechargeable massager with 4 heads.",
    delivered: 0.77,
    demand: 62,
    margin: 74,
    competition: 31,
    sellDa: 3200,
    buyUsd: 4.6,
  },
  // Electronics accessories
  {
    slug: "magnetic-phone-holder",
    name: "Magnetic phone holder",
    name_ar: "حامل هاتف مغناطيسي",
    name_fr: "support téléphone magnétique",
    category_id: 5,
    description: "Dashboard and air-vent magnetic mount.",
    delivered: 0.83,
    demand: 66,
    margin: 61,
    competition: 52,
    sellDa: 1800,
    buyUsd: 1.6,
  },
  {
    slug: "mini-fan",
    name: "Rechargeable mini fan",
    name_ar: "مروحة صغيرة قابلة للشحن",
    name_fr: "mini ventilateur",
    category_id: 5,
    description: "Handheld fan with a desk stand, 3 speeds.",
    delivered: 0.62,
    demand: 73,
    margin: 55,
    competition: 70,
    sellDa: 1700,
    buyUsd: 2.3,
  },
  {
    slug: "ring-light",
    name: "LED ring light",
    name_ar: "إضاءة دائرية LED",
    name_fr: "anneau lumineux LED",
    category_id: 5,
    description: "26 cm ring light with tripod and phone clip.",
    delivered: 0.75,
    demand: 69,
    margin: 49,
    competition: 66,
    sellDa: 4200,
    buyUsd: 9.5,
  },
  // Kids & baby
  {
    slug: "busy-board",
    name: "Montessori busy board",
    name_ar: "لوحة مونتيسوري للأنشطة",
    name_fr: "tableau d'activités Montessori",
    category_id: 4,
    description: "Wooden activity board with locks and switches.",
    delivered: 0.86,
    demand: 64,
    margin: 67,
    competition: 18,
    sellDa: 4900,
    buyUsd: 7.8,
  },
  {
    slug: "lcd-drawing-tablet",
    name: "LCD drawing tablet",
    name_ar: "لوح رسم LCD",
    name_fr: "tablette d'écriture LCD",
    category_id: 4,
    description: "10-inch erasable writing tablet for kids.",
    delivered: null,
    demand: 75,
    margin: 70,
    competition: 41,
    sellDa: 1600,
    buyUsd: 1.9,
  },
  {
    slug: "bottle-warmer",
    name: "Portable bottle warmer",
    name_ar: "مدفئ رضاعة محمول",
    name_fr: "chauffe-biberon portable",
    category_id: 4,
    description: "USB-C bottle warmer with temperature display.",
    delivered: 0.72,
    demand: 54,
    margin: 63,
    competition: 27,
    sellDa: 3600,
    buyUsd: 5.1,
  },
];

export function demoProductId(index: number): string {
  return `00000000-0000-4000-a000-${String(index + 1).padStart(12, "0")}`;
}

export const demoCoverPath = (slug: string) => `demo/products/${slug}.svg`;

export const demoProducts: Product[] = productSeeds.map((p, i) => ({
  id: demoProductId(i),
  name: p.name,
  name_ar: p.name_ar,
  category_id: p.category_id,
  description: p.description,
  cover_path: demoCoverPath(p.slug),
  status: "active",
  is_demo: true,
  created_by: null,
  created_at: daysAgo(70 - i * 4),
  updated_at: daysAgo(3),
}));

const WEIGHTS = { delivered: 0.35, demand: 0.25, margin: 0.25, competition: 0.15 };
const clamp = (v: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Math.round(v)));

function wilayaName(id: number | null): string {
  if (id === null) return "Algeria";
  return demoWilayas.find((w) => w.id === id)?.name_fr ?? "this wilaya";
}

interface ScoreParts {
  delivered: number | null;
  demand: number;
  margin: number;
  competition: number;
}

/** v1 formula; re-weights over the parts that exist (workflow §4.4 step 3). */
export function winningScore(p: ScoreParts): number {
  const parts: [number, number][] = [
    [WEIGHTS.demand, p.demand],
    [WEIGHTS.margin, p.margin],
    [WEIGHTS.competition, 100 - p.competition],
  ];
  if (p.delivered !== null) parts.push([WEIGHTS.delivered, p.delivered * 100]);
  const weight = parts.reduce((s, [w]) => s + w, 0);
  return clamp(parts.reduce((s, [w, v]) => s + w * v, 0) / weight);
}

function explain(
  seed: DemoProductSeed,
  parts: ScoreParts,
  wilayaId: number | null,
  orders: number,
  sellers: number,
  pages: number,
  bestWilayas: string[],
): ScoreExplanation {
  const where = wilayaName(wilayaId);
  const why: string[] = [];
  if (parts.delivered !== null) {
    why.push(
      `Delivered ${Math.round(parts.delivered * 100)}% in ${where} (${orders} orders, ${sellers} sellers)`,
    );
  }
  if (parts.demand >= 75) why.push("Strong demand on TikTok and Meta this month");
  else if (parts.demand >= 60) why.push("Steady demand across TikTok and Meta");
  else why.push("Demand is still modest");
  if (parts.competition <= 35) why.push(`Few pages selling it (${pages})`);
  else if (parts.competition >= 65) why.push(`Crowded: ${pages} pages selling it`);
  if (parts.margin >= 70)
    why.push(`Good margin at around ${seed.sellDa.toLocaleString("fr-DZ")} DA`);
  else if (parts.margin < 55) why.push("Thin margin after delivery and returns");

  const next_step =
    parts.delivered === null
      ? "Log your first results so we can measure the delivered rate"
      : parts.competition >= 65
        ? `Avoid ${where === "Algeria" ? "the busiest wilayas" : where}; test in ${bestWilayas.join(" and ")}`
        : `Test in ${bestWilayas.join(" and ")}`;

  return parts.delivered === null ? { why, next_step, missing: ["delivered"] } : { why, next_step };
}

function buildScores(): ProductScore[] {
  const rows: ProductScore[] = [];
  let id = 1;

  productSeeds.forEach((seed, i) => {
    const rand = seeded(1000 + i);
    const productId = demoProductId(i);

    // Per-wilaya variation first, so the national row and "best wilayas" agree with it.
    const perWilaya = DEMO_SCORE_WILAYAS.map((wilayaId) => {
      const delivered =
        seed.delivered === null
          ? null
          : Math.max(0.35, Math.min(0.95, seed.delivered + (rand() - 0.5) * 0.22));
      const parts: ScoreParts = {
        delivered,
        demand: clamp(seed.demand + (rand() - 0.5) * 16),
        margin: clamp(seed.margin + (rand() - 0.5) * 10),
        competition: clamp(seed.competition + (rand() - 0.5) * 30),
      };
      // Some wilayas have no logged orders yet for some products: honest empty state.
      const noData = delivered === null || rand() < 0.12;
      const orders = noData ? 0 : 12 + Math.round(rand() * 70);
      const sellers = noData ? 0 : 1 + Math.round(rand() * 4);
      return { wilayaId, parts: noData ? { ...parts, delivered: null } : parts, orders, sellers };
    });

    const ranked = [...perWilaya]
      .filter((r) => r.parts.delivered !== null)
      .sort((a, b) => winningScore(b.parts) - winningScore(a.parts))
      .slice(0, 2)
      .map((r) => wilayaName(r.wilayaId));
    const best = ranked.length > 0 ? ranked : ["Oran", "Sétif"];

    const totalOrders = perWilaya.reduce((s, r) => s + r.orders, 0);
    const totalSellers = Math.min(
      9,
      perWilaya.reduce((s, r) => s + r.sellers, 0),
    );
    const national: ScoreParts = {
      delivered: seed.delivered,
      demand: seed.demand,
      margin: seed.margin,
      competition: seed.competition,
    };

    const make = (
      wilayaId: number | null,
      parts: ScoreParts,
      orders: number,
      sellers: number,
    ): ProductScore => {
      const pages = Math.max(2, Math.round(parts.competition * (wilayaId === null ? 0.9 : 0.45)));
      const delivered = orders > 0 ? parts.delivered : null;
      const effective = { ...parts, delivered };
      return {
        id: id++,
        product_id: productId,
        wilaya_id: wilayaId,
        winning_score: winningScore(effective),
        demand_score: parts.demand,
        delivered_rate: delivered === null ? null : Math.round(delivered * 10_000) / 10_000,
        margin_score: parts.margin,
        competition_score: parts.competition,
        active_pages: pages,
        sample_orders: orders,
        sample_sellers: sellers,
        is_illustrative: true,
        explanation: explain(seed, effective, wilayaId, orders, sellers, pages, best),
        computed_at: daysAgo(0, 7),
      };
    };

    rows.push(make(null, national, totalOrders, totalSellers));
    for (const r of perWilaya) rows.push(make(r.wilayaId, r.parts, r.orders, r.sellers));
  });

  return rows;
}

export const demoProductScores: ProductScore[] = buildScores();
