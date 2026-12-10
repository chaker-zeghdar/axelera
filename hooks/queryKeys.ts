import type { ProductFilters } from "@/lib/data/products";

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
};
