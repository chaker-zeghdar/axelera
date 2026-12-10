"use client";

import { useQuery } from "@tanstack/react-query";
import { getAppSettings, getCategories, getWilayas } from "@/lib/data/reference";
import { qk } from "./queryKeys";

/** Reference data barely changes: cache it for the whole session. */
const forever = { staleTime: Infinity, gcTime: Infinity } as const;

export function useWilayas() {
  return useQuery({ queryKey: qk.wilayas, queryFn: getWilayas, ...forever });
}

export function useCategories() {
  return useQuery({ queryKey: qk.categories, queryFn: getCategories, ...forever });
}

export function useAppSettings() {
  return useQuery({ queryKey: qk.settings, queryFn: getAppSettings, staleTime: 10 * 60_000 });
}
