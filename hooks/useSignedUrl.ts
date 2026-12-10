"use client";

import { useQuery } from "@tanstack/react-query";
import { getSignedUrl, SIGNED_URL_TTL_S, type Bucket } from "@/lib/data/storage";
import { qk } from "./queryKeys";

/**
 * A displayable URL for a Storage path. Private buckets get a 1-hour signed URL, cached
 * for 55 minutes so it never expires on screen. `product-images` is public.
 * Returns `{ url: null }` while loading, when the path is null, or on error.
 */
export function useSignedUrl(bucket: Bucket, path: string | null | undefined) {
  const query = useQuery({
    queryKey: qk.signedUrl(bucket, path ?? ""),
    queryFn: () => getSignedUrl(bucket, path as string),
    enabled: Boolean(path),
    staleTime: (SIGNED_URL_TTL_S - 300) * 1000,
    gcTime: SIGNED_URL_TTL_S * 1000,
    retry: 1,
  });
  return { url: query.data ?? null, isLoading: query.isLoading, isError: query.isError };
}
