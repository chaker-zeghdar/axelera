/**
 * Demo sourcing data: online stores (Lens results), Chinese supplier offers with details,
 * and 4 local wholesalers with prices. Every name is marked "Demo" and every link goes to
 * example.com. Phone numbers use the reserved-looking 0000 range, not real lines.
 */
import type {
  LocalSupplier,
  LocalSupplierPrice,
  PriceTier,
  StoreResult,
  SupplierOffer,
  SupplierOfferDetails,
  SupplierSite,
} from "@/lib/types";
import { DEMO_USER_ID, demoProductId, productSeeds } from "./catalog";
import { dateAgo, daysAgo, seeded } from "./time";

/** The photo hash a demo product was saved from (its origin search uses the same hash). */
export const demoHashFor = (slug: string) => `demo-${slug}`;

/** The demo photo hash for a demo product id, or null for other products. */
export function demoHashForProduct(productId: string): string | null {
  const index = productSeeds.findIndex((_, i) => demoProductId(i) === productId);
  return index >= 0 ? demoHashFor(productSeeds[index].slug) : null;
}

// ---------------------------------------------------------------- Online stores

const SHOPS = ["Demo store · Alger", "Demo store · Oran", "Demo marketplace", "Demo shop · Sétif"];

export function demoStoreResultsFor(
  imageHash: string,
  slug: string,
  startId: number,
): StoreResult[] {
  const seed = productSeeds.find((p) => p.slug === slug);
  if (!seed) return [];
  const rand = seeded(slug.length * 97 + startId);
  return SHOPS.map((shop, rank) => {
    const price = Math.round((seed.sellDa * (0.85 + rand() * 0.4)) / 100) * 100;
    return {
      id: startId + rank,
      image_hash: imageHash,
      country: "dz",
      rank: rank + 1,
      title: `${seed.name} – ${["Original", "Promo", "Nouveau", "Qualité"][rank]}`,
      url: `https://example.com/demo/store/${slug}/${rank + 1}`,
      shop,
      shop_icon: null,
      image_url: null,
      price_text: `${price.toLocaleString("fr-DZ")} DA`,
      price_value: price,
      currency: "DZD",
      in_stock: rand() > 0.15,
      fetched_at: daysAgo(2),
    };
  });
}

export const demoStoreResults: StoreResult[] = productSeeds
  .slice(0, 6)
  .flatMap((p, i) => demoStoreResultsFor(demoHashFor(p.slug), p.slug, 1 + i * 10));

// ---------------------------------------------------------------- Supplier offers (China)

const SITES: SupplierSite[] = ["1688", "alibaba", "aliexpress"];
const LOCATIONS = [
  "Yiwu, Zhejiang",
  "Shenzhen, Guangdong",
  "Guangzhou, Guangdong",
  "Ningbo, Zhejiang",
];
const BADGES = ["Verified", "Gold supplier", "Top rated", null];

export function demoSupplierOffersFor(
  imageHash: string,
  slug: string,
  startId: number,
  sites: SupplierSite[] = SITES,
): SupplierOffer[] {
  const seed = productSeeds.find((p) => p.slug === slug);
  if (!seed) return [];
  const rand = seeded(startId * 13 + slug.length);
  const offers: SupplierOffer[] = [];
  let id = startId;
  for (const site of sites) {
    // 1688 is cheapest with high MOQ; AliExpress is retail-ish with MOQ 1.
    const factor = site === "1688" ? 0.7 : site === "alibaba" ? 0.9 : 1.35;
    for (let rank = 1; rank <= 3; rank++) {
      const price = Math.round(seed.buyUsd * factor * (0.9 + rand() * 0.25) * 100) / 100;
      const hasDiscount = site === "aliexpress" && rand() > 0.4;
      offers.push({
        id: id++,
        image_hash: imageHash,
        site,
        rank,
        product_url: `https://example.com/demo/${site}/${slug}-${rank}`,
        title: `${seed.name} (demo listing ${rank})`,
        price_usd: price,
        price_max_usd: site === "aliexpress" ? null : Math.round(price * 1.3 * 100) / 100,
        original_price_usd: hasDiscount ? Math.round(price * 1.6 * 100) / 100 : null,
        discount_pct: hasDiscount ? 38 : null,
        moq: site === "1688" ? 50 + rank * 50 : site === "alibaba" ? 20 * rank : 1,
        sold: Math.round(200 + rand() * 20_000),
        rating: Math.round((4 + rand()) * 10) / 10,
        reviews: Math.round(20 + rand() * 3_000),
        supplier_name: `Demo supplier ${String.fromCharCode(65 + rank)} (${site})`,
        supplier_url: `https://example.com/demo/${site}/supplier-${rank}`,
        supplier_location: LOCATIONS[(rank + startId) % LOCATIONS.length],
        supplier_years: 2 + Math.round(rand() * 10),
        badge: BADGES[(rank + id) % BADGES.length],
        similarity: Math.round((0.93 - rank * 0.07 - rand() * 0.05) * 100) / 100,
        images: null,
        specs: { material: "ABS", color: ["white", "pink", "blue"] },
        extra: null,
        fetched_at: daysAgo(4),
      });
    }
  }
  return offers;
}

