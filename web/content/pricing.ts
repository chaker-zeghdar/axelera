/**
 * Pricing section copy and plan features, grouped by locale like content/landing.ts.
 * Prices live in lib/pricing.ts so the maths is tested once.
 */
import type { Locale } from "@/lib/i18n";
import type { SectionHead, WaitlistLabels } from "./types";

export interface PlanFeature {
  text: string;
  /** Muted aside after the text, e.g. "(fair use)". */
  detail?: string;
  /** Set in bold. */
  strong?: boolean;
}

export interface PricingContent extends SectionHead {
  billing: { label: string; monthly: string; yearly: string; save: (amount: string) => string };
  free: {
    name: string;
    audience: string;
    price: string;
    period: string;
    cta: string;
    features: PlanFeature[];
  };
  pro: {
    name: string;
    ribbon: string;
    audience: string;
    perMonth: string;
    perYear: string;
    yearlyNote: (perMonth: string) => string;
    betaBadge: string;
    /** Screen-reader text for the struck-through price. */
    priceLabel: (price: string, period: "month" | "year") => string;
    cta: string;
    features: PlanFeature[];
    moreAi: string;
    contact: string;
  };
  featuresLabel: (plan: string) => string;
  notes: string[];
  wholesaler: {
    title: string;
    text: string;
    badge: string;
    cta: string;
    dialogTitle: string;
    dialogText: string;
    close: string;
    /** Overrides on top of `waitlist.form` for the wholesaler list. */
    form: Pick<WaitlistLabels, "submit" | "successTitle" | "successText">;
  };
  waitlist: { title: string; text: string; form: WaitlistLabels };
}

const en: PricingContent = {
  eyebrow: "Pricing",
  title: { text: "Simple pricing, in dinars.", highlight: "dinars" },
  sub: "Start free. Upgrade when AXELERA pays for itself. During the beta, everything is free.",
  billing: {
    label: "Billing period",
    monthly: "Monthly",
    yearly: "Yearly",
    save: (amount) => `Save ${amount}`,
  },
  free: {
    name: "Free",
    audience: "Testing the waters",
    price: "0 DA",
    period: "forever",
    cta: "Start free",
    // TODO: confirm with the team (Free-plan limits are a proposal)
    features: [
      { text: "Winning products list", detail: "(top 10 per category)" },
      { text: "Winning score with breakdown" },
      { text: "Profit calculator in DA" },
      { text: "5 photo searches per month" },
      { text: "10 AI operations per month" },
      { text: "1 watchlist product" },
    ],
  },
  pro: {
    name: "Pro",
    // A design label, not a usage claim.
    ribbon: "Recommended",
    audience: "Sellers who launch products every month",
    perMonth: "/ month",
    perYear: "/ year",
    yearlyNote: (perMonth) => `≈ ${perMonth} per month, billed yearly`,
    betaBadge: "Free during beta",
    priceLabel: (price, period) =>
      `Pro, ${price.replace("DA", "dinars")} per ${period}, free during beta`,
    cta: "Start Pro free",
    features: [
      { text: "Everything in Free" },
      { text: "Full Winning products list, every category and wilaya" },
      { text: "Unlimited photo searches", detail: "(fair use)" },
      { text: "Suppliers: local wholesalers + 1688 / Alibaba / AliExpress" },
      {
        text: "100 AI operations per month",
        detail: "(ad kits in Darija, Arabic, French)",
        strong: true,
      },
      { text: "Saturation and score alerts" },
      { text: "Results tracking (delivered / returned)" },
      { text: "Priority support from the team" },
    ],
    moreAi: "Need more than 100 AI operations?",
    contact: "Contact the team.",
  },
  featuresLabel: (plan) => `What's in ${plan}`,
  notes: [
    "Beta: no payment is taken. We'll tell you before any charge, and you can stay on Free.",
    "Prices in Algerian dinars (DA).",
  ],
  wholesaler: {
    title: "Are you a wholesaler?",
    text: "List your products for free and reach sellers across Algeria. AXELERA earns 5% only on sales completed through the platform.",
    badge: "Coming soon",
    cta: "Join the wholesaler list",
    dialogTitle: "Join the wholesaler list",
    dialogText:
      "The wholesaler marketplace isn't open yet. Leave your contact and we'll reach out before it opens.",
    close: "Close",
    form: {
      submit: "Join the wholesaler list",
      successTitle: "You're on the wholesaler list.",
      successText: "We'll contact you before the marketplace opens.",
    },
  },
  waitlist: {
    title: "Not ready yet?",
    text: "Leave your email and we'll keep you posted.",
    form: {
      email: "Email",
      emailPlaceholder: "you@example.com",
      phone: "Phone",
      phonePlaceholder: "0550 12 34 56",
      optional: "optional",
      wilaya: "Wilaya",
      wilayaPlaceholder: "Select",
      submit: "Keep me posted",
      submitting: "Sending…",
      privacy: "We only use this to contact you about AXELERA. No spam.",
      errors: {
        email: "Enter a valid email address.",
        phone: "Use an Algerian mobile number: 05, 06 or 07 followed by 8 digits.",
        generic: "Something went wrong. Please try again.",
      },
      successTitle: "You're on the list.",
      successText: "We'll write when there's news.",
    },
  },
};

export const pricing: Record<Locale, PricingContent> = { en };

export function getPricing(locale: Locale): PricingContent {
  return pricing[locale];
}
