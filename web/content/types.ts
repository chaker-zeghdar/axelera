/** Types for the landing-page sections. The copy itself lives in `landing.ts`. */

/** Icon names resolved to lucide icons in `components/ui/Icon.tsx`. */
export type IconName =
  | "store"
  | "megaphone"
  | "rocket"
  | "chart"
  | "truck"
  | "target"
  | "sparkles"
  | "languages"
  | "gauge"
  | "map"
  | "bell"
  | "package"
  | "refresh"
  | "calculator"
  | "scale"
  | "help"
  | "check"
  | "zap";

/** A section title where one key word/phrase is set in brand blue, with an optional inline icon tile. */
export interface RichTitle {
  text: string;
  /** Exact substring of `text` to highlight. */
  highlight: string;
  /** Mini icon tile placed just before the highlight. */
  icon?: IconName;
}

export interface SectionHead {
  eyebrow: string;
  title: RichTitle;
  sub: string;
}

export interface MarqueeContent {
  label: string;
  items: string[];
}

export interface FlowStep {
  text: string;
  icon: IconName;
  /** Marks a painful step (refusals, return fees) with a warm accent. */
  warn?: boolean;
}

export interface OldWayContent extends SectionHead {
  old: { label: string; caption: string; steps: FlowStep[]; loop: string };
  next: { label: string; caption: string; steps: FlowStep[] };
  footnote: string;
}

export interface ReceiptLine {
  label: string;
  /** DA, negative for costs. */
  amount: number;
}

export interface HowItWorksContent extends SectionHead {
  stepLabel: string;
  steps: { title: string; text: string }[];
  pick: { nicheLabel: string; niches: string[]; wilayaLabel: string; wilayas: string[] };
  rank: { rows: { name: string; score: number }[] };
  profit: { lines: ReceiptLine[]; totalLabel: string };
  launch: { productLine: string };
}

export interface FeaturesContent extends SectionHead {
  score: {
    title: string;
    text: string;
    product: string;
    meta: string;
    scoreLabel: string;
    score: number;
    breakdown: { label: string; value: number }[];
  };
  map: {
    title: string;
    text: string;
    deliveredLabel: string;
    hint: string;
    wilayas: { name: string; lon: number; lat: number; delivered: number }[];
  };
  saturation: {
    title: string;
    text: string;
    alertTitle: string;
    alertText: string;
    bars: { label: string; pages: number }[];
    pagesLabel: string;
  };
  suppliers: {
    title: string;
    text: string;
    rows: {
      kind: string;
      place: string;
      priceDa: number;
      minQty: number;
      leadTime: string;
    }[];
    priceLabel: string;
    minLabel: string;
    timeLabel: string;
  };
  kit: {
    title: string;
    text: string;
    dropLabel: string;
    detected: string;
    product: string;
  };
  learns: {
    title: string;
    text: string;
    delivered: string;
    returned: string;
    scoreLabel: string;
    startScore: number;
    logged: string;
  };
}

export interface CalculatorField {
  label: string;
  min: number;
  max: number;
  step: number;
  /** Suffix shown next to the number input (e.g. "DA" or "%"). */
  unit: string;
}

export interface CalculatorContent extends SectionHead {
  inputsTitle: string;
  fields: {
    buyPrice: CalculatorField;
    sellPrice: CalculatorField;
    adCost: CalculatorField;
    deliveryFee: CalculatorField;
    refusalRate: CalculatorField;
    returnFee: CalculatorField;
  };
  wilayaLabel: string;
  wilayaNote: string;
  /** Example delivery fees per wilaya, DA. Illustrative, editable by the visitor. */
  wilayaFees: { name: string; fee: number }[];
  outputs: {
    perDelivered: string;
    perDeliveredNote: string;
    per100: string;
    per100Note: string;
    breakEven: string;
    breakEvenNote: string;
  };
  verdicts: { good: string; thin: string; loss: string };
  assumption: string;
  footer: string;
  liveSummary: string;
}

export interface LanguagesContent extends SectionHead {
  tags: {
    label: string;
    hue: "blue" | "navy" | "accent" | "mint" | "amber" | "coral";
    rotate: number;
  }[];
  demo: {
    title: string;
    tabsLabel: string;
    copy: string;
    copied: string;
    copyError: string;
    priceLabel: string;
    wilayasLabel: string;
  };
}

export type CompareValue = "yes" | "no" | "partial";

export interface ComparisonContent extends SectionHead {
  caption: string;
  /** Shown on small screens, where the table scrolls sideways. */
  scrollHint: string;
  featureLabel: string;
  columns: [string, string, string];
  rows: { label: string; values: [CompareValue, CompareValue, CompareValue] }[];
  legend: { yes: string; no: string; partial: string };
  footnote: string;
}

export interface AudienceContent extends SectionHead {
  cards: { title: string; text: string; icon: IconName }[];
  positioning: { label: string; text: string; sub: string };
}

export interface EarlyAccessContent {
  eyebrow: string;
  title: string;
  text: string;
  points: string[];
  card: {
    title: string;
    badge: string;
    checklist: string[];
    email: string;
    emailPlaceholder: string;
    phone: string;
    phonePlaceholder: string;
    optional: string;
    wilaya: string;
    wilayaPlaceholder: string;
    submit: string;
    submitting: string;
    privacy: string;
    errors: { email: string; phone: string; generic: string };
    successTitle: string;
    successText: string;
  };
}

export interface FaqContent extends SectionHead {
  items: { q: string; a: string }[];
}

export interface FinalCtaContent {
  title: string;
  highlight: string;
  sub: string;
  primary: string;
  secondary: string;
}

export interface FooterContent {
  tagline: string;
  columns: { title: string; links: { label: string; href?: string }[] }[];
  soon: string;
  madeIn: string;
  rights: string;
}
