"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { getProductSuppliers, keepSupplier, type KeepSupplierInput } from "@/lib/data/sourcing";
import {
  createSearch,
  deleteSearch,
  getIndexedFrameCount,
  getSearch,
  getSearches,
  getSearchResults,
} from "@/lib/data/searches";
import { getStoreResults, getSupplierOfferDetails, getSupplierOffers } from "@/lib/data/sourcing";
import { subscribeToSearch } from "@/lib/data/realtime";
import {
  findStores,
  findSuppliers,
  loadSupplierDetails,
  resumeDemoSearch,
  saveProductFromSearch,
  startSearch,
  WorkerError,
} from "@/lib/data/worker";
import { prepareSearchImage } from "@/lib/image";
import type { Search, SourceFilter, SupplierSite } from "@/lib/types";
import { qk } from "./queryKeys";

export function useSearches() {
  return useQuery({ queryKey: qk.searches, queryFn: () => getSearches() });
}

/**
 * One search, kept live: a Realtime subscription writes status changes into the cache,
 * and the results are fetched again when it flips to done.
 */
export function useSearch(id: number) {
  const client = useQueryClient();
  const query = useQuery({ queryKey: qk.search(id), queryFn: () => getSearch(id), retry: 0 });

  useEffect(() => {
    if (!Number.isFinite(id)) return;
    const unsubscribe = subscribeToSearch(id, (search) => {
      client.setQueryData<Search>(qk.search(id), (old) => ({ ...old, ...search }));
    });
    return unsubscribe;
  }, [id, client]);

  // Demo: a reload stops the simulated worker; pick it up again.
  const status = query.data?.status;
  useEffect(() => {
    if (status === "queued" || status === "running") resumeDemoSearch(id);
  }, [id, status]);

  // Finished (whether Realtime or a fetch told us): refresh what depends on it. The
  // results query only needs it when we saw the search running (it loads itself otherwise).
  const previous = useRef(status);
  useEffect(() => {
    const before = previous.current;
    previous.current = status;
    if (status !== "done" && status !== "failed") return;
    if (before === "queued" || before === "running") {
      void client.invalidateQueries({ queryKey: qk.searchResults(id) });
    }
    void client.invalidateQueries({ queryKey: qk.searches });
    void client.invalidateQueries({ queryKey: qk.spend });
  }, [id, status, client]);

  return query;
}

export function useSearchResults(id: number, enabled: boolean) {
  return useQuery({
    queryKey: qk.searchResults(id),
    queryFn: () => getSearchResults(id),
    enabled,
  });
}

export function useFrameCount(source: SourceFilter) {
  return useQuery({
    queryKey: qk.frameCount(source),
    queryFn: () => getIndexedFrameCount(source),
    staleTime: 10 * 60_000,
  });
}

/** The whole browser part of a search: compress → hash → upload → insert → ask the worker. */
export function useCreateSearch() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ file, source }: { file: File | Blob; source: SourceFilter }) => {
      const jpeg = await prepareSearchImage(file);
      const search = await createSearch(jpeg, source);
      client.setQueryData(qk.search(search.id), search);
      void client.invalidateQueries({ queryKey: qk.searches });
      try {
        await startSearch(search.id);
      } catch (error) {
        if (error instanceof WorkerError && error.isBudgetReached) {
          // Over budget: the search will never run, so don't leave it in the history.
          await deleteSearch(search.id).catch(() => undefined);
          void client.invalidateQueries({ queryKey: qk.searches });
          throw error;
        }
        // Any other failure: the row stays, and its page offers to run it again.
        throw Object.assign(error as Error, { searchId: search.id });
      }
      return search;
    },
  });
}

/** Restarts the worker for a search that failed or never started. */
export function useRetrySearch(id: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => startSearch(id),
    onSuccess: () => client.invalidateQueries({ queryKey: qk.search(id) }),
  });
}

export function useDeleteSearch() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: deleteSearch,
    onSuccess: (_, id) => {
      client.removeQueries({ queryKey: qk.search(id) });
      void client.invalidateQueries({ queryKey: qk.searches });
    },
  });
}

// ---------------------------------------------------------------- Online stores

export function useStoreResults(imageHash: string | undefined | null, country: string) {
  return useQuery({
    queryKey: qk.storeResults(imageHash ?? "", country),
    queryFn: () => getStoreResults(imageHash as string, country),
    enabled: Boolean(imageHash),
  });
}

export function useFindStores(searchId: number | null, imageHash: string | undefined | null) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (country: string) => findStores(requireSearch(searchId), country),
    onSuccess: (stores, country) => {
      if (imageHash) client.setQueryData(qk.storeResults(imageHash, country), stores);
      void client.invalidateQueries({ queryKey: qk.spend });
    },
  });
}

/** The worker finds stores and suppliers from a search's photo; the panels hide "Find" without one. */
function requireSearch(searchId: number | null): number {
  if (searchId === null) throw new Error("A photo search is needed first.");
  return searchId;
}

// ---------------------------------------------------------------- Suppliers

export function useSupplierOffers(imageHash: string | undefined | null) {
  return useQuery({
    queryKey: qk.supplierOffers(imageHash ?? ""),
    queryFn: () => getSupplierOffers(imageHash as string),
    enabled: Boolean(imageHash),
  });
}

export function useFindSuppliers(searchId: number | null, imageHash: string | undefined | null) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (sites: SupplierSite[]) => findSuppliers(requireSearch(searchId), sites),
    onSuccess: () => {
      if (imageHash) void client.invalidateQueries({ queryKey: qk.supplierOffers(imageHash) });
      void client.invalidateQueries({ queryKey: qk.spend });
    },
  });
}

/** Full details for an offer: the cache first, then the worker (which caches them). */
export function useOfferDetails(productUrl: string | null) {
  const client = useQueryClient();
  return useQuery({
    queryKey: qk.offerDetails(productUrl ?? ""),
    queryFn: async () => {
      const url = productUrl as string;
      const cached = await getSupplierOfferDetails(url);
      if (cached) return cached;
      const loaded = await loadSupplierDetails(url);
      void client.invalidateQueries({ queryKey: qk.spend });
      return loaded;
    },
    enabled: Boolean(productUrl),
    retry: 0,
  });
}

export function useProductSuppliers(productId: string | null | undefined) {
  return useQuery({
    queryKey: qk.productSuppliers(productId ?? ""),
    queryFn: () => getProductSuppliers(productId as string),
    enabled: Boolean(productId),
  });
}

export function useKeepSupplier() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: KeepSupplierInput) => keepSupplier(input),
    onSuccess: (_, input) =>
      client.invalidateQueries({ queryKey: qk.productSuppliers(input.productId) }),
  });
}

// ---------------------------------------------------------------- Save as product

export function useSaveProductFromSearch(searchId: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; category_id: number }) =>
      saveProductFromSearch({ search_id: searchId, ...input }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: qk.search(searchId) });
      void client.invalidateQueries({ queryKey: qk.searches });
      void client.invalidateQueries({ queryKey: qk.productsAll });
    },
  });
}
