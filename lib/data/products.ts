import type {
  Category,
  Product,
  ProductScore,
  ProductWithScore,
} from "@/lib/types";
import { demoRead, demoWrite } from "@/lib/demo/store";
import { demoHashForProduct } from "@/lib/demo/sourcing";
import { DataError, isDemoMode, likePattern, requireUserId, row, rows, sb } from "./core";

export const PRODUCT_SORTS = ["score", "delivered", "demand", "newest"] as const;
export type ProductSort = (typeof PRODUCT_SORTS)[number];

export interface ProductFilters {
  /** Scores for this wilaya; falls back to the all-Algeria score. null = all of Algeria. */
  wilayaId: number | null;
  categoryIds?: number[];
  /** Winning score ≥ this (0–100). */
  minScore?: number;
  /** Only products whose score rests on real seller orders (`sample_orders > 0`). */
  withSellerData?: boolean;
  /** Name contains (ilike, trigram-index friendly). */
  query?: string;
  sort?: ProductSort;
  limit?: number;
}

/** The score row for a wilaya, or the all-Algeria row when that wilaya has none. */
export function pickScore(scores: ProductScore[], wilayaId: number | null): ProductScore | null {
  return (
    (wilayaId !== null ? scores.find((s) => s.wilaya_id === wilayaId) : undefined) ??
    scores.find((s) => s.wilaya_id === null) ??
    null
  );
}

/** Joins products with their category and wilaya score, then filters and sorts. */
export function shapeProducts(
  products: Product[],
  categories: Category[],
  scores: ProductScore[],
  watched: Set<string>,
  filters: ProductFilters,
): ProductWithScore[] {
  const minScore = filters.minScore ?? 0;
  const shaped = products
    .filter((p) => p.status === "active")
    .filter((p) => !filters.categoryIds?.length || filters.categoryIds.includes(p.category_id ?? -1))
    .filter(
      (p) => !filters.query || p.name.toLowerCase().includes(filters.query.trim().toLowerCase()),
    )
    .map<ProductWithScore>((p) => ({
      ...p,
      category: categories.find((c) => c.id === p.category_id) ?? null,
      score: pickScore(
        scores.filter((s) => s.product_id === p.id),
        filters.wilayaId,
      ),
      watched: watched.has(p.id),
    }))
    .filter((p) => (p.score?.winning_score ?? 0) >= minScore)
    .filter((p) => !filters.withSellerData || (p.score?.sample_orders ?? 0) > 0);

  const by = filters.sort ?? "score";
  const key = (p: ProductWithScore): number => {
    if (by === "delivered") return p.score?.delivered_rate ?? -1;
    if (by === "demand") return p.score?.demand_score ?? -1;
    if (by === "newest") return Date.parse(p.created_at);
    return p.score?.winning_score ?? -1;
  };
  shaped.sort((a, b) => key(b) - key(a));
  return filters.limit ? shaped.slice(0, filters.limit) : shaped;
}

type ProductJoin = Product & { category: Category | null; product_scores: ProductScore[] };

async function watchedIds(): Promise<Set<string>> {
  const result = await sb().from("watchlist").select("product_id");
  return new Set(rows<{ product_id: string }[]>(result).map((w) => w.product_id));
}

function scoreFilter(wilayaId: number | null): string {
  return wilayaId === null ? "wilaya_id.is.null" : `wilaya_id.eq.${wilayaId},wilaya_id.is.null`;
}

export async function getProducts(filters: ProductFilters): Promise<ProductWithScore[]> {
  if (isDemoMode) {
    return demoRead((db) =>
      shapeProducts(
        db.products,
        db.categories,
        db.product_scores,
        new Set(db.watchlist.map((w) => w.product_id)),
        filters,
      ),
    );
  }

  let query = sb()
    .from("products")
    .select("*, category:categories(*), product_scores(*)")
    .eq("status", "active")
    .or(scoreFilter(filters.wilayaId), { referencedTable: "product_scores" })
    .limit(500);
  if (filters.categoryIds?.length) query = query.in("category_id", filters.categoryIds);
  if (filters.query?.trim()) query = query.ilike("name", likePattern(filters.query.trim()));

  const [joined, watched] = await Promise.all([query, watchedIds()]);
  const list = rows<ProductJoin[]>(joined);
  return shapeProducts(
    list,
    list.flatMap((p) => (p.category ? [p.category] : [])),
    list.flatMap((p) => p.product_scores),
    watched,
    { ...filters, query: undefined }, // already filtered in SQL
  );
}

