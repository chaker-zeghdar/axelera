"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { updateProfile, type ProfileUpdate } from "@/lib/data/session";
import { getApiUsage } from "@/lib/data/usage";
import { qk } from "./queryKeys";

/** Saves profile fields and refreshes everything that reads the profile. */
export function useUpdateProfile() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (changes: ProfileUpdate) => updateProfile(changes),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: qk.viewer });
      void client.invalidateQueries({ queryKey: qk.productsAll });
    },
  });
}

/** Your paid calls this month (for calls by provider) — your own rows even for admins. */
export function useMyUsageThisMonth(userId: string | undefined) {
  return useQuery({
    queryKey: qk.myUsage(userId ?? ""),
    queryFn: () => getApiUsage({ limit: 5000, sinceMonthStart: true, userId }),
    enabled: Boolean(userId),
  });
}

/** Your last 20 paid calls, any month. */
export function useMyRecentCalls(userId: string | undefined) {
  return useQuery({
    queryKey: [...qk.myUsage(userId ?? ""), "recent"],
    queryFn: () => getApiUsage({ limit: 20, userId }),
    enabled: Boolean(userId),
  });
}
