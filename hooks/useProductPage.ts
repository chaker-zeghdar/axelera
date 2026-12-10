"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getProductCreatives, type CreativeSort } from "@/lib/data/creatives";
import { getOutcomeLogs, logOutcome, type OutcomeInput } from "@/lib/data/outcomes";
import { getProductScores, getProductSearchRef, setWatched } from "@/lib/data/products";
import {
  getAdKits,
  getProfitCalcs,
  saveProfitCalc,
  setAdKitFavorite,
  type ProfitCalcInput,
} from "@/lib/data/sellerTools";
import {
  getKeptSuppliers,
  getLocalSupplierPrices,
  keepSupplier,
  removeProductSupplier,
  setPreferredSupplier,
} from "@/lib/data/sourcing";
import { getAdKitCosts } from "@/lib/data/usage";
import { generateAdKit } from "@/lib/data/worker";
import type { AdKit, AdLanguage, AdTone, SourceFilter } from "@/lib/types";
import { qk } from "./queryKeys";

/** Everything the product page (prompt §5.5) reads and writes, one hook per section. */

export function useProductScores(productId: string) {
  return useQuery({
    queryKey: qk.productScores(productId),
    queryFn: () => getProductScores(productId),
  });
}

export function useProductCreatives(productId: string, source: SourceFilter, sort: CreativeSort) {
  return useQuery({
    queryKey: qk.productCreatives(productId, source, sort),
    queryFn: () => getProductCreatives(productId, source, sort),
    placeholderData: keepPreviousData,
  });
}

export function useProductSearchRef(productId: string) {
  return useQuery({
    queryKey: qk.productSearchRef(productId),
    queryFn: () => getProductSearchRef(productId),
  });
}

export function useWatchProduct(productId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { watched: boolean; wilayaId: number | null }) =>
      setWatched(productId, input.watched, input.wilayaId),
    onSuccess: () => client.invalidateQueries({ queryKey: qk.productsAll }),
  });
}

// ---------------------------------------------------------------- Suppliers

export function useKeptSuppliers(productId: string) {
  return useQuery({
    queryKey: qk.keptSuppliers(productId),
    queryFn: () => getKeptSuppliers(productId),
  });
}

export function useLocalPrices(productId: string) {
  return useQuery({
    queryKey: qk.localPrices(productId),
    queryFn: () => getLocalSupplierPrices(productId),
  });
}

/** Keep, prefer or drop a supplier; all refresh the product's kept list (and the search one). */
export function useKeptSupplierActions(productId: string) {
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: qk.productSuppliers(productId) });
  const keepLocal = useMutation({
    mutationFn: (input: { localSupplierId: string; preferred: boolean }) =>
      keepSupplier({
        productId,
        localSupplierId: input.localSupplierId,
        preferred: input.preferred,
      }),
    onSuccess: refresh,
  });
  const prefer = useMutation({
    mutationFn: (productSupplierId: string) => setPreferredSupplier(productId, productSupplierId),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: (productSupplierId: string) => removeProductSupplier(productSupplierId),
    onSuccess: refresh,
  });
  return { keepLocal, prefer, remove };
}

// ---------------------------------------------------------------- Profit

export function useProfitCalcs(productId: string) {
  return useQuery({
    queryKey: qk.profitCalcs(productId),
    queryFn: () => getProfitCalcs(productId),
  });
}

export function useSaveProfitCalc(productId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: ProfitCalcInput) => saveProfitCalc(input),
    onSuccess: () => client.invalidateQueries({ queryKey: qk.profitCalcs(productId) }),
  });
}

// ---------------------------------------------------------------- Ad kit

export function useAdKits(productId: string) {
  return useQuery({
    queryKey: qk.adKits(productId),
    queryFn: () => getAdKits(productId),
  });
}

/** Cost of each kit from api_usage, keyed by kit id. */
export function useAdKitCosts(kits: AdKit[] | undefined) {
  const ids = (kits ?? []).map((k) => k.id);
  return useQuery({
    queryKey: qk.adKitCosts(ids),
    queryFn: () => getAdKitCosts(ids),
    enabled: ids.length > 0,
    placeholderData: keepPreviousData,
  });
}

export function useGenerateAdKit(productId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { language: AdLanguage; tone: AdTone }) =>
      generateAdKit({ product_id: productId, language: input.language, tone: input.tone }),
    onSuccess: (kit) => {
      client.setQueryData<AdKit[]>(qk.adKits(productId), (old) => [kit, ...(old ?? [])]);
      void client.invalidateQueries({ queryKey: qk.spend });
    },
  });
}

export function useAdKitFavorite(productId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: number; favorite: boolean }) =>
      setAdKitFavorite(input.id, input.favorite),
    onMutate: ({ id, favorite }) => {
      client.setQueryData<AdKit[]>(qk.adKits(productId), (old) =>
        old?.map((k) => (k.id === id ? { ...k, is_favorite: favorite } : k)),
      );
    },
    onError: () => client.invalidateQueries({ queryKey: qk.adKits(productId) }),
  });
}

// ---------------------------------------------------------------- Your results

export function useProductOutcomes(productId: string) {
  return useQuery({
    queryKey: qk.outcomeLogs({ productId }),
    queryFn: () => getOutcomeLogs({ productId }),
  });
}

export function useLogOutcome() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: OutcomeInput) => logOutcome(input),
    onSuccess: () => client.invalidateQueries({ queryKey: qk.outcomeLogsAll }),
  });
}
