/**
 * In-memory demo database (browser only). Starts as a copy of the fixtures; demo
 * mutations (log results, watch a product, save a search…) change it, and it is saved to
 * sessionStorage so a reload keeps the tab's changes. A new tab starts fresh.
 *
 * Every read goes through `demoRead`, which waits 300–800 ms like a real network call
 * and returns a deep copy, so callers can never mutate the store by accident.
 */
import type {
  AdKit,
  AdMedia,
  Alert,
  ApiUsage,
  AppSetting,
  Category,
  Frame,
  IndexJob,
  Item,
  LocalSupplier,
  LocalSupplierPrice,
  MetaAdDetails,
  OutcomeLog,
  Product,
  ProductScore,
  ProductSupplier,
  Profile,
  ProfitCalc,
  Search,
  SearchResult,
  StoreResult,
  SupplierOffer,
  TiktokDetails,
  WatchlistEntry,
  Wilaya,
} from "@/lib/types";
import { demoProductScores, demoProducts } from "./catalog";
import {
  demoAdMedia,
  demoFrames,
  demoItems,
  demoMetaAdDetails,
  demoTiktokDetails,
} from "./creatives";
import { demoAppSettings, demoCategories, demoWilayas } from "./reference";
import {
  demoAdKits,
  demoAlerts,
  demoApiUsage,
  demoIndexJobs,
  demoOutcomeLogs,
  demoProductSuppliers,
  demoProfile,
  demoProfitCalcs,
  demoSearchResults,
  demoSearches,
  demoWatchlist,
} from "./seller";
import {
  demoLocalSupplierPrices,
  demoLocalSuppliers,
  demoStoreResults,
  demoSupplierOffers,
} from "./sourcing";

export interface DemoDb {
  wilayas: Wilaya[];
  categories: Category[];
  app_settings: AppSetting[];
  profile: Profile;
  products: Product[];
  product_scores: ProductScore[];
  items: Item[];
  tiktok_details: TiktokDetails[];
  meta_ad_details: MetaAdDetails[];
  ad_media: AdMedia[];
  frames: Frame[];
  searches: Search[];
  search_results: SearchResult[];
  store_results: StoreResult[];
  supplier_offers: SupplierOffer[];
  local_suppliers: LocalSupplier[];
  local_supplier_prices: LocalSupplierPrice[];
  product_suppliers: ProductSupplier[];
  outcome_logs: OutcomeLog[];
  profit_calcs: ProfitCalc[];
  ad_kits: AdKit[];
  watchlist: WatchlistEntry[];
  alerts: Alert[];
  api_usage: ApiUsage[];
  index_jobs: IndexJob[];
}

/** Bump when fixtures change shape, so old sessionStorage snapshots are dropped. */
const SNAPSHOT_KEY = "axl-demo-db-v1";

function fresh(): DemoDb {
  return structuredClone({
    wilayas: demoWilayas,
    categories: demoCategories,
    app_settings: demoAppSettings,
    profile: demoProfile,
    products: demoProducts,
    product_scores: demoProductScores,
    items: demoItems,
    tiktok_details: demoTiktokDetails,
    meta_ad_details: demoMetaAdDetails,
    ad_media: demoAdMedia,
    frames: demoFrames,
    searches: demoSearches,
    search_results: demoSearchResults,
    store_results: demoStoreResults,
    supplier_offers: demoSupplierOffers,
    local_suppliers: demoLocalSuppliers,
    local_supplier_prices: demoLocalSupplierPrices,
    product_suppliers: demoProductSuppliers,
    outcome_logs: demoOutcomeLogs,
    profit_calcs: demoProfitCalcs,
    ad_kits: demoAdKits,
    watchlist: demoWatchlist,
    alerts: demoAlerts,
    api_usage: demoApiUsage,
    index_jobs: demoIndexJobs,
  });
}

let db: DemoDb | null = null;

function load(): DemoDb {
  if (typeof window !== "undefined") {
    try {
      const saved = window.sessionStorage.getItem(SNAPSHOT_KEY);
      if (saved) return JSON.parse(saved) as DemoDb;
    } catch {
      // Private mode or a corrupt snapshot: start fresh.
    }
  }
  return fresh();
}

/** The live demo database. Mutate it only inside `demoWrite`. */
export function demoDb(): DemoDb {
  db ??= load();
  return db;
}

/** Back to the original fixtures (used by tests and the "Reset demo data" action). */
export function resetDemoDb(): void {
  db = fresh();
  if (typeof window !== "undefined") window.sessionStorage.removeItem(SNAPSHOT_KEY);
}

// ---------------------------------------------------------------- Latency

let latency: [number, number] = [300, 800];

/** Tests call `setDemoLatency(0, 0)`. */
export function setDemoLatency(min: number, max: number): void {
  latency = [min, max];
}

function wait(): Promise<void> {
  const [min, max] = latency;
  if (max <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, min + Math.random() * (max - min)));
}

/** A simulated read: waits, then returns a deep copy of what `select` picks. */
export async function demoRead<T>(select: (db: DemoDb) => T): Promise<T> {
  await wait();
  return structuredClone(select(demoDb()));
}

/** A simulated write: waits, applies the change, saves the snapshot, returns a copy. */
export async function demoWrite<T>(apply: (db: DemoDb) => T): Promise<T> {
  await wait();
  const result = apply(demoDb());
  persist();
  emit();
  return structuredClone(result);
}

function persist(): void {
  if (typeof window === "undefined" || !db) return;
  try {
    window.sessionStorage.setItem(SNAPSHOT_KEY, JSON.stringify(db));
  } catch {
    // Quota or private mode: the demo still works, it just won't survive a reload.
  }
}

/** Next id for an identity column. */
export function nextId(rows: { id: number }[]): number {
  return rows.reduce((max, r) => Math.max(max, r.id), 0) + 1;
}

/** A v4-shaped uuid for demo rows (crypto.randomUUID where available). */
export function demoUuid(): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `00000000-0000-4000-e000-${Date.now().toString().padStart(12, "0").slice(-12)}`
  );
}

// ---------------------------------------------------------------- Change events (demo "Realtime")

type Listener = () => void;
const listeners = new Set<Listener>();

/** Called after every demo write; the demo Realtime layer re-reads what it watches. */
export function onDemoChange(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit(): void {
  for (const listener of listeners) listener();
}

/** Apply a change without latency (used by timers that simulate the worker). */
export function demoApplyNow(apply: (db: DemoDb) => void): void {
  apply(demoDb());
  persist();
  emit();
}
