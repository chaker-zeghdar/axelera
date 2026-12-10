"use client";

import { useQuery } from "@tanstack/react-query";
import { getSearchCountSince } from "@/lib/data/searches";
import { getWatchlistCount } from "@/lib/data/sellerTools";
import { qk } from "./queryKeys";

/** Overview KPIs that are a plain count. */
export function useWatchlistCount() {
  return useQuery({ queryKey: qk.watchlistCount, queryFn: getWatchlistCount });
}

export function useSearchCountSince(sinceIso: string) {
  return useQuery({
    queryKey: qk.searchCountSince(sinceIso),
    queryFn: () => getSearchCountSince(sinceIso),
  });
}
