"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { subscribeToIndexJobs } from "@/lib/data/realtime";
import { getProfileNames } from "@/lib/data/session";
import { getCostsThisMonth, getIndexJobs } from "@/lib/data/usage";
import { createIndexJob, refreshScores } from "@/lib/data/worker";
import { qk } from "./queryKeys";

/** Index jobs, kept live: any Realtime change refetches the list. */
export function useIndexJobs(enabled: boolean) {
  const client = useQueryClient();
  useEffect(() => {
    if (!enabled) return;
    return subscribeToIndexJobs(() => {
      void client.invalidateQueries({ queryKey: qk.indexJobs });
    });
  }, [enabled, client]);
  return useQuery({ queryKey: qk.indexJobs, queryFn: () => getIndexJobs(), enabled });
}

export function useCreateIndexJob() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: createIndexJob,
    onSuccess: () => client.invalidateQueries({ queryKey: qk.indexJobs }),
  });
}

export function useRefreshScores() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => refreshScores(),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: qk.productsAll });
      void client.invalidateQueries({ queryKey: qk.watchlistAll });
    },
  });
}

export function useCostsThisMonth(by: "provider" | "user", enabled: boolean) {
  return useQuery({ queryKey: qk.costs(by), queryFn: () => getCostsThisMonth(by), enabled });
}

export function useProfileNames(ids: string[]) {
  return useQuery({
    queryKey: qk.profileNames(ids),
    queryFn: () => getProfileNames(ids),
    enabled: ids.length > 0,
  });
}
