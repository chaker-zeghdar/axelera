/**
 * All landing-page copy lives here, grouped by locale, so it can be translated
 * without touching JSX. Numbers inside product mockups are ILLUSTRATIVE and are
 * always rendered with an "Illustrative" tag.
 */
import type { Locale } from "@/lib/i18n";
import type {
  AudienceContent,
  CalculatorContent,
  ComparisonContent,
  EarlyAccessContent,
  FaqContent,
  FeaturesContent,
  FinalCtaContent,
  FooterContent,
  HowItWorksContent,
  LanguagesContent,
  MarqueeContent,
  OldWayContent,
} from "./types";

export type * from "./types";

export type SectionId = "how-it-works" | "features" | "calculator" | "pricing" | "faq";

export interface NavLink {
  id: SectionId;
  label: string;
}

export interface NavContent {
  homeLabel: string;
  links: NavLink[];
  signIn: string;
  startFree: string;
  openDashboard: string;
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
  /** Small line under the hero buttons. */
  ctaNote: string;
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
  meta: { title: string; description: string; ogAlt: string; tagline: string };
  skipLink: string;
  illustrative: string;
  nav: NavContent;
  hero: HeroContent;
  marquee: MarqueeContent;
  oldWay: OldWayContent;
  howItWorks: HowItWorksContent;
  features: FeaturesContent;
  calculator: CalculatorContent;
  languages: LanguagesContent;
  comparison: ComparisonContent;
  audience: AudienceContent;
  earlyAccess: EarlyAccessContent;
  faq: FaqContent;
  finalCta: FinalCtaContent;
  footer: FooterContent;
}

