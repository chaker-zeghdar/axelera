"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteOutcome,
  getOutcomeLogs,
  logOutcome,
  updateOutcome,
  type OutcomeFilters,
  type OutcomeInput,
} from "@/lib/data/outcomes";
import { qk } from "./queryKeys";

/** Your logged results (private to you), filtered. */
export function useOutcomeLogs(filters: OutcomeFilters = {}, enabled = true) {
  return useQuery({
    queryKey: qk.outcomeLogs(filters),
    queryFn: () => getOutcomeLogs(filters),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** After any change, every logs list and the products (scores can move) refresh. */
function useRefreshOutcomes() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: qk.outcomeLogsAll });
}

export function useLogOutcome() {
  const refresh = useRefreshOutcomes();
  return useMutation({
    mutationFn: (input: OutcomeInput) => logOutcome(input),
    onSuccess: refresh,
  });
}

export function useUpdateOutcome() {
  const refresh = useRefreshOutcomes();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: OutcomeInput }) => updateOutcome(id, input),
    onSuccess: refresh,
  });
}

export function useDeleteOutcome() {
  const refresh = useRefreshOutcomes();
  return useMutation({ mutationFn: (id: number) => deleteOutcome(id), onSuccess: refresh });
}
