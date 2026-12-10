"use client";

import { useParams } from "next/navigation";
import { ChatPage } from "@/components/app/partners/ChatPage";

export default function PartnerChatPage() {
  const { id } = useParams<{ id: string }>();
  return <ChatPage id={Number(id)} />;
}
