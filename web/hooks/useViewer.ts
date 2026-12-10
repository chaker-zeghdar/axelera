"use client";

import { useQuery } from "@tanstack/react-query";
import { getViewer } from "@/lib/data/session";
import { qk } from "./queryKeys";

/** The signed-in user and profile (null when signed out). */
export function useViewer() {
  return useQuery({ queryKey: qk.viewer, queryFn: getViewer, staleTime: 5 * 60_000 });
}
