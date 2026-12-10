import type {
  Frame,
  Search,
  SearchResult,
  SearchResultWithCreative,
  SearchWithCount,
  SourceFilter,
} from "@/lib/types";
import { demoCoverPath, productSeeds } from "@/lib/demo/catalog";
import { demoRead, demoWrite } from "@/lib/demo/store";
import { sha256Hex } from "@/lib/hash";
import { thumbnailDataUrl } from "@/lib/image";
import { demoCreatives } from "./creatives";
import { DataError, isDemoMode, requireUserId, row, rows, sb } from "./core";

/** Your photo searches, newest first, with how many results each found. */
/** How many photo searches you ran since a date (ISO): "Searches this month". */
export async function getSearchCountSince(sinceIso: string): Promise<number> {
  if (isDemoMode) {
    return demoRead(
      (db) => db.searches.filter((s) => Date.parse(s.created_at) >= Date.parse(sinceIso)).length,
    );
  }
  const { count, error } = await sb()
    .from("searches")
    .select("id", { count: "exact", head: true })
    .gte("created_at", sinceIso);
  rows({ data: null, error }); // throws a DataError when the count failed
  return count ?? 0;
}

export async function getSearches(limit = 30): Promise<SearchWithCount[]> {
  if (isDemoMode) {
    return demoRead((db) =>
      [...db.searches]
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
        .slice(0, limit)
        .map((s) => ({
          ...s,
          result_count: db.search_results.filter((r) => r.search_id === s.id).length,
        })),
    );
  }
  const result = await sb()
    .from("searches")
    .select(
      "id, user_id, image_hash, image_path, source_filter, product_id, status, error, created_at, search_results(count)",
    )
    .order("created_at", { ascending: false })
    .limit(limit);
  return rows<(Search & { search_results: { count: number }[] })[]>(result).map(
    ({ search_results, ...s }) => ({ ...s, result_count: search_results[0]?.count ?? 0 }),
  );
}

const SEARCH_COLUMNS =
  "id, user_id, image_hash, image_path, source_filter, product_id, status, error, created_at";

export async function getSearch(id: number): Promise<Search> {
  if (isDemoMode) {
    const search = await demoRead((db) => db.searches.find((s) => s.id === id) ?? null);
    if (!search) throw new DataError("Search not found.", "not_found");
    return search;
  }
  return row<Search>(
    await sb().from("searches").select(SEARCH_COLUMNS).eq("id", id).maybeSingle(),
    "Search",
  );
}

/** Ranked results with the matched creative and its best frame. */
export async function getSearchResults(searchId: number): Promise<SearchResultWithCreative[]> {
  if (isDemoMode) {
    return demoRead((db) =>
      db.search_results
        .filter((r) => r.search_id === searchId)
        .sort((a, b) => a.rank - b.rank)
        .flatMap((r) => {
          const [creative] = demoCreatives(db, [r.item_id]);
          if (!creative) return [];
          const frame = db.frames.find((f) => f.id === r.best_frame_id) ?? null;
          return [{ ...r, creative, frame }];
        }),
    );
  }
  const result = await sb()
    .from("search_results")
    .select(
      "*, creative:items(*, tiktok:tiktok_details(*), meta:meta_ad_details(*), media:ad_media(*)), frame:frames(id, item_id, t_seconds, thumb_path)",
    )
    .eq("search_id", searchId)
    .order("rank");
  return rows<(SearchResult & SearchResultWithCreative)[]>(result).map((r) => ({
    ...r,
    creative: { ...r.creative, media: [...r.creative.media].sort((a, b) => a.position - b.position) },
    frame: r.frame as Frame | null,
  }));
}

export const RESULT_SORTS = ["score", "plays", "days_running"] as const;
export type ResultSort = (typeof RESULT_SORTS)[number];

/**
 * Sorts results for the grid. "plays" only applies to TikTok and "days running" only to
 * Meta ads, so the other source falls to the end (by score) instead of mixing scales.
 */
