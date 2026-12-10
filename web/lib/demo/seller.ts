/**
 * The demo seller's own data: profile, photo searches, outcome logs, profit runs, ad kits,
 * watchlist, alerts, API usage, and the admin's index jobs. Outcome logs are `is_demo`.
 * The demo account is an admin, so the jury can see the admin screen too.
 */
import type {
  AdKit,
  Alert,
  ApiUsage,
  IndexJob,
  OutcomeLog,
  ProductSupplier,
  Profile,
  ProfitCalc,
  Search,
  SearchResult,
  WatchlistEntry,
} from "@/lib/types";
import { computeProfit } from "@/lib/profit";
import { DEMO_USER_ID, demoCoverPath, demoProductId, productSeeds } from "./catalog";
import { demoFrames, demoItems } from "./creatives";
import { demoLocalSuppliers, demoHashFor } from "./sourcing";
import { dateAgo, daysAgo, monthStart, seeded } from "./time";

export const DEMO_EMAIL = "demo@axelera.app";

export const demoProfile: Profile = {
  id: DEMO_USER_ID,
  full_name: "Amine",
  role: "admin",
  plan: "beta",
  language: "fr",
  home_wilaya_id: 31, // Oran
  category_ids: [1, 2],
  monthly_budget_usd: 5,
  onboarded: true,
  created_at: daysAgo(45),
  updated_at: daysAgo(2),
  last_login_at: daysAgo(0, 8),
};

// ---------------------------------------------------------------- Photo searches

/**
 * Demo search ids encode the product they match: `id % 100` is the product index.
 * The worker route handler is stateless, so this is how it knows which fixtures to return.
 */
export function demoProductIndexForSearch(searchId: number): number {
  return (searchId % 100) % productSeeds.length;
}

const SEARCH_SEEDS: {
  id: number;
  product: number;
  saved: boolean;
  daysAgo: number;
  filter: Search["source_filter"];
}[] = [
  { id: 100, product: 0, saved: true, daysAgo: 1, filter: "all" },
  { id: 203, product: 3, saved: true, daysAgo: 4, filter: "tiktok" },
  { id: 306, product: 6, saved: true, daysAgo: 9, filter: "all" },
  { id: 410, product: 10, saved: false, daysAgo: 13, filter: "meta" },
];

export const demoSearches: Search[] = SEARCH_SEEDS.map((s) => {
  const slug = productSeeds[s.product].slug;
  return {
    id: s.id,
    user_id: DEMO_USER_ID,
    image_hash: demoHashFor(slug),
    image_path: demoCoverPath(slug),
    source_filter: s.filter,
    product_id: s.saved ? demoProductId(s.product) : null,
    status: "done",
    error: null,
    created_at: daysAgo(s.daysAgo, 14),
  };
});

/** Ranked results for a search: the product's own creatives first, then weaker look-alikes. */
export function demoResultsFor(searchId: number, filter: Search["source_filter"]): SearchResult[] {
  const productId = demoProductId(demoProductIndexForSearch(searchId));
  const rand = seeded(searchId);
  const pool = demoItems.filter((i) => filter === "all" || i.source === filter);
  const own = pool.filter((i) => i.product_id === productId);
  const others = pool.filter((i) => i.product_id !== productId).slice(0, 9);

  const scored = [
    ...own.map((item) => ({ item, score: 0.78 + rand() * 0.17 })),
    ...others.map((item) => ({ item, score: 0.38 + rand() * 0.25 })),
  ].sort((a, b) => b.score - a.score);

  return scored.map(({ item, score }, i) => ({
    search_id: searchId,
    item_id: item.id,
    rank: i + 1,
    score: Math.round(score * 1000) / 1000,
    best_frame_id: demoFrames.find((f) => f.item_id === item.id)?.id ?? null,
    verified: null,
  }));
}

export const demoSearchResults: SearchResult[] = demoSearches.flatMap((s) =>
  demoResultsFor(s.id, s.source_filter),
);

// ---------------------------------------------------------------- Kept suppliers