export const demoSupplierOffers: SupplierOffer[] = productSeeds.flatMap((p, i) =>
  demoSupplierOffersFor(demoHashFor(p.slug), p.slug, 1 + i * 10),
);

/** Full details for an offer, built from the offer itself (what "Load full details" returns). */
export function demoOfferDetails(offer: SupplierOffer): SupplierOfferDetails {
  const base = offer.price_usd ?? 1;
  const moq = offer.moq ?? 1;
  const tiers: PriceTier[] = [
    { min_qty: moq, max_qty: moq * 4 - 1, price_usd: base },
    { min_qty: moq * 4, max_qty: moq * 20 - 1, price_usd: Math.round(base * 0.9 * 100) / 100 },
    { min_qty: moq * 20, max_qty: null, price_usd: Math.round(base * 0.8 * 100) / 100 },
  ];
  return {
    product_url: offer.product_url,
    site: offer.site,
    title: offer.title,
    images: null,
    video_url: null,
    price_tiers: tiers,
    moq,
    unit: "piece",
    variants: [
      { name: "Colour", options: ["White", "Pink", "Blue"] },
      { name: "Plug", options: ["USB-C", "USB-A"] },
    ],
    sku_count: 6,
    stock: 12_000,
    sold: offer.sold,
    specs: offer.specs,
    shipping: { method: "Air express", days_min: 8, days_max: 15, cost_usd: 4.5 },
    sample: { available: true, price_usd: Math.round(base * 2 * 100) / 100 },
    services: ["Custom logo (MOQ 500)", "Gift box"],
    supplier: {
      name: offer.supplier_name,
      location: offer.supplier_location,
      years: offer.supplier_years,
      response_rate: 0.94,
    },
    reviews: { rating: offer.rating, count: offer.reviews },
    fetched_at: daysAgo(4),
  };
}

// ---------------------------------------------------------------- Local wholesalers

export const demoLocalSuppliers: LocalSupplier[] = [
  {
    id: "00000000-0000-4000-b000-000000000001",
    name: "Demo wholesaler · El Eulma",
    wilaya_id: 19,
    city: "El Eulma",
    address: "Demo address, Dubai market",
    phone: "0000 00 00 01",
    whatsapp: "213000000001",
    category_ids: [1, 2, 5],
    notes: "Illustrative supplier for the demo.",
    verified: true,
    added_by: null,
    created_at: daysAgo(60),
    updated_at: daysAgo(10),
  },
  {
    id: "00000000-0000-4000-b000-000000000002",
    name: "Demo wholesaler · Hamiz",
    wilaya_id: 16,
    city: "Hamiz",
    address: "Demo address",
    phone: "0000 00 00 02",
    whatsapp: "213000000002",
    category_ids: [1, 5],
    notes: null,
    verified: true,
    added_by: null,
    created_at: daysAgo(55),
    updated_at: daysAgo(12),
  },
  {
    id: "00000000-0000-4000-b000-000000000003",
    name: "Demo grossiste · Oran",
    wilaya_id: 31,
    city: "Oran",
    address: null,
    phone: "0000 00 00 03",
    whatsapp: "213000000003",
    category_ids: [2, 4],
    notes: null,
    verified: true,
    added_by: null,
    created_at: daysAgo(40),
    updated_at: daysAgo(9),
  },
  {
    id: "00000000-0000-4000-b000-000000000004",
    name: "Demo supplier · Constantine",
    wilaya_id: 25,
    city: "Constantine",
    address: null,
    phone: "0000 00 00 04",
    whatsapp: null,
    category_ids: [4, 1],
    notes: "Added by you, waiting for review.",
    verified: false,
    added_by: DEMO_USER_ID,
    created_at: daysAgo(6),
    updated_at: daysAgo(6),
  },
];

/** [product index, supplier index, price DA, MOQ, lead days] */
const PRICE_ROWS: [number, number, number, number, number][] = [
  [0, 0, 1650, 20, 2],
  [0, 1, 1800, 10, 1],
  [1, 0, 950, 30, 2],
  [2, 1, 700, 50, 3],
  [3, 2, 420, 50, 2],
  [4, 0, 2300, 10, 3],
  [5, 2, 1400, 20, 4],
  [6, 1, 480, 100, 1],
  [7, 0, 690, 40, 2],
  [9, 3, 2600, 5, 6],
  [11, 3, 1700, 10, 5],
];

export const demoLocalSupplierPrices: LocalSupplierPrice[] = PRICE_ROWS.map(
  ([product, supplier, price, moq, lead], i) => ({
    id: `00000000-0000-4000-c000-${String(i + 1).padStart(12, "0")}`,
    local_supplier_id: demoLocalSuppliers[supplier].id,
    product_id: demoProductId(product),
    price_da: price,
    moq,
    lead_days: lead,
    observed_at: dateAgo(5 + i),
    added_by: null,
    created_at: daysAgo(5 + i),
  }),
);