/** One product with its score for the wilaya. */
export async function getProduct(id: string, wilayaId: number | null): Promise<ProductWithScore> {
  if (isDemoMode) {
    const [product] = await demoRead((db) =>
      shapeProducts(
        db.products.filter((p) => p.id === id),
        db.categories,
        db.product_scores,
        new Set(db.watchlist.map((w) => w.product_id)),
        { wilayaId },
      ),
    );
    if (!product) throw new DataError("Product not found.", "not_found");
    return product;
  }

  const [joined, watched] = await Promise.all([
    sb()
      .from("products")
      .select("*, category:categories(*), product_scores(*)")
      .eq("id", id)
      .or(scoreFilter(wilayaId), { referencedTable: "product_scores" })
      .maybeSingle(),
    watchedIds(),
  ]);
  const p = row<ProductJoin>(joined, "Product");
  return {
    ...p,
    category: p.category,
    score: pickScore(p.product_scores, wilayaId),
    watched: watched.has(p.id),
  };
}

/** Every score row of a product: all of Algeria (wilaya_id null) and each wilaya. */
export async function getProductScores(productId: string): Promise<ProductScore[]> {
  if (isDemoMode) {
    return demoRead((db) => db.product_scores.filter((s) => s.product_id === productId));
  }
  return rows<ProductScore[]>(
    await sb().from("product_scores").select("*").eq("product_id", productId),
  );
}

/** Global search in the top bar: products by name. */
export async function searchProductsByName(text: string, limit = 8): Promise<Product[]> {
  const q = text.trim();
  if (q.length < 2) return [];
  if (isDemoMode) {
    return demoRead((db) =>
      db.products
        .filter((p) => p.status === "active" && p.name.toLowerCase().includes(q.toLowerCase()))
        .slice(0, limit),
    );
  }
  return rows<Product[]>(
    await sb()
      .from("products")
      .select("*")
      .eq("status", "active")
      .ilike("name", likePattern(q))
      .order("name")
      .limit(limit),
  );
}

/**
 * The photo hash a product was saved from (via the user's own searches), which keys the
 * store and supplier caches. Null when the product didn't come from one of your searches.
 */
export async function getProductImageHash(productId: string): Promise<string | null> {
  if (isDemoMode) {
    return demoRead(
      (db) =>
        db.searches.find((s) => s.product_id === productId)?.image_hash ??
        demoHashForProduct(productId),
    );
  }
  const result = await sb()
    .from("searches")
    .select("image_hash")
    .eq("product_id", productId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return rows<{ image_hash: string } | null>(result)?.image_hash ?? null;
}

/**
 * Your latest photo search saved as this product (its id lets the page ask the worker
 * for stores and suppliers), and the photo hash that keys those caches. In demo mode,
 * seeded products without a search still have cached results under a demo hash.
 */
export async function getProductSearchRef(
  productId: string,
): Promise<{ searchId: number | null; imageHash: string | null }> {
  if (isDemoMode) {
    return demoRead((db) => {
      const search = [...db.searches]
        .filter((s) => s.product_id === productId)
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0];
      return {
        searchId: search?.id ?? null,
        imageHash: search?.image_hash ?? demoHashForProduct(productId),
      };
    });
  }
  const result = await sb()
    .from("searches")
    .select("id, image_hash")
    .eq("product_id", productId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const search = rows<{ id: number; image_hash: string } | null>(result);
  return { searchId: search?.id ?? null, imageHash: search?.image_hash ?? null };
}

// ---------------------------------------------------------------- Watchlist toggles live here too,
// because the product card's star is the main way in.

export async function setWatched(
  productId: string,
  watched: boolean,
  wilayaId: number | null,
): Promise<void> {
  if (isDemoMode) {
    await demoWrite((db) => {
      db.watchlist = db.watchlist.filter((w) => w.product_id !== productId);
      if (watched) {
        db.watchlist.push({
          user_id: db.profile.id,
          product_id: productId,
          wilaya_id: wilayaId,
          notify: true,
          created_at: new Date().toISOString(),
        });
      }
    });
    return;
  }
  const userId = await requireUserId();
  if (watched) {
    rows(
      await sb()
        .from("watchlist")
        .upsert({ user_id: userId, product_id: productId, wilaya_id: wilayaId }),
    );
  } else {
    rows(await sb().from("watchlist").delete().eq("product_id", productId));
  }
}