export const demoProductSuppliers: ProductSupplier[] = [
  {
    id: "00000000-0000-4000-d000-000000000001",
    user_id: DEMO_USER_ID,
    product_id: demoProductId(0),
    supplier_offer_id: null,
    local_supplier_id: demoLocalSuppliers[0].id,
    is_preferred: true,
    note: "Picked up in person, good packaging.",
    created_at: daysAgo(8),
  },
  {
    id: "00000000-0000-4000-d000-000000000002",
    user_id: DEMO_USER_ID,
    product_id: demoProductId(0),
    supplier_offer_id: 2,
    local_supplier_id: null,
    is_preferred: false,
    note: null,
    created_at: daysAgo(7),
  },
];

// ---------------------------------------------------------------- Outcome logs

/** [product index, wilaya id, weeks ago, orders, delivered, returned] */
const LOG_ROWS: [number, number, number, number, number, number][] = [
  [0, 31, 7, 22, 16, 5],
  [0, 31, 6, 28, 21, 6],
  [0, 19, 5, 18, 15, 2],
  [0, 31, 4, 34, 27, 6],
  [3, 16, 4, 25, 16, 8],
  [0, 19, 3, 26, 21, 4],
  [3, 31, 3, 20, 13, 6],
  [6, 16, 2, 40, 34, 5],
  [0, 31, 2, 38, 31, 6],
  [5, 25, 2, 15, 12, 3],
  [3, 31, 1, 24, 17, 6],
  [6, 9, 1, 30, 25, 4],
  [0, 31, 1, 41, 33, 7],
  [5, 31, 0, 17, 14, 2],
];

export const demoOutcomeLogs: OutcomeLog[] = LOG_ROWS.map(
  ([product, wilaya, weeks, orders, delivered, returned], i) => {
    const seed = productSeeds[product];
    return {
      id: i + 1,
      user_id: DEMO_USER_ID,
      product_id: demoProductId(product),
      wilaya_id: wilaya,
      period_start: dateAgo(weeks * 7 + 6),
      period_end: dateAgo(weeks * 7),
      orders_total: orders,
      delivered,
      returned,
      sell_price_da: seed.sellDa,
      buy_price_da: product === 0 ? 1650 : Math.round(seed.sellDa * 0.42),
      ad_spend_da: orders * 180,
      delivery_fee_da: wilaya === 16 ? 400 : 600,
      return_fee_da: 250,
      channel: (["facebook", "instagram", "tiktok"] as const)[i % 3],
      is_demo: true,
      created_at: daysAgo(weeks * 7 - 1 < 0 ? 0 : weeks * 7 - 1, 19),
    };
  },
);

// ---------------------------------------------------------------- Profit runs

function profitRun(
  id: number,
  productIndex: number,
  wilayaId: number,
  label: string,
  input: {
    buy: number;
    sell: number;
    ad: number;
    delivery: number;
    returnFee: number;
    refusal: number;
  },
  days: number,
): ProfitCalc {
  const inputs = {
    buyPrice: input.buy,
    sellPrice: input.sell,
    adCostPerOrder: input.ad,
    deliveryFee: input.delivery,
    returnFee: input.returnFee,
    refusalRate: input.refusal,
  };
  const result = computeProfit(inputs);
  return {
    id,
    user_id: DEMO_USER_ID,
    product_id: demoProductId(productIndex),
    wilaya_id: wilayaId,
    label,
    buy_price_da: input.buy,
    sell_price_da: input.sell,
    ad_cost_per_order_da: input.ad,
    delivery_fee_da: input.delivery,
    return_fee_da: input.returnFee,
    refusal_rate: input.refusal,
    profit_per_delivered_da: Math.round(result.profitPerDelivered),
    profit_per_100_orders_da: Math.round(result.profit),
    breakeven_refusal_rate: Math.round(result.breakEvenRefusalRate * 10_000) / 10_000,
    created_at: daysAgo(days, 16),
  };
}

export const demoProfitCalcs: ProfitCalc[] = [
  profitRun(
    1,
    0,
    31,
    "Oran, local supplier",
    { buy: 1650, sell: 3900, ad: 350, delivery: 600, returnFee: 250, refusal: 0.2 },
    6,
  ),
  profitRun(
    2,
    0,
    19,
    "Sétif test",
    { buy: 1650, sell: 3700, ad: 300, delivery: 600, returnFee: 250, refusal: 0.15 },
    3,
  ),
];

