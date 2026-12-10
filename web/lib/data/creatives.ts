import type {
  AdMedia,
  Creative,
  Item,
  MetaAdDetails,
  SourceFilter,
  TiktokDetails,
} from "@/lib/types";
import { demoRead, type DemoDb } from "@/lib/demo/store";
import { isDemoMode, row, rows, sb } from "./core";

const CREATIVE_SELECT = "*, tiktok:tiktok_details(*), meta:meta_ad_details(*), media:ad_media(*)";

type CreativeJoin = Item & {
  tiktok: TiktokDetails | null;
  meta: MetaAdDetails | null;
  media: AdMedia[];
};

function normalise(c: CreativeJoin): Creative {
  return { ...c, media: [...c.media].sort((a, b) => a.position - b.position) };
}

/** Builds creatives from the demo tables (same shape as the joined select). */
export function demoCreatives(db: DemoDb, ids: string[]): Creative[] {
  return ids.flatMap((id) => {
    const item = db.items.find((i) => i.id === id);
    if (!item) return [];
    return [
      {
        ...item,
        tiktok: db.tiktok_details.find((d) => d.item_id === id) ?? null,
        meta: db.meta_ad_details.find((d) => d.item_id === id) ?? null,
        media: db.ad_media.filter((m) => m.item_id === id).sort((a, b) => a.position - b.position),
      },
    ];
  });
}

export const CREATIVE_SORTS = ["plays", "days_running", "newest"] as const;
export type CreativeSort = (typeof CREATIVE_SORTS)[number];

export function sortCreatives(list: Creative[], sort: CreativeSort): Creative[] {
  const key = (c: Creative) =>
    sort === "plays"
      ? c.plays
      : sort === "days_running"
        ? (c.meta?.days_running ?? -1)
        : Date.parse(c.created ?? c.indexed_at);
  return [...list].sort((a, b) => key(b) - key(a));
}

/** Creatives (TikTok videos, Meta ads) linked to a product. */
export async function getProductCreatives(
  productId: string,
  source: SourceFilter = "all",
  sort: CreativeSort = "plays",
): Promise<Creative[]> {
  if (isDemoMode) {
    return demoRead((db) =>
      sortCreatives(
        demoCreatives(
          db,
          db.items
            .filter((i) => i.product_id === productId && (source === "all" || i.source === source))
            .map((i) => i.id),
        ),
        sort,
      ),
    );
  }
  let query = sb().from("items").select(CREATIVE_SELECT).eq("product_id", productId).limit(100);
  if (source !== "all") query = query.eq("source", source);
  return sortCreatives(rows<CreativeJoin[]>(await query).map(normalise), sort);
}

export async function getCreative(itemId: string): Promise<Creative> {
  if (isDemoMode) {
    const [creative] = await demoRead((db) => demoCreatives(db, [itemId]));
    if (!creative) throw new Error("Creative not found.");
    return creative;
  }
  return normalise(
    row<CreativeJoin>(
      await sb().from("items").select(CREATIVE_SELECT).eq("id", itemId).maybeSingle(),
      "Creative",
    ),
  );
}
