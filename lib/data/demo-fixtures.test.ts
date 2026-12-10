/**
 * The demo data functions must return rows shaped exactly like the database: same columns
 * as supabase/migrations/0001_init.sql, NOT NULL columns filled, CHECK values respected,
 * and demo flags set. The SQL file is parsed here, so the fixtures can't drift from it.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { demoWorker } from "@/lib/demo/worker";
import { resetDemoDb, setDemoLatency } from "@/lib/demo/store";
import { demoHashFor } from "@/lib/demo/sourcing";
import {
  AD_LANGUAGES,
  ALERT_KINDS,
  CHANNELS,
  JOB_STATUSES,
  LANGUAGES,
  MEDIA_KINDS,
  PLANS,
  PROVIDERS,
  ROLES,
  SOURCE_FILTERS,
  SOURCES,
  SUPPLIER_SITES,
} from "@/lib/types";
import { getCreative, getProductCreatives } from "./creatives";
import { getOutcomeLogs, logOutcome } from "./outcomes";
import { getProducts, getProductScores, searchProductsByName } from "./products";
import { getCategories, getWilayas } from "./reference";
import { getSearches, getSearchResults } from "./searches";
import { getAdKits, getAlerts, getProfitCalcs } from "./sellerTools";
import { getViewer } from "./session";
import {
  getLocalSupplierPrices,
  getLocalSuppliers,
  getProductSuppliers,
  getStoreResults,
  getSupplierOfferDetails,
  getSupplierOffers,
} from "./sourcing";
import { getApiUsage, getIndexJobs } from "./usage";

// ---------------------------------------------------------------- Parse the migration

interface Column {
  name: string;
  notNull: boolean;
}

const sql = readFileSync(
  fileURLToPath(new URL("../../../supabase/migrations/0001_init.sql", import.meta.url)),
  "utf8",
);

function parseTables(text: string): Map<string, Column[]> {
  const tables = new Map<string, Column[]>();
  const re = /create table public\.(\w+) \(([\s\S]*?)\n\);/g;
  for (const match of text.matchAll(re)) {
    const columns: Column[] = [];
    for (const raw of match[2].split("\n")) {
      const line = raw.replace(/--.*$/, "").trim();
      if (!line || /^(check|primary key|unique|constraint)\b/.test(line)) continue;
      const name = line.split(/\s+/)[0];
      columns.push({ name, notNull: /\bnot null\b|\bprimary key\b/.test(line) });
    }
    tables.set(match[1], columns);
  }
  return tables;
}

const TABLES = parseTables(sql);

/** Checks a row has exactly the table's columns (minus `omit`), plus `extra` keys. */
function expectRow(table: string, value: unknown, { omit = [] as string[], extra = [] as string[] } = {}) {
  const columns = TABLES.get(table);
  expect(columns, `table ${table} in the migration`).toBeDefined();
  expect(value).toBeTypeOf("object");
  const record = value as Record<string, unknown>;
  const expected = columns!.map((c) => c.name).filter((c) => !omit.includes(c));
  expect(Object.keys(record).sort(), `${table} columns`).toEqual([...expected, ...extra].sort());
  for (const column of columns!) {
    if (column.notNull && !omit.includes(column.name)) {
      expect(record[column.name], `${table}.${column.name} is NOT NULL`).not.toBeNull();
      expect(record[column.name], `${table}.${column.name} is NOT NULL`).not.toBeUndefined();
    }
  }
}

const oneOf = (list: readonly string[], value: unknown) => expect(list).toContain(value);

// ---------------------------------------------------------------- Tests

beforeAll(() => {
  setDemoLatency(0, 0);
  resetDemoDb();
});

describe("migration parsing", () => {
  it("finds the tables the dashboard reads", () => {
    for (const t of ["wilayas", "products", "product_scores", "items", "searches", "outcome_logs", "alerts"]) {
      expect(TABLES.has(t), t).toBe(true);
    }
    expect(TABLES.get("outcome_logs")!.map((c) => c.name)).toContain("is_demo");
  });
});

