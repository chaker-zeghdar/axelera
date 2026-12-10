"use client";

import { useQuery } from "@tanstack/react-query";
import { getMonthlySpend } from "@/lib/data/usage";
import { qk } from "./queryKeys";

export function useMonthlySpend() {
  return useQuery({ queryKey: qk.spend, queryFn: getMonthlySpend, staleTime: 60_000 });
}