// ---------------------------------------------------------------- Ad kits

// TODO: native review (Darija and Arabic wording).
export const demoAdKits: AdKit[] = [
  {
    id: 1,
    user_id: DEMO_USER_ID,
    product_id: demoProductId(0),
    language: "darija",
    tone: "friendly",
    hook: "العصير تاعك وين ما كنت 🍓",
    body: "خلاط محمول يتشارجا بالـ USB 🔋 دير العصير تاعك في الخدمة ولا في الطريق. الخلاص عند الاستلام 📦",
    cta: "كوموندي دركا!",
    hashtags: ["#dz", "#blender", "#livraison"],
    suggested_price_da: 3900,
    target_wilaya_ids: [31, 19, 25],
    model: "demo-model",
    input_tokens: 412,
    output_tokens: 138,
    is_favorite: true,
    created_at: daysAgo(5, 11),
  },
  {
    id: 2,
    user_id: DEMO_USER_ID,
    product_id: demoProductId(0),
    language: "fr",
    tone: "urgent",
    hook: "Plus que quelques pièces ⏳",
    body: "Blender portable rechargeable USB 🔋 Vos jus frais, au travail comme en route. Paiement à la livraison 📦",
    cta: "Commandez maintenant !",
    hashtags: ["#algerie", "#blender", "#promo"],
    suggested_price_da: 3900,
    target_wilaya_ids: [31, 19],
    model: "demo-model",
    input_tokens: 398,
    output_tokens: 121,
    is_favorite: false,
    created_at: daysAgo(4, 15),
  },
  {
    id: 3,
    user_id: DEMO_USER_ID,
    product_id: demoProductId(3),
    language: "ar",
    tone: "premium",
    hook: "انتعاش فوري لبشرتك ❄️",
    body: "أسطوانة الثلج للوجه تخفف الانتفاخ وتمنح بشرتك نضارة كل صباح. الدفع عند الاستلام 📦",
    cta: "اطلبي الآن",
    hashtags: ["#عناية", "#الجزائر"],
    suggested_price_da: 1900,
    target_wilaya_ids: [16, 31],
    model: "demo-model",
    input_tokens: 405,
    output_tokens: 117,
    is_favorite: false,
    created_at: daysAgo(10, 10),
  },
];

// ---------------------------------------------------------------- Watchlist and alerts

export const demoWatchlist: WatchlistEntry[] = [0, 3, 6, 9].map((product, i) => ({
  user_id: DEMO_USER_ID,
  product_id: demoProductId(product),
  wilaya_id: 31,
  notify: i !== 2,
  created_at: daysAgo(20 - i * 3),
}));

export const demoAlerts: Alert[] = [
  {
    id: 6,
    user_id: DEMO_USER_ID,
    product_id: demoProductId(0),
    wilaya_id: 31,
    kind: "saturation",
    title: "Portable blender is getting crowded in Oran",
    body: "38 pages are selling it in Oran this week. Sétif is still wide open.",
    data: { active_pages: 38, threshold: 30 },
    read_at: null,
    created_at: daysAgo(0, 9),
  },
  {
    id: 5,
    user_id: DEMO_USER_ID,
    product_id: demoProductId(9),
    wilaya_id: 31,
    kind: "score_up",
    title: "Montessori busy board: score up 11 points",
    body: "More parcels delivered in Oran over the last two weeks.",
    data: { from: 68, to: 79 },
    read_at: null,
    created_at: daysAgo(1, 18),
  },
  {
    id: 4,
    user_id: DEMO_USER_ID,
    product_id: demoProductId(4),
    wilaya_id: null,
    kind: "trending",
    title: "Hair straightening brush is trending",
    body: "TikTok plays doubled this week across Algeria.",
    data: null,
    read_at: null,
    created_at: daysAgo(2, 12),
  },
  {
    id: 3,
    user_id: DEMO_USER_ID,
    product_id: demoProductId(3),
    wilaya_id: 31,
    kind: "score_down",
    title: "Facial ice roller: score down 10 points",
    body: "More refused parcels reported in Oran.",
    data: { from: 66, to: 56 },
    read_at: daysAgo(3),
    created_at: daysAgo(4, 9),
  },
  {
    id: 2,
    user_id: DEMO_USER_ID,
    product_id: demoProductId(6),
    wilaya_id: 16,
    kind: "score_up",
    title: "Magnetic phone holder: score up 10 points",
    body: null,
    data: { from: 61, to: 71 },
    read_at: daysAgo(5),
    created_at: daysAgo(6, 9),
  },
  {
    id: 1,
    user_id: DEMO_USER_ID,
    product_id: null,
    wilaya_id: null,
    kind: "system",
    title: "Welcome to AXELERA",
    body: "Log your first delivered and returned parcels to make your scores smarter.",
    data: null,
    read_at: daysAgo(40),
    created_at: daysAgo(45),
  },
];

