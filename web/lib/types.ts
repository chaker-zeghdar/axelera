/**
 * Domain types built on `database.types.ts`.
 *
 * The generated DB types say `string` for text columns, even where the migration limits them
 * with CHECK (... in (...)). The unions below mirror those CHECK lists, and the `*Row` types
 * narrow the matching columns. Keep them in step with `supabase/migrations/0001_init.sql`.
 */
import type { Json, Tables } from "./database.types";

// ---------------------------------------------------------------- CHECK-constraint unions

export const LANGUAGES = ["fr", "ar", "en"] as const;
export type Language = (typeof LANGUAGES)[number];

export const ROLES = ["user", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const PLANS = ["beta", "free", "pro", "business"] as const;
export type Plan = (typeof PLANS)[number];

export const SOURCES = ["tiktok", "meta"] as const;
export type Source = (typeof SOURCES)[number];

export const SOURCE_FILTERS = ["all", "tiktok", "meta"] as const;
export type SourceFilter = (typeof SOURCE_FILTERS)[number];

export const JOB_STATUSES = ["queued", "running", "done", "failed"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const SUPPLIER_SITES = ["1688", "alibaba", "aliexpress"] as const;
export type SupplierSite = (typeof SUPPLIER_SITES)[number];

export const MEDIA_KINDS = ["video", "image", "poster", "card_image"] as const;
export type MediaKind = (typeof MEDIA_KINDS)[number];

export const CHANNELS = ["facebook", "instagram", "tiktok", "website", "other"] as const;
export type Channel = (typeof CHANNELS)[number];

export const AD_LANGUAGES = ["darija", "ar", "fr"] as const;
export type AdLanguage = (typeof AD_LANGUAGES)[number];

/** `ad_kits.tone` is free text in the DB; these are the tones the UI offers. */
export const AD_TONES = ["friendly", "urgent", "premium"] as const;
export type AdTone = (typeof AD_TONES)[number];

export const ALERT_KINDS = ["saturation", "score_up", "score_down", "trending", "system"] as const;
export type AlertKind = (typeof ALERT_KINDS)[number];

export const PROVIDERS = ["apify", "jina", "serpapi", "llm"] as const;
export type Provider = (typeof PROVIDERS)[number];

export const PRODUCT_STATUSES = ["active", "archived"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

// ---------------------------------------------------------------- Narrowed rows

type Narrow<Row, Fields> = Omit<Row, keyof Fields> & Fields;

export type Wilaya = Tables<"wilayas">;
export type Category = Tables<"categories">;
export type Profile = Narrow<Tables<"profiles">, { role: Role; plan: Plan; language: Language }>;
export type Product = Narrow<Tables<"products">, { status: ProductStatus }>;
export type IndexJob = Narrow<Tables<"index_jobs">, { source: Source; status: JobStatus }>;
export type Item = Narrow<Tables<"items">, { source: Source }>;
export type TiktokDetails = Tables<"tiktok_details">;
export type MetaAdDetails = Tables<"meta_ad_details">;
export type AdMedia = Narrow<Tables<"ad_media">, { kind: MediaKind }>;
/** Frames without the 1024-d embedding, which the UI never needs. */
export type Frame = Omit<Tables<"frames">, "embedding">;
/** Searches without the embedding. */
export type Search = Narrow<
  Omit<Tables<"searches">, "embedding">,
  { source_filter: SourceFilter; status: JobStatus }
>;
export type SearchResult = Tables<"search_results">;
export type StoreResult = Tables<"store_results">;
export type SupplierOffer = Narrow<Tables<"supplier_offers">, { site: SupplierSite }>;
export type SupplierOfferDetails = Narrow<Tables<"supplier_offer_details">, { site: SupplierSite }>;
export type LocalSupplier = Tables<"local_suppliers">;
export type LocalSupplierPrice = Tables<"local_supplier_prices">;
export type ProductSupplier = Tables<"product_suppliers">;
export type OutcomeLog = Narrow<Tables<"outcome_logs">, { channel: Channel | null }>;
export type ProductScore = Tables<"product_scores">;
export type ProfitCalc = Tables<"profit_calcs">;
export type AdKit = Narrow<Tables<"ad_kits">, { language: AdLanguage }>;
export type WatchlistEntry = Tables<"watchlist">;
export const IMPORT_STATUSES = [
  "sent",
  "quote_received",
  "ordered",
  "delivered",
  "cancelled",
] as const;
export type ImportStatus = (typeof IMPORT_STATUSES)[number];
export type ImportRequest = Narrow<Tables<"import_requests">, { status: ImportStatus }>;
export const TRIP_STATUSES = ["in_china", "heading_to_china"] as const;
export type TripStatus = (typeof TRIP_STATUSES)[number];
export type ImportPartnerRow = Narrow<Tables<"import_partners">, { trip_status: TripStatus }>;
export type PartnerConversation = Tables<"partner_conversations">;
export type ChatSender = "user" | "partner";
export type PartnerMessage = Narrow<Tables<"partner_messages">, { sender: ChatSender }>;
/** A conversation with its partner, its import request and its latest message. */
export type ConversationSummary = PartnerConversation & {
  partner: ImportPartnerRow | null;
  request: ImportRequest | null;
  last: PartnerMessage | null;
};
export type Alert = Narrow<Tables<"alerts">, { kind: AlertKind }>;
export type ApiUsage = Narrow<Tables<"api_usage">, { provider: Provider }>;
export type MonthlySpend = Tables<"monthly_spend">;
export type AppSetting = Tables<"app_settings">;

// ---------------------------------------------------------------- JSON column shapes

/** `product_scores.explanation`, as the score job writes it (workflow §4.4). */
/** A `type` (not an interface) so it is assignable to the `Json` column type. */
export type ScoreExplanation = {
  why: string[];
  next_step: string | null;
  /** Parts missing from this score (re-weighted over the rest). Optional. */
  missing?: string[];
};

/** One row of `supplier_offer_details.price_tiers`. */
export type PriceTier = {
  min_qty: number;
  max_qty: number | null;
  price_usd: number;
};

/** Reads `explanation` defensively: the column is free JSON. */
export function parseExplanation(value: Json | null): ScoreExplanation | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const why = Array.isArray(value.why) ? value.why.filter((w) => typeof w === "string") : [];
  const next = typeof value.next_step === "string" ? value.next_step : null;
  const missing = Array.isArray(value.missing)
    ? value.missing.filter((m): m is string => typeof m === "string")
    : undefined;
  return { why: why as string[], next_step: next, missing };
}

// ---------------------------------------------------------------- Composed shapes for the UI

/** A product with its score for the selected wilaya (or all of Algeria) and its category. */
export interface ProductWithScore extends Product {
  category: Category | null;
  score: ProductScore | null;
  watched: boolean;
}

/** A creative with its platform details, media and (optionally) the best matching frame. */
export interface Creative extends Item {
  tiktok: TiktokDetails | null;
  meta: MetaAdDetails | null;
  media: AdMedia[];
}

export interface SearchResultWithCreative extends SearchResult {
  creative: Creative;
  frame: Frame | null;
}

export interface SearchWithCount extends Search {
  result_count: number;
}

export interface LocalSupplierPriceWithSupplier extends LocalSupplierPrice {
  supplier: LocalSupplier;
}

export interface WatchlistItem extends WatchlistEntry {
  product: ProductWithScore;
}

/** Settings the UI reads from `app_settings`, parsed into typed values. */
export interface AppSettings {
  usdToDzd: number | null;
  scoreWeights: { delivered: number; demand: number; margin: number; competition: number };
  likelyMatchThreshold: number;
  minSellersForStats: number;
}

/** The signed-in user, as the dashboard sees it. */
export interface Viewer {
  id: string;
  email: string | null;
  profile: Profile;
}
