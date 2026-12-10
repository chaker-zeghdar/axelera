"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getWatchlist, setWatchNotify } from "@/lib/data/sellerTools";
import { qk } from "./queryKeys";

/** Watched products with their score for the wilaya (prompt §5.7). */
export function useWatchlist(wilayaId: number | null, enabled = true) {
  return useQuery({
    queryKey: qk.watchlist(wilayaId),
    queryFn: () => getWatchlist(wilayaId),
    enabled,
  });
}

export function useSetWatchNotify() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { productId: string; notify: boolean }) =>
      setWatchNotify(input.productId, input.notify),
    onSettled: () => client.invalidateQueries({ queryKey: qk.watchlistAll }),
  });
}
