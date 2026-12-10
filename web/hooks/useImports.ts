"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createImportRequest,
  getImportRequests,
  updateImportRequest,
  type NewImportRequest,
} from "@/lib/data/imports";
import type { ImportStatus } from "@/lib/types";
import { qk } from "./queryKeys";

export function useImportRequests() {
  return useQuery({ queryKey: qk.importRequests, queryFn: getImportRequests });
}

export function useCreateImportRequest() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: NewImportRequest) => createImportRequest(input),
    onSuccess: () => client.invalidateQueries({ queryKey: qk.importRequests }),
  });
}

export function useUpdateImportRequest() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: number; status?: ImportStatus; partner_ref?: string | null }) =>
      updateImportRequest(input.id, { status: input.status, partner_ref: input.partner_ref }),
    onSettled: () => client.invalidateQueries({ queryKey: qk.importRequests }),
  });
}