const en: LandingContent = {
  meta: {
    title: "AXELERA — Sell what gets delivered",
    description:
      "AXELERA ranks products by what Algerian buyers actually accept at the door, shows you where to buy them, and writes your ad in Darija. Intelligence. Accelerated.",
    ogAlt: "AXELERA — Intelligence. Accelerated.",
    tagline: "Intelligence. Accelerated.",
  },
  skipLink: "Skip to content",
  illustrative: "Illustrative",
  nav: {
    homeLabel: "AXELERA home",
    links: [
      { id: "how-it-works", label: "How it works" },
      { id: "features", label: "Features" },
      { id: "calculator", label: "Calculator" },
      { id: "pricing", label: "Pricing" },
      { id: "faq", label: "FAQ" },
    ],
    signIn: "Sign in",
    startFree: "Start free",
    openDashboard: "Open dashboard",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    primaryNavLabel: "Primary",
  },
  hero: {
    eyebrow: "Built for Algerian online sellers · COD\u2011ready",
    titleLead: "Stop guessing.",
    titleTail: "Sell what gets delivered.",
    highlight: "delivered",
    sub: "AXELERA ranks products by what Algerian buyers actually accept at the door, shows you where to buy them, and writes your ad in Darija.",
    brandLine: "Intelligence. Accelerated.",
    primaryCta: "Start free",
    secondaryCta: "See how it works",
    ctaNote: "Free during the beta · No card needed",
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

  marquee: {
    label: "What AXELERA does",
    items: [
      "Delivered score",
      "Wilaya insights",
      "Real profit in DA",
      "Local suppliers",
      "Darija ad copy",
      "Saturation alerts",
    ],
  },

  oldWay: {
    eyebrow: "The difference",
    title: { text: "The old way vs. the AXELERA way", highlight: "AXELERA way", icon: "zap" },
    sub: "Same hustle, a better starting point.",
    old: {
      label: "The guessing game",
      caption: "How most pages pick products today",
      loop: "…and repeat",
      steps: [
        { text: "Copy a page that looks busy", icon: "store" },
        { text: "Buy stock", icon: "package" },
        { text: "Pay for ads", icon: "megaphone" },
        { text: "Orders come in", icon: "bell" },
        { text: "Parcels refused at the door", icon: "truck", warn: true },
        { text: "Pay delivery and returns", icon: "refresh", warn: true },
      ],
    },
    next: {
      label: "With AXELERA",
      caption: "Start from what gets delivered",
      steps: [
        { text: "Pick your niche and wilaya", icon: "target" },
        { text: "See products ranked by delivered rate", icon: "gauge" },
        { text: "Check real profit before you buy", icon: "calculator" },
        { text: "Launch with an AI ad kit", icon: "sparkles" },
        { text: "Log results, and the score learns", icon: "chart" },
      ],
    },
    footnote:
      "In cash-on-delivery commerce, an order isn't a sale until it's paid at the door. We built AXELERA around that.",
  },

  howItWorks: {
    eyebrow: "How it works",
    title: {
      text: "From guesswork to launch in four steps",
      highlight: "four steps",
      icon: "rocket",
    },
    sub: "One clear next move at every step.",
    stepLabel: "Step",
    steps: [
      { title: "Tell us what you sell.", text: "Pick your category and where you deliver." },
      {
        title: "See what really wins.",
        text: "Products ranked by demand, delivered rate, margin and competition.",
      },
      { title: "Know your real profit.", text: "Before you buy stock, not after the returns." },
      { title: "Launch in minutes.", text: "Your ad, written in the words your buyers use." },
    ],
    pick: {
      nicheLabel: "Niche",
      niches: ["Home & kitchen", "Beauty", "Phone accessories", "Kids", "Sport"],
      wilayaLabel: "You deliver to",
      wilayas: ["Oran", "Alger", "Sétif", "Constantine", "Annaba"],
    },
    rank: {
      rows: [
        { name: "Portable blender", score: 87 },
        { name: "LED vanity mirror", score: 79 },
        { name: "Magnetic car mount", score: 71 },
      ],
    },
    profit: {
      lines: [
        { label: "Selling price", amount: 3900 },
        { label: "Buy price", amount: -1900 },
        { label: "Ad cost", amount: -450 },
        { label: "Delivery · Sétif", amount: -450 },
        { label: "Share of returns", amount: -210 },
      ],
      totalLabel: "Real profit / order",
    },
    launch: { productLine: "Portable blender · ready to post" },
  },

  features: {
    eyebrow: "Features",
    title: {
      text: "Everything you need to pick, source and sell",
      highlight: "sell",
      icon: "sparkles",
    },
    sub: "Six tools, one score, built for cash-on-delivery commerce in Algeria.",
    score: {
      title: "Delivered score",
      text: "One Winning score, with the why behind it: demand, delivered rate, margin and competition.",
      product: "Portable blender",
      meta: "Home & kitchen · Oran",
      scoreLabel: "Winning score",
      score: 87,
      breakdown: [
        { label: "Demand", value: 84 },
        { label: "Delivered", value: 82 },
        { label: "Margin", value: 76 },
        { label: "Competition", value: 61 },
      ],
    },
    map: {
      title: "Wilaya insights",
      text: "Delivered rate, delivery price and speed change by wilaya. See where a product really lands.",
      deliveredLabel: "delivered",
      hint: "Hover or focus a wilaya",
      wilayas: [
        { name: "Alger", lon: 3.06, lat: 36.75, delivered: 81 },
        { name: "Oran", lon: -0.63, lat: 35.7, delivered: 78 },
        { name: "Constantine", lon: 6.61, lat: 36.36, delivered: 74 },
        { name: "Sétif", lon: 5.41, lat: 36.19, delivered: 83 },
        { name: "Ouargla", lon: 5.33, lat: 31.95, delivered: 66 },
        { name: "Béchar", lon: -2.22, lat: 31.62, delivered: 62 },
      ],
    },
    saturation: {
      title: "Saturation alerts",
      text: "Know when a product is crowded in one wilaya and wide open in another.",
      alertTitle: "Saturation alert",
      alertText: "Too many pages in Oran. Sétif is wide open.",
      bars: [
        { label: "Oran", pages: 38 },
        { label: "Sétif", pages: 6 },
      ],
      pagesLabel: "pages",
    },
    suppliers: {
      title: "Supplier finder",
      text: "Local wholesaler or import: buy price, minimum quantity and delivery time side by side.",
      rows: [
        {
          kind: "Local wholesaler",
          place: "El Eulma",
          priceDa: 1900,
          minQty: 20,
          leadTime: "2–3 days",
        },
        { kind: "Import", place: "Overseas", priceDa: 1350, minQty: 200, leadTime: "4–6 weeks" },
      ],
      priceLabel: "Buy price",
      minLabel: "Min. qty",
      timeLabel: "Delivery",
    },
    kit: {
      title: "Photo → launch kit",
      text: "Drop a product photo. Get the name, a price and ready-to-post ad copy.",
      dropLabel: "product-photo.jpg",
      detected: "Detected",
      product: "Portable blender",
    },
    learns: {
      title: "Learns from every parcel",
      text: "Log outcomes and the score gets smarter for everyone (anonymised).",
      delivered: "Delivered",
      returned: "Returned",
      scoreLabel: "Winning score",
      startScore: 87,
      logged: "Outcome logged",
    },
  },

  calculator: {
    eyebrow: "Calculator",
    title: {
      text: "Know your real profit before you buy stock.",
      highlight: "real profit",
      icon: "calculator",
    },
    sub: "Move the sliders. Everything updates live, with your own numbers.",
    inputsTitle: "Your product",
    fields: {
      buyPrice: { label: "Buy price", min: 0, max: 8000, step: 50, unit: "DA" },
      sellPrice: { label: "Selling price", min: 0, max: 12000, step: 50, unit: "DA" },
      adCost: { label: "Ad cost per order", min: 0, max: 2000, step: 10, unit: "DA" },
      deliveryFee: { label: "Delivery fee", min: 0, max: 1500, step: 10, unit: "DA" },
      refusalRate: { label: "Return / refusal rate", min: 0, max: 90, step: 1, unit: "%" },
      returnFee: { label: "Return fee", min: 0, max: 1000, step: 10, unit: "DA" },
    },
    wilayaLabel: "Delivering to",
    wilayaNote: "Example fee, edit it",
    wilayaFees: [
      { name: "Alger", fee: 400 },
      { name: "Oran", fee: 450 },
      { name: "Constantine", fee: 450 },
      { name: "Sétif", fee: 450 },
      { name: "Annaba", fee: 500 },
      { name: "Béjaïa", fee: 500 },
      { name: "Ouargla", fee: 700 },
      { name: "Béchar", fee: 800 },
      { name: "Tamanrasset", fee: 1200 },
    ],
    outputs: {
      perDelivered: "Profit per delivered order",
      perDeliveredNote: "All costs, including refusals, spread over delivered orders",
      per100: "Profit for 100 orders",
      per100Note: "After refusals and return fees",
      breakEven: "Break-even refusal rate",
      breakEvenNote: "Above this, the product loses money",
    },
    verdicts: {
      good: "Worth testing",
      thin: "Thin margin",
      loss: "Loses money at this refusal rate",
    },
    assumption:
      "Assumption: refused parcels come back and the stock is resold, so the buy price only counts on delivered units. Ad cost is paid on every order.",
    footer: "This is the calculation AXELERA runs for every product, with real delivery data.",
    liveSummary:
      "Profit for 100 orders: {per100}. Profit per delivered order: {perDelivered}. Break-even refusal rate: {breakEven}. {verdict}.",
  },

  languages: {
    eyebrow: "AI ad kit",
    title: { text: "Darija? Arabic? French? Done for you.", highlight: "Done for you." },
    sub: "Ready-to-post ad copy, a suggested price and target wilayas, in the words your buyers use.",
    tags: [
      { label: "Darija", hue: "blue", rotate: -8 },
      { label: "العربية", hue: "mint", rotate: 6 },
      { label: "Français", hue: "navy", rotate: -4 },
      { label: "Prix suggéré", hue: "amber", rotate: 8 },
      { label: "Wilayas cibles", hue: "accent", rotate: -6 },
      { label: "Hook", hue: "coral", rotate: 10 },
    ],
    demo: {
      title: "Ad copy · Portable blender",
      tabsLabel: "Ad language",
      copy: "Copy",
      copied: "Ad copy copied to clipboard",
      copyError: "Couldn't copy. Select the text and copy it manually.",
      priceLabel: "Suggested price",
      wilayasLabel: "Target wilayas",
    },
  },

  comparison: {
    eyebrow: "Comparison",
    title: { text: "Why AXELERA, not another ad-spy tool", highlight: "AXELERA", icon: "scale" },
    sub: "Ad-spy tools are built for Shopify sellers abroad. We're built for COD in Algeria.",
    caption: "How AXELERA compares with global ad-spy tools and picking by guesswork",
    scrollHint: "Swipe to compare",
    featureLabel: "Feature",
    columns: ["AXELERA", "Global ad-spy tools", "Guesswork & Facebook groups"],
    rows: [
      { label: "Ranks by delivered & paid orders, not likes", values: ["yes", "no", "no"] },
      { label: "Built around cash on delivery", values: ["yes", "no", "partial"] },
      { label: "Per-wilaya insights", values: ["yes", "no", "partial"] },
      { label: "Real profit in DA (delivery + returns)", values: ["yes", "no", "no"] },
      { label: "Local supplier options", values: ["yes", "no", "partial"] },
      { label: "Ad copy in Darija, Arabic, French", values: ["yes", "partial", "no"] },
      { label: "Price in DA, made for small sellers*", values: ["yes", "no", "yes"] },
      { label: "Large ad database", values: ["no", "yes", "no"] },
    ],
    legend: { yes: "Yes", no: "No", partial: "Partial" },
    footnote:
      "* AXELERA is free during the beta. Pricing will be in DA and announced before it applies.",
  },

  audience: {
    eyebrow: "Who it's for",
    title: { text: "Built for sellers who grow with data", highlight: "grow with data" },
    sub: "From a one-person Facebook page to a growth team.",
    positioning: {
      label: "Positioning",
      text: "For sellers who compete on speed, AXELERA turns scattered signals into clear, confident product decisions.",
      sub: "Unlike ad-spy lists and generic dashboards, it predicts, explains and recommends.",
    },
    cards: [
      {
        title: "E-commerce brands and online sellers",
        text: "Test fewer products, win more often.",
        icon: "store",
      },
      {
        title: "Growth and marketing teams",
        text: "Ad copy and targets in minutes.",
        icon: "megaphone",
      },
      {
        title: "Founders who need answers fast",
        text: "One score, one next step.",
        icon: "rocket",
      },
      {
        title: "Analysts who want AI, not spreadsheets",
        text: "The why behind every score.",
        icon: "chart",
      },
    ],
  },

  earlyAccess: {
    eyebrow: "Early access",
    title: "Free while we're in beta.",
    text: "Early sellers get full access and help shape the score. Fair pricing in DA comes later, and you'll hear it first.",
    points: ["No card needed", "Cancel anytime", "Your data stays anonymised"],
    card: {
      title: "Early access",
      badge: "Free in beta",
      checklist: [
        "Winning score",
        "Profit calculator",
        "Supplier finder",
        "AI ad kit in 3 languages",
        "Saturation alerts",
      ],
      email: "Email",
      emailPlaceholder: "you@example.com",
      phone: "Phone",
      phonePlaceholder: "0550 12 34 56",
      optional: "optional",
      wilaya: "Wilaya",
      wilayaPlaceholder: "Select",
      submit: "Join early access",
      submitting: "Joining…",
      privacy: "We only use this to contact you about AXELERA. No spam.",
      errors: {
        email: "Enter a valid email address.",
        phone: "Use an Algerian mobile number: 05, 06 or 07 followed by 8 digits.",
        generic: "Something went wrong. Please try again.",
      },
      successTitle: "You're on the list.",
      successText: "We'll reach out on WhatsApp or email.",
    },
  },

  faq: {
    eyebrow: "FAQ",
    title: { text: "Questions, answered honestly", highlight: "honestly", icon: "help" },
    sub: "Can't find yours? Join early access and ask us directly.",
    items: [
      {
        q: "What is a Winning score?",
        a: "A score from 0 to 100 that combines four signals: demand, delivered rate (orders accepted and paid at the door), margin after delivery and returns, and how many pages already sell the product. Each score comes with the breakdown, so you can see why.",
      },
      {
        q: "Where does the delivery data come from?",
        a: "From sellers' own logged results (delivered or returned) and, where delivery companies allow it, from connected accounts. Those connections are still in progress during the beta. Everything is anonymised and aggregated before it affects a score.",
      },
      {
        q: "Do I need a Shopify store?",
        a: "No. AXELERA is built for sellers on Facebook, Instagram and TikTok, with or without a website.",
      },
      {
        q: "Does it work for my wilaya?",
        a: "You can pick any wilaya. How precise the insights are depends on how much delivery data we have there, and we show that clearly instead of guessing. Coverage grows as more sellers log results.",
      },
      {
        q: "Is my data shared with other sellers?",
        a: "No. Only anonymised, aggregated outcomes feed the shared score. Your products, suppliers and results stay private to your account.",
      },
      {
        q: "Can it guarantee a product will sell?",
        a: "No tool can. AXELERA lowers the risk of a bad pick by showing what gets delivered and what you really earn, before you spend on stock.",
      },
      {
        q: "How much will it cost?",
        a: "It's free during the beta. Pricing isn't decided yet. It will be in DA, made for small sellers, and early users will hear it first.",
      },
      {
        q: "Which languages does the AI write in?",
        a: "Darija, Arabic and French. You can switch languages for the same product and edit the copy before you post it.",
      },
    ],
  },

  finalCta: {
    title: "Your next winning product is already being delivered somewhere. Find it first.",
    highlight: "Find it first.",
    sub: "Join the beta. It's free while we build it with you.",
    primary: "Start free",
    secondary: "See pricing",
  },

  footer: {
    tagline: "AI product intelligence for Algerian online sellers. Intelligence. Accelerated.",
    columns: [
      {
        title: "Product",
        links: [
          { label: "How it works", href: "#how-it-works" },
          { label: "Features", href: "#features" },
          { label: "Calculator", href: "#calculator" },
          { label: "Early access", href: "#pricing" },
        ],
      },
      {
        title: "Company",
        links: [{ label: "About" }, { label: "Contact" }],
      },
      {
        title: "Legal",
        links: [{ label: "Privacy" }, { label: "Terms" }],
      },
    ],
    soon: "Soon",
    madeIn: "Made in Algeria for the GDGC E-commerce Ideathon 2026",
    rights: "© 2026 AXELERA",
  },
};

export const landing: Record<Locale, LandingContent> = { en };

export function getLanding(locale: Locale): LandingContent {
  return landing[locale];
}
