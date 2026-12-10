"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  getProduct,
  getProducts,
  searchProductsByName,
  type ProductFilters,
} from "@/lib/data/products";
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

/** One product with its score for the selected wilaya. */
export function useProduct(id: string, wilayaId: number | null, enabled = true) {
  return useQuery({
    queryKey: qk.product(id, wilayaId),
    queryFn: () => getProduct(id, wilayaId),
    placeholderData: keepPreviousData,
    enabled,
    retry: 0,
  });
}
