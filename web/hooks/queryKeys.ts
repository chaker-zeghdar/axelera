import type { CreativeSort } from "@/lib/data/creatives";
import type { OutcomeFilters } from "@/lib/data/outcomes";
import type { LocalSupplierFilters } from "@/lib/data/sourcing";
import type { ProductFilters } from "@/lib/data/products";
import type { SourceFilter } from "@/lib/types";

/** One place for React Query keys, so invalidation after a mutation stays consistent. */
export const qk = {
  viewer: ["viewer"] as const,
  wilayas: ["wilayas"] as const,
  categories: ["categories"] as const,
  settings: ["app-settings"] as const,
  products: (filters: ProductFilters) => ["products", filters] as const,
  productsAll: ["products"] as const,
  product: (id: string, wilayaId: number | null) => ["products", "one", id, wilayaId] as const,
  productSearch: (text: string) => ["product-search", text] as const,
  alerts: ["alerts"] as const,
  unreadAlerts: ["alerts", "unread"] as const,
  spend: ["spend"] as const,
  signedUrl: (bucket: string, path: string) => ["signed-url", bucket, path] as const,
  searches: ["searches"] as const,
  search: (id: number) => ["searches", id] as const,
  searchResults: (id: number) => ["search-results", id] as const,
  frameCount: (source: string) => ["frame-count", source] as const,
  storeResults: (hash: string, country: string) => ["store-results", hash, country] as const,
  supplierOffers: (hash: string) => ["supplier-offers", hash] as const,
  offerDetails: (url: string) => ["offer-details", url] as const,
  productScores: (id: string) => ["product-scores", id] as const,
  productCreatives: (id: string, source: SourceFilter, sort: CreativeSort) =>
    ["product-creatives", id, source, sort] as const,
  productSearchRef: (id: string) => ["product-search-ref", id] as const,
  /** Prefix of both kept-supplier queries below, so one invalidation refreshes both. */
  productSuppliers: (id: string) => ["product-suppliers", id] as const,
  keptSuppliers: (id: string) => ["product-suppliers", id, "full"] as const,
  localPrices: (id: string) => ["local-prices", id] as const,
  profitCalcs: (id: string) => ["profit-calcs", id] as const,
  adKits: (id: string) => ["ad-kits", id] as const,
  adKitCosts: (ids: number[]) => ["ad-kit-costs", ids] as const,
  outcomeLogsAll: ["outcome-logs"] as const,
  watchlistCount: ["watchlist", "count"] as const,
  importRequests: ["import-requests"] as const,
  importPartners: ["import-partners"] as const,
  conversations: ["conversations"] as const,
  conversation: (id: number) => ["conversations", id] as const,
  searchCountSince: (iso: string) => ["searches", "count", iso] as const,
  outcomeLogs: (filters: OutcomeFilters) => ["outcome-logs", filters] as const,
  /** Prefix: watching or unwatching anywhere refreshes the list and the count. */
  watchlistAll: ["watchlist"] as const,
  watchlist: (wilayaId: number | null) => ["watchlist", "list", wilayaId] as const,
  localSuppliersAll: ["local-suppliers"] as const,
  localSuppliers: (filters: LocalSupplierFilters) => ["local-suppliers", filters] as const,
  myUsage: (userId: string) => ["api-usage", "mine", userId] as const,
  costs: (by: "provider" | "user") => ["api-usage", "costs", by] as const,
  indexJobs: ["index-jobs"] as const,
  profileNames: (ids: string[]) => ["profile-names", ids] as const,
};