describe("demo data functions match the DB types", () => {
  it("reference data mirrors the seed", async () => {
    const wilayas = await getWilayas();
    expect(wilayas).toHaveLength(69);
    wilayas.forEach((w, i) => {
      expectRow("wilayas", w);
      expect(w.id).toBe(i + 1);
    });
    expect(wilayas.filter((w) => w.is_new_2026)).toHaveLength(11);
    expect(wilayas.find((w) => w.code === 31)?.name_fr).toBe("Oran");

    const categories = await getCategories();
    expect(categories).toHaveLength(9);
    categories.forEach((c) => expectRow("categories", c));
  });

  it("viewer profile", async () => {
    const viewer = await getViewer();
    expect(viewer).not.toBeNull();
    expectRow("profiles", viewer!.profile);
    oneOf(ROLES, viewer!.profile.role);
    oneOf(PLANS, viewer!.profile.plan);
    oneOf(LANGUAGES, viewer!.profile.language);
  });

  it("products and scores (12 products, 4 categories, 6 wilayas + national)", async () => {
    const products = await getProducts({ wilayaId: 31 });
    expect(products).toHaveLength(12);
    expect(new Set(products.map((p) => p.category_id)).size).toBe(4);
    for (const p of products) {
      expectRow("products", p, { extra: ["category", "score", "watched"] });
      expect(p.is_demo).toBe(true);
      expectRow("categories", p.category);
      expectRow("product_scores", p.score);
      expect(p.score!.is_illustrative).toBe(true);
    }
    // Sorted by Winning score by default.
    const scores = products.map((p) => p.score!.winning_score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));

    const all = await getProductScores(products[0].id);
    expect(all).toHaveLength(7);
    expect(all.filter((s) => s.wilaya_id === null)).toHaveLength(1);
  });

  it("never shows a delivered rate without orders behind it", async () => {
    const products = await getProducts({ wilayaId: null });
    for (const p of products) {
      for (const s of await getProductScores(p.id)) {
        expect(s.winning_score).toBeGreaterThanOrEqual(0);
        expect(s.winning_score).toBeLessThanOrEqual(100);
        if (s.sample_orders === 0) expect(s.delivered_rate).toBeNull();
        else expect(s.delivered_rate).toBeGreaterThan(0);
      }
    }
  });

  it("filters: categories, min score, real seller data, name search", async () => {
    const beauty = await getProducts({ wilayaId: 31, categoryIds: [2] });
    expect(beauty.length).toBe(3);
    expect(beauty.every((p) => p.category_id === 2)).toBe(true);

    const strong = await getProducts({ wilayaId: 31, minScore: 70 });
    expect(strong.every((p) => p.score!.winning_score >= 70)).toBe(true);

    const withData = await getProducts({ wilayaId: null, withSellerData: true });
    expect(withData.every((p) => p.score!.sample_orders > 0)).toBe(true);
    expect(withData.length).toBeLessThan(12);

    expect((await searchProductsByName("blend")).map((p) => p.name)).toEqual(["Portable blender"]);
    expect(await searchProductsByName("b")).toEqual([]);
  });

  it("creatives: 30 items, TikTok and Meta, with details and media", async () => {
    const products = await getProducts({ wilayaId: null });
    let total = 0;
    for (const p of products) {
      for (const c of await getProductCreatives(p.id)) {
        total++;
        expectRow("items", c, { extra: ["tiktok", "meta", "media"] });
        oneOf(SOURCES, c.source);
        if (c.source === "tiktok") {
          expectRow("tiktok_details", c.tiktok);
          expect(c.meta).toBeNull();
        } else {
          expectRow("meta_ad_details", c.meta);
          expect(c.media.length).toBeGreaterThan(0);
          c.media.forEach((m) => {
            expectRow("ad_media", m);
            oneOf(MEDIA_KINDS, m.kind);
          });
        }
      }
    }
    expect(total).toBe(30);
    const one = await getCreative((await getProductCreatives(products[0].id))[0].id);
    expectRow("items", one, { extra: ["tiktok", "meta", "media"] });
  });

  it("searches and results (frames come without the embedding)", async () => {
    const searches = await getSearches();
    expect(searches.length).toBeGreaterThan(0);
    for (const s of searches) {
      expectRow("searches", s, { omit: ["embedding"], extra: ["result_count"] });
      oneOf(JOB_STATUSES, s.status);
      oneOf(SOURCE_FILTERS, s.source_filter);
      const results = await getSearchResults(s.id);
      expect(results.length).toBe(s.result_count);
      results.forEach((r, i) => {
        expectRow("search_results", r, { extra: ["creative", "frame"] });
        expect(r.rank).toBe(i + 1);
        expect(r.score).toBeGreaterThan(0);
        expect(r.score).toBeLessThanOrEqual(1);
        expectRow("frames", r.frame, { omit: ["embedding"] });
        if (s.source_filter !== "all") expect(r.creative.source).toBe(s.source_filter);
      });
    }
  });

  it("sourcing: stores, supplier offers, details, local suppliers", async () => {
    const hash = demoHashFor("portable-blender");
    const stores = await getStoreResults(hash);
    expect(stores.length).toBeGreaterThan(0);
    stores.forEach((s) => expectRow("store_results", s));

    const offers = await getSupplierOffers(hash);
    expect(new Set(offers.map((o) => o.site))).toEqual(new Set(SUPPLIER_SITES));
    offers.forEach((o) => expectRow("supplier_offers", o));

    const details = await getSupplierOfferDetails(offers[0].product_url);
    expectRow("supplier_offer_details", details);

    const local = await getLocalSuppliers();
    expect(local).toHaveLength(4);
    local.forEach((s) => expectRow("local_suppliers", s));
    expect(local.filter((s) => !s.verified)).toHaveLength(1);

    const products = await getProducts({ wilayaId: null, sort: "newest" });
    const blender = products.find((p) => p.name === "Portable blender")!;
    const prices = await getLocalSupplierPrices(blender.id);
    expect(prices.length).toBe(2);
    prices.forEach((p) => expectRow("local_supplier_prices", p, { extra: ["supplier"] }));
    expect(prices[0].price_da).toBeLessThanOrEqual(prices[1].price_da);

    const kept = await getProductSuppliers(blender.id);
    kept.forEach((k) => {
      expectRow("product_suppliers", k);
      // check (num_nonnulls(supplier_offer_id, local_supplier_id) = 1)
      expect([k.supplier_offer_id, k.local_supplier_id].filter((v) => v !== null)).toHaveLength(1);
    });
    expect(kept[0].is_preferred).toBe(true);
  });

  it("outcome logs respect the DB checks and are marked demo", async () => {
    const logs = await getOutcomeLogs();
    expect(logs.length).toBeGreaterThan(10);
    for (const l of logs) {
      expectRow("outcome_logs", l);
      expect(l.is_demo).toBe(true);
      expect(l.orders_total).toBeGreaterThan(0);
      expect(l.delivered + l.returned).toBeLessThanOrEqual(l.orders_total);
      expect(l.period_end >= l.period_start).toBe(true);
      if (l.channel !== null) oneOf(CHANNELS, l.channel);
    }
  });

  it("logging a result adds a row of the same shape", async () => {
    const before = (await getOutcomeLogs()).length;
    const [product] = await getProducts({ wilayaId: null });
    const log = await logOutcome({
      product_id: product.id,
      wilaya_id: 16,
      period_start: "2026-12-01",
      period_end: "2026-12-07",
      orders_total: 10,
      delivered: 7,
      returned: 2,
    });
    expectRow("outcome_logs", log);
    expect((await getOutcomeLogs()).length).toBe(before + 1);
    resetDemoDb();
  });

  it("seller tools, alerts, usage and index jobs", async () => {
    (await getProfitCalcs()).forEach((c) => {
      expectRow("profit_calcs", c);
      expect(c.refusal_rate).toBeGreaterThanOrEqual(0);
      expect(c.refusal_rate).toBeLessThanOrEqual(1);
    });
    (await getAdKits()).forEach((k) => {
      expectRow("ad_kits", k);
      oneOf(AD_LANGUAGES, k.language);
    });
    const alerts = await getAlerts();
    alerts.forEach((a) => {
      expectRow("alerts", a);
      oneOf(ALERT_KINDS, a.kind);
    });
    expect(alerts.some((a) => a.read_at === null)).toBe(true);
    (await getApiUsage({ limit: 100 })).forEach((u) => {
      expectRow("api_usage", u);
      oneOf(PROVIDERS, u.provider);
    });
    (await getIndexJobs()).forEach((j) => {
      expectRow("index_jobs", j);
      oneOf(SOURCES, j.source);
      oneOf(JOB_STATUSES, j.status);
    });
  });
});

describe("demo worker (route handler fixtures)", () => {
  it("answers each contract route with rows of the right table", () => {
    const stores = demoWorker("stores", { search_id: 100, country: "dz" }, null);
    expect(stores.status).toBe(200);
    (stores.body as unknown[]).forEach((s) => expectRow("store_results", s));

    const offers = demoWorker("suppliers", { search_id: 100, sites: ["1688"] }, null);
    (offers.body as { site: string }[]).forEach((o) => {
      expectRow("supplier_offers", o);
      expect(o.site).toBe("1688");
    });

    const kit = demoWorker(
      "ad-kit",
      { product_id: "00000000-0000-4000-a000-000000000001", language: "darija", tone: "urgent" },
      null,
    );
    expectRow("ad_kits", kit.body);

    const job = demoWorker(
      "index-jobs",
      { source: "tiktok", keywords: ["x"], hashtags: [], profiles: [], country: null, per_source: 20 },
      null,
    );
    expectRow("index_jobs", job.body);
  });

  it("can simulate the contract's errors", () => {
    const res = demoWorker("search", { search_id: 1 }, 402);
    expect(res.status).toBe(402);
    expect(res.body).toEqual({ error: "budget_reached", message: "Monthly limit reached." });
  });
});
