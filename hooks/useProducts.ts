"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getProducts, searchProductsByName, type ProductFilters } from "@/lib/data/products";
import { qk } from "./queryKeys";

export function useProducts(filters: ProductFilters, enabled = true) {
  return useQuery({
    queryKey: qk.products(filters),
    queryFn: () => getProducts(filters),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** Top-bar search: products whose name contains the text (≥ 2 letters). */
export function useProductSearch(text: string) {
  const q = text.trim();
  return useQuery({
    queryKey: qk.productSearch(q.toLowerCase()),
    queryFn: () => searchProductsByName(q),
    enabled: q.length >= 2,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}