// ---------------------------------------------------------------- API usage (this month)

const USAGE_ROWS: [ApiUsage["provider"], string, number, number][] = [
  ["jina", "embed", 1, 0.002],
  ["serpapi", "lens", 1, 0.015],
  ["apify", "suppliers_1688", 1, 0.12],
  ["apify", "supplier_details", 1, 0.04],
  ["llm", "ad_kit", 1, 0.006],
  ["jina", "embed", 1, 0.002],
  ["llm", "ad_kit", 1, 0.005],
  ["serpapi", "lens", 1, 0.015],
  ["apify", "suppliers_alibaba", 1, 0.12],
  ["apify", "suppliers_aliexpress", 1, 0.1],
  ["jina", "embed", 1, 0.002],
  ["llm", "ad_kit", 1, 0.006],
  ["apify", "index_tiktok", 120, 0.48],
  ["jina", "embed", 360, 0.36],
  ["apify", "index_meta", 80, 0.32],
];

export const demoApiUsage: ApiUsage[] = USAGE_ROWS.map(([provider, action, units, cost], i) => {
  const day = Math.min(new Date().getUTCDate() - 1, USAGE_ROWS.length - i);
  return {
    id: i + 1,
    user_id: DEMO_USER_ID,
    provider,
    action,
    units,
    cost_usd: cost,
    ref: action.startsWith("index") ? `job:${i < 13 ? 1 : 2}` : null,
    created_at: new Date(Date.parse(monthStart()) + day * 86_400_000 + 36_000_000).toISOString(),
  };
});

// ---------------------------------------------------------------- Index jobs (admin)

export const demoIndexJobs: IndexJob[] = [
  {
    id: 3,
    user_id: DEMO_USER_ID,
    source: "tiktok",
    keywords: ["night light"],
    hashtags: ["dzshopping"],
    profiles: [],
    country: null,
    per_source: 50,
    apify_run_id: null,
    status: "failed",
    found: 0,
    added: 0,
    skipped: 0,
    error: "Apify run timed out (demo)",
    created_at: daysAgo(2, 11),
    started_at: daysAgo(2, 11),
    finished_at: daysAgo(2, 12),
  },
  {
    id: 2,
    user_id: DEMO_USER_ID,
    source: "meta",
    keywords: ["livraison toutes les wilayas", "paiement à la livraison"],
    hashtags: [],
    profiles: [],
    country: "DZ",
    per_source: 80,
    apify_run_id: "demo-run-2",
    status: "done",
    found: 80,
    added: 12,
    skipped: 68,
    error: null,
    created_at: daysAgo(8, 9),
    started_at: daysAgo(8, 9),
    finished_at: daysAgo(8, 10),
  },
  {
    id: 1,
    user_id: DEMO_USER_ID,
    source: "tiktok",
    keywords: ["blender portable", "gadget cuisine"],
    hashtags: ["dz", "algerie"],
    profiles: [],
    country: null,
    per_source: 120,
    apify_run_id: "demo-run-1",
    status: "done",
    found: 120,
    added: 18,
    skipped: 102,
    error: null,
    created_at: daysAgo(15, 9),
    started_at: daysAgo(15, 9),
    finished_at: daysAgo(15, 10),
  },
];