export function sortResults(
  list: readonly SearchResultWithCreative[],
  sort: ResultSort,
): SearchResultWithCreative[] {
  const key = (r: SearchResultWithCreative): number | null => {
    if (sort === "plays") return r.creative.source === "tiktok" ? r.creative.plays : null;
    if (sort === "days_running") return r.creative.meta?.days_running ?? null;
    return r.score;
  };
  return [...list].sort((a, b) => {
    const ka = key(a);
    const kb = key(b);
    if (ka === null && kb === null) return b.score - a.score;
    if (ka === null) return 1;
    if (kb === null) return -1;
    return kb - ka || b.score - a.score;
  });
}

/** How many frames the index holds for a source ("Matching against N frames"). */
export async function getIndexedFrameCount(source: SourceFilter): Promise<number> {
  if (isDemoMode) {
    return demoRead((db) => {
      const sources = new Map(db.items.map((i) => [i.id, i.source]));
      return db.frames.filter((f) => source === "all" || sources.get(f.item_id) === source).length;
    });
  }
  const query =
    source === "all"
      ? sb().from("frames").select("id", { count: "exact", head: true })
      : sb()
          .from("frames")
          .select("id, items!inner(source)", { count: "exact", head: true })
          .eq("items.source", source);
  const { count, error } = await query;
  if (error) throw new DataError("Could not count the index.");
  return count ?? 0;
}

/**
 * Starts a photo search (workflow §4.1, browser part): hash the JPEG, upload it to
 * `search-uploads/<user>/<sha256>.jpg`, insert the `searches` row. The caller then
 * calls `startSearch(id)` (lib/data/worker.ts) and watches the row with Realtime.
 * `file` should already be compressed to JPEG (≤ 1600 px) by the browser.
 */
export async function createSearch(file: Blob, sourceFilter: SourceFilter): Promise<Search> {
  const imageHash = await sha256Hex(file);

  if (isDemoMode) {
    // The demo can't embed images, so the photo's hash picks which demo product it
    // "matches". The search id encodes that product (see demoProductIndexForSearch).
    const productIndex = parseInt(imageHash.slice(0, 8), 16) % productSeeds.length;
    // A small data URL, not a blob: URL, so the photo survives a reload (sessionStorage).
    const preview = typeof document !== "undefined" ? await thumbnailDataUrl(file) : null;
    return demoWrite((db) => {
      const base = Math.max(...db.searches.map((s) => s.id), 0);
      const id = (Math.floor(base / 100) + 1) * 100 + productIndex;
      const search: Search = {
        id,
        user_id: db.profile.id,
        image_hash: imageHash,
        image_path: preview ?? demoCoverPath(productSeeds[productIndex].slug),
        source_filter: sourceFilter,
        product_id: null,
        status: "queued",
        error: null,
        created_at: new Date().toISOString(),
      };
      db.searches.push(search);
      return search;
    });
  }

  const userId = await requireUserId();
  const imagePath = `${userId}/${imageHash}.jpg`;
  const upload = await sb()
    .storage.from("search-uploads")
    .upload(imagePath, file, { contentType: "image/jpeg", upsert: true });
  if (upload.error) throw new DataError("The photo could not be uploaded. Please try again.");

  return row<Search>(
    await sb()
      .from("searches")
      .insert({
        user_id: userId,
        image_hash: imageHash,
        image_path: imagePath,
        source_filter: sourceFilter,
        status: "queued",
      })
      .select(SEARCH_COLUMNS)
      .single(),
    "Search",
  );
}

export async function deleteSearch(id: number): Promise<void> {
  if (isDemoMode) {
    await demoWrite((db) => {
      db.searches = db.searches.filter((s) => s.id !== id);
      db.search_results = db.search_results.filter((r) => r.search_id !== id);
    });
    return;
  }
  const search = await getSearch(id);
  rows(await sb().from("searches").delete().eq("id", id));
  // The photo may be shared by another search with the same hash; only remove it if not.
  const others = rows<{ id: number }[]>(
    await sb().from("searches").select("id").eq("image_hash", search.image_hash).limit(1),
  );
  if (others.length === 0 && search.image_path) {
    await sb().storage.from("search-uploads").remove([search.image_path]);
  }
}
