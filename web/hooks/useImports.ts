"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { getImportRequests, updateImportRequest } from "@/lib/data/imports";
import {
  getConversation,
  getConversations,
  getImportPartners,
  getMessages,
  sendMessage,
  startConversation,
  startImportChat,
  subscribeToMessages,
  type StartChatInput,
} from "@/lib/data/partners";
import type { ImportStatus, PartnerMessage } from "@/lib/types";
import { qk } from "./queryKeys";

export function useImportRequests() {
  return useQuery({ queryKey: qk.importRequests, queryFn: getImportRequests });
}

export function useUpdateImportRequest() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: number; status?: ImportStatus; partner_ref?: string | null }) =>
      updateImportRequest(input.id, { status: input.status, partner_ref: input.partner_ref }),
    onSettled: () => {
      void client.invalidateQueries({ queryKey: qk.importRequests });
      void client.invalidateQueries({ queryKey: qk.conversations });
    },
  });
}

export function useImportPartners() {
  return useQuery({
    queryKey: qk.importPartners,
    queryFn: getImportPartners,
    staleTime: 5 * 60_000,
  });
}

export function useStartImportChat() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: StartChatInput) => startImportChat(input),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: qk.importRequests });
      void client.invalidateQueries({ queryKey: qk.conversations });
    },
  });
}

export function useConversations() {
  return useQuery({ queryKey: qk.conversations, queryFn: getConversations });
}

export function useConversation(id: number) {
  return useQuery({ queryKey: qk.conversation(id), queryFn: () => getConversation(id) });
}

/** Messages of a conversation, kept live with Realtime. */
export function useMessages(conversationId: number) {
  const client = useQueryClient();
  const key = [...qk.conversation(conversationId), "messages"] as const;
  const query = useQuery({ queryKey: key, queryFn: () => getMessages(conversationId) });
  useEffect(
    () =>
      subscribeToMessages(conversationId, (m) => {
        client.setQueryData<PartnerMessage[]>(key, (old = []) =>
          old.some((x) => x.id === m.id) ? old : [...old, m],
        );
        void client.invalidateQueries({ queryKey: qk.conversations, exact: true });
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key is derived from conversationId
    [conversationId, client],
  );
  return query;
}

export function useSendMessage(conversationId: number) {
  const client = useQueryClient();
  const key = [...qk.conversation(conversationId), "messages"] as const;
  return useMutation({
    mutationFn: (body: string) => sendMessage(conversationId, body),
    onSuccess: (m) =>
      client.setQueryData<PartnerMessage[]>(key, (old = []) =>
        old.some((x) => x.id === m.id) ? old : [...old, m],
      ),
  });
}

export function useStartConversation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (partnerId: string) => startConversation(partnerId),
    onSuccess: () => void client.invalidateQueries({ queryKey: qk.conversations }),
  });
}
