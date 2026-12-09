/**
 * All landing-page copy lives here, grouped by locale, so it can be translated
 * without touching JSX. Numbers inside product mockups are ILLUSTRATIVE and are
 * always rendered with an "Illustrative" tag.
 */
import type { Locale } from "@/lib/i18n";

export type SectionId = "how-it-works" | "features" | "calculator" | "pricing" | "faq";

export interface NavLink {
  id: SectionId;
  label: string;
}

export interface NavContent {
  homeLabel: string;
  links: NavLink[];
  cta: string;
  openMenu: string;
  closeMenu: string;
  primaryNavLabel: string;
}

export interface HeroTag {
  label: string;
  /** Rotation in degrees (−8 to 10). */
  rotate: number;
  /** Visible on small screens too. Most tags are desktop-only. */
  mobile?: boolean;
}

export interface ProductRow {
  name: string;
  category: string;
  score: number;
  deliveredRate: number;
  profitDa: number;
}

export interface HeroContent {
  eyebrow: string;
  titleLead: string;
  titleTail: string;
  /** The word in `titleTail` that gets the glow underline. */
  highlight: string;
  sub: string;
  brandLine: string;
  primaryCta: string;
  secondaryCta: string;
  tags: HeroTag[];
  illustrative: string;
  dashboard: {
    ariaLabel: string;
    search: string;
    nav: string[];
    heading: string;
    subheading: string;
    filters: string[];
    columns: { product: string; score: string; delivered: string; profit: string };
    rows: ProductRow[];
    chartTitle: string;
    chartDays: string[];
    chartValues: number[];
    wilayaLabel: string;
    wilaya: string;
  };
  satellites: {
    product: { name: string; meta: string; scoreLabel: string; score: number };
    delivered: { label: string; value: number; note: string };
    profit: { label: string; value: string; note: string };
    saturation: { label: string; text: string };
  };
}

export interface LandingContent {
  meta: { title: string; description: string };
  nav: NavContent;
  hero: HeroContent;
}

const en: LandingContent = {
  meta: {
    title: "AXELERA — Sell what gets delivered",
    description:
      "AXELERA ranks products by what Algerian buyers actually accept at the door, shows you where to buy them, and writes your ad in Darija. Intelligence. Accelerated.",
  },
  nav: {
    homeLabel: "AXELERA home",
    links: [
      { id: "how-it-works", label: "How it works" },
      { id: "features", label: "Features" },
      { id: "calculator", label: "Calculator" },
      { id: "pricing", label: "Pricing" },
      { id: "faq", label: "FAQ" },
    ],
    cta: "Get early access",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    primaryNavLabel: "Primary",
  },
  hero: {
    eyebrow: "Built for Algerian online sellers · COD-ready",
    titleLead: "Stop guessing.",
    titleTail: "Sell what gets delivered.",
    highlight: "delivered",
    sub: "AXELERA ranks products by what Algerian buyers actually accept at the door, shows you where to buy them, and writes your ad in Darija.",
    brandLine: "Intelligence. Accelerated.",
    primaryCta: "Find my next winning product",
    secondaryCta: "See how it works",
    tags: [
      { label: "#DeliveredRate", rotate: -8 },
      { label: "#Oran", rotate: 6, mobile: true },
      { label: "#Sétif", rotate: -4 },
      { label: "#Darija", rotate: 9 },
      { label: "#COD", rotate: -6, mobile: true },
      { label: "#WinningScore", rotate: 4 },
      { label: "#Alger", rotate: -7 },
    ],
    illustrative: "Illustrative",
    dashboard: {
      ariaLabel: "Illustrative preview of the AXELERA dashboard",
      search: "Search products or wilayas",
      nav: ["Overview", "Products", "Suppliers", "Ad kit", "Results"],
      heading: "Top picks this week",
      subheading: "Ranked by Winning score · Home & kitchen",
      filters: ["Home & kitchen", "Beauty", "Phone accessories"],
      columns: {
        product: "Product",
        score: "Winning score",
        delivered: "Delivered",
        profit: "Profit/order",
      },
      rows: [
        {
          name: "Portable blender",
          category: "Home & kitchen",
          score: 87,
          deliveredRate: 82,
          profitDa: 640,
        },
        {
          name: "LED vanity mirror",
          category: "Beauty",
          score: 79,
          deliveredRate: 76,
          profitDa: 520,
        },
        {
          name: "Magnetic car mount",
          category: "Phone accessories",
          score: 71,
          deliveredRate: 74,
          profitDa: 310,
        },
        {
          name: "Silicone kitchen set",
          category: "Home & kitchen",
          score: 64,
          deliveredRate: 69,
          profitDa: 280,
        },
      ],
      chartTitle: "Delivered orders",
      chartDays: ["Sa", "Su", "Mo", "Tu", "We", "Th", "Fr"],
      chartValues: [38, 52, 46, 61, 57, 72, 88],
      wilayaLabel: "Wilaya",
      wilaya: "Oran",
    },
    satellites: {
      product: {
        name: "Portable blender",
        meta: "Home & kitchen · Oran",
        scoreLabel: "Winning score",
        score: 87,
      },
      delivered: { label: "Delivered rate", value: 82, note: "accepted and paid at the door" },
      profit: {
        label: "Real profit / order",
        value: "+640 DA",
        note: "after delivery and returns",
      },
      saturation: { label: "Saturation alert", text: "38 pages selling in Oran — try Sétif" },
    },
  },
};

export const landing: Record<Locale, LandingContent> = { en };

export function getLanding(locale: Locale): LandingContent {
  return landing[locale];
}
