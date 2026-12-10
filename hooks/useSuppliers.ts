"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addLocalSupplier,
  addLocalSupplierPrice,
  getLocalSuppliers,
  reviewLocalSupplier,
  type LocalSupplierFilters,
  type NewLocalPrice,
} from "@/lib/data/sourcing";
import { qk } from "./queryKeys";

/** Verified local suppliers plus your own pending ones (prompt §5.8). */
export function useLocalSuppliers(filters: LocalSupplierFilters = {}, enabled = true) {
  return useQuery({
    queryKey: qk.localSuppliers(filters),
    queryFn: () => getLocalSuppliers(filters),
    enabled,
  });
}

export function useAddLocalSupplier() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: addLocalSupplier,
    onSuccess: () => client.invalidateQueries({ queryKey: qk.localSuppliersAll }),
  });
}

export function useAddLocalPrice() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: NewLocalPrice) => addLocalSupplierPrice(input),
    onSuccess: (_, input) =>
      client.invalidateQueries({ queryKey: qk.localPrices(input.product_id) }),
  });
}

/** Admin: approve or reject a pending supplier. */
export function useReviewSupplier() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; approve: boolean }) =>
      reviewLocalSupplier(input.id, input.approve),
    onSettled: () => {
      void client.invalidateQueries({ queryKey: qk.localSuppliersAll });
      void client.invalidateQueries({ queryKey: ["local-prices"] });
    },
  });
}
