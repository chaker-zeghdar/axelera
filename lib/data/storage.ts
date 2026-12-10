/**
 * Storage URLs. Private buckets (`thumbs`, `ad-media`, `search-uploads`) need a signed
 * URL (1 hour); `product-images` is public.
 *
 * Demo mode: paths starting with `demo/` are served from `/public/demo/…`, and photos
 * the user just picked are `blob:` URLs, which are used as they are.
 */
import { isDemoMode, sb } from "./core";

export const BUCKETS = ["search-uploads", "thumbs", "ad-media", "product-images"] as const;
export type Bucket = (typeof BUCKETS)[number];

export const SIGNED_URL_TTL_S = 3600;

/** Resolves a demo path to a URL, or null if it isn't one. */
export function demoAssetUrl(path: string): string | null {
  if (path.startsWith("blob:") || path.startsWith("data:")) return path;
  if (path.startsWith("demo/")) return `/${path}`;
  return null;
}

export function getPublicUrl(bucket: Bucket, path: string): string {
  const demo = demoAssetUrl(path);
  if (demo || isDemoMode) return demo ?? `/${path}`;
  return sb().storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

export async function getSignedUrl(bucket: Bucket, path: string): Promise<string> {
  const demo = demoAssetUrl(path);
  if (demo) return demo;
  if (bucket === "product-images") return getPublicUrl(bucket, path);
  if (isDemoMode) return `/${path}`;
  const { data, error } = await sb().storage.from(bucket).createSignedUrl(path, SIGNED_URL_TTL_S);
  if (error || !data) throw new Error("This image is not available.");
  return data.signedUrl;
}
