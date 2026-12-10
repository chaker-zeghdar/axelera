/**
 * Demo creatives index: 30 items (18 TikTok videos, 12 Meta ads) linked to the demo
 * products, with platform details, media and frames. Authors are obviously fake
 * ("demo_…") and links point to example.com, so nothing poses as a real page or ad.
 */
import type { AdMedia, Creative, Frame, Item, MetaAdDetails, TiktokDetails } from "@/lib/types";
import { demoCoverPath, demoProductId, productSeeds } from "./catalog";
import { dateAgo, daysAgo, seeded } from "./time";

const TIKTOK_CAPTIONS = [
  "Hada li kont tsa9si 3lih 😍 livraison toutes les wilayas",
  "Le produit que tout le monde demande cette semaine 🔥",
  "Jarrabtou b rouhi, wallah ykhdem 👌 #dz",
  "Paiement à la livraison partout en Algérie 📦",
  "Promo ghir had simana ⏳",
  "Avant / après, regardez la différence 👀",
];

const META_TITLES = [
  "Livraison partout en Algérie",
  "Paiement à la livraison",
  "Stock limité, commandez vite",
  "Nouveau : qualité garantie",
];

const CTAS = ["Send message", "Shop now", "Learn more", "Order now"];

/** Which product each creative shows: 2–3 per product, 30 in total. */
const PRODUCT_FOR_ITEM = [
  0, 0, 0, 1, 1, 2, 3, 3, 4, 4, 4, 5, 6, 6, 7, 7, 8, 9, 9, 10, 10, 11, 0, 3, 4, 6, 7, 9, 2, 5,
];

export const demoItems: Item[] = [];
export const demoTiktokDetails: TiktokDetails[] = [];
export const demoMetaAdDetails: MetaAdDetails[] = [];
export const demoAdMedia: AdMedia[] = [];
export const demoFrames: Frame[] = [];

function build() {
  const rand = seeded(42);
  let mediaId = 1;
  let frameId = 1;

  PRODUCT_FOR_ITEM.forEach((productIndex, i) => {
    const seed = productSeeds[productIndex];
    const isTiktok = i < 18;
    const id = isTiktok
      ? `74${String(1_000_000_000_000_000 + i * 7919).slice(1)}`
      : `meta_${9_100_000 + i}`;
    const city = ["oran", "setif", "alger", "constantine", "blida", "annaba"][i % 6];
    const author = isTiktok
      ? `demo_shop_${city}`
      : `Demo page · ${city[0].toUpperCase()}${city.slice(1)}`;
    const cover = demoCoverPath(seed.slug);
    const created = daysAgo(2 + Math.round(rand() * 55));

    demoItems.push({
      id,
      source: isTiktok ? "tiktok" : "meta",
      url: `https://example.com/demo/${isTiktok ? "tiktok" : "meta"}/${id}`,
      author,
      text: isTiktok
        ? `${seed.name} · ${TIKTOK_CAPTIONS[i % TIKTOK_CAPTIONS.length]}`
        : `${seed.name} — ${seed.description}`,
      cover_url: null,
      plays: isTiktok ? Math.round(8_000 + rand() * 900_000) : 0,
      created,
      product_id: demoProductId(productIndex),
      index_job_id: isTiktok ? 1 : 2,
      indexed_at: daysAgo(1),
      raw: null,
    });

    if (isTiktok) {
      const plays = demoItems[demoItems.length - 1].plays;
      demoTiktokDetails.push({
        item_id: id,
        video_id: id,
        likes: Math.round(plays * (0.03 + rand() * 0.07)),
        comments: Math.round(plays * (0.001 + rand() * 0.004)),
        shares: Math.round(plays * (0.002 + rand() * 0.01)),
        saves: Math.round(plays * (0.004 + rand() * 0.01)),
        duration_s: 9 + Math.round(rand() * 40),
        hashtags: ["dz", "algerie", seed.slug.split("-")[0], "livraison"],
        music: "Original sound",
        author_name: `Demo shop ${city}`,
        author_fans: Math.round(2_000 + rand() * 120_000),
        author_avatar: null,
      });
      // Three frames per video: cover, middle, end.
      [0, 4.5, 9].forEach((t) => {
        demoFrames.push({ id: frameId++, item_id: id, t_seconds: t, thumb_path: cover });
      });
    } else {
      const days = 3 + Math.round(rand() * 80);
      const active = rand() > 0.25;
      const carousel = i % 5 === 0;
      demoMetaAdDetails.push({
        item_id: id,
        ad_archive_id: id.slice(5),
        is_active: active,
        start_date: dateAgo(days),
        end_date: active ? null : dateAgo(Math.max(0, days - 20)),
        days_running: active ? days : Math.min(days, 20),
        platforms: rand() > 0.4 ? ["facebook", "instagram"] : ["facebook"],
        countries: ["DZ"],
        cta: CTAS[i % CTAS.length],
        title: META_TITLES[i % META_TITLES.length],
        caption: `${seed.name} 🔥 ${META_TITLES[(i + 1) % META_TITLES.length]}. Paiement à la livraison.`,
        link_description: seed.description,
        landing_url: `https://example.com/demo/shop/${seed.slug}`,
        display_format: carousel ? "carousel" : "image",
        page_url: `https://example.com/demo/page/${city}`,
        page_likes: Math.round(1_500 + rand() * 60_000),
        page_avatar: null,
        cards: carousel
          ? [1, 2, 3].map((n) => ({ title: `${seed.name} · ${n}/3`, body: seed.description }))
          : null,
      });
      const kinds: AdMedia["kind"][] = carousel
        ? ["card_image", "card_image", "card_image"]
        : ["image"];
      kinds.forEach((kind, position) => {
        demoAdMedia.push({
          id: mediaId++,
          item_id: id,
          kind,
          original_url: null,
          stored_path: cover,
          bytes: 48_000 + position * 1_000,
          position,
        });
      });
      demoFrames.push({ id: frameId++, item_id: id, t_seconds: null, thumb_path: cover });
    }
  });
}

build();

export function demoCreative(itemId: string): Creative | null {
  const item = demoItems.find((i) => i.id === itemId);
  if (!item) return null;
  return {
    ...item,
    tiktok: demoTiktokDetails.find((d) => d.item_id === itemId) ?? null,
    meta: demoMetaAdDetails.find((d) => d.item_id === itemId) ?? null,
    media: demoAdMedia.filter((m) => m.item_id === itemId).sort((a, b) => a.position - b.position),
  };
}
