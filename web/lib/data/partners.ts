import type {
  ConversationSummary,
  ImportPartnerRow,
  ImportRequest,
  PartnerConversation,
  PartnerMessage,
  SupplierOffer,
  Wilaya,
} from "@/lib/types";
import { createImportRequest, demoRequests, importMessage, type NewImportRequest } from "./imports";
import { isDemoMode, requireUserId, row, rows, sb } from "./core";

/** Import partners and the in-app chat with them (migration 0007). */

// ---------------------------------------------------------------- demo mode (tab only)

const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
const demoTime = new Date().toISOString();
const demoPartners: ImportPartnerRow[] = [
  {
    id: "demo-partner-1",
    name: "Sahara Cargo Express",
    city: "Alger",
    wilaya_id: 16,
    description:
      "Achat direct à Guangzhou et Yiwu, contrôle qualité avant envoi, livraison partout en Algérie.",
    price_per_kg_da: 1650,
    trip_status: "in_china",
    next_trip_date: day(8),
    return_date: null,
    transit_days_min: 5,
    transit_days_max: 8,
    min_weight_kg: 1,
    services: ["Achat chez le fournisseur", "Contrôle qualité", "Photos avant envoi", "Livraison 69 wilayas"],
    languages: ["fr", "ar"],
    rating: 4.8,
    orders_done: 312,
    is_demo: true,
    active: true,
    created_at: demoTime,
    updated_at: demoTime,
  },
  {
    id: "demo-partner-2",
    name: "Djazair Import Line",
    city: "Oran",
    wilaya_id: 31,
    description: "Groupage hebdomadaire, idéal pour les petites quantités et les tests de produits.",
    price_per_kg_da: 1890,
    trip_status: "heading_to_china",
    next_trip_date: day(12),
    return_date: day(30),
    transit_days_min: 7,
    transit_days_max: 12,
    min_weight_kg: 0.5,
    services: ["Groupage", "Négociation des prix", "Paiement à la livraison"],
    languages: ["fr", "ar", "en"],
    rating: 4.6,
    orders_done: 187,
    is_demo: true,
    active: true,
    created_at: demoTime,
    updated_at: demoTime,
  },
  {
    id: "demo-partner-3",
    name: "El Eulma China Shuttle",
    city: "Sétif",
    wilaya_id: 19,
    description: "Spécialiste électronique et articles de maison, gros volumes, dédouanement inclus.",
    price_per_kg_da: 1450,
    trip_status: "in_china",
    next_trip_date: day(18),
    return_date: null,
    transit_days_min: 6,
    transit_days_max: 10,
    min_weight_kg: 5,
    services: ["Gros volumes", "Dédouanement inclus", "Stock à El Eulma"],
    languages: ["ar", "fr"],
    rating: 4.7,
    orders_done: 254,
    is_demo: true,
    active: true,
    created_at: demoTime,
    updated_at: demoTime,
  },
];
const demoConversations: PartnerConversation[] = [];
const demoMessages: PartnerMessage[] = [];
const demoListeners = new Set<() => void>();
const demoNotify = () => demoListeners.forEach((f) => f());

/** Same text as the database's demo_partner_reply() trigger. */
function demoReply(p: ImportPartnerRow, ref: string): string {
  const dm = (d: string | null) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : "—");
  const where =
    p.trip_status === "in_china"
      ? `Je suis en Chine en ce moment, mon prochain vol vers l'Algérie est le ${dm(p.next_trip_date)}. `
      : `Je pars en Chine le ${dm(p.next_trip_date)}, retour prévu le ${dm(p.return_date)}. `;
  return (
    `Bonjour, merci pour votre demande${ref ? ` ${ref}` : ""} ! ${where}` +
    `Le transport est à ${p.price_per_kg_da} DA/kg. Je vérifie le prix et le poids avec le fournisseur et je vous envoie le devis complet très vite.`
  );
}

function demoPush(conversationId: number, sender: "user" | "partner", body: string): PartnerMessage {
  const msg: PartnerMessage = {
    id: demoMessages.length + 1,
    conversation_id: conversationId,
    sender,
    body,
    created_at: new Date().toISOString(),
    read_at: null,
  };
  demoMessages.push(msg);
  const conv = demoConversations.find((c) => c.id === conversationId);
  if (conv) conv.last_message_at = msg.created_at;
  demoNotify();
  return msg;
}

// ---------------------------------------------------------------- partners

export async function getImportPartners(): Promise<ImportPartnerRow[]> {
  if (isDemoMode) return demoPartners;
  return rows<ImportPartnerRow[]>(
    await sb().from("import_partners").select("*").eq("active", true).order("next_trip_date"),
  );
}

// ---------------------------------------------------------------- starting a chat

export interface StartChatInput extends NewImportRequest {
  wilaya: Wilaya | null;
  sellerName: string | null;
  site: string;
  offer: SupplierOffer;
}

/** Saves the import request, opens a conversation and sends the ready-made message. */
export async function startImportChat(input: StartChatInput): Promise<number> {
  const req = await createImportRequest(input);
  const body = importMessage(req, input.wilaya, input.sellerName, {
    site: input.site,
    moq: input.offer.moq,
    priceMaxUsd: input.offer.price_max_usd,
  });
  if (isDemoMode) {
    const conv: PartnerConversation = {
      id: demoConversations.length + 1,
      user_id: "demo",
      partner_id: input.partnerId,
      import_request_id: req.id,
      created_at: new Date().toISOString(),
      last_message_at: new Date().toISOString(),
    };
    demoConversations.unshift(conv);
    await sendMessage(conv.id, body);
    return conv.id;
  }
  const userId = await requireUserId();
  const conv = row<PartnerConversation>(
    await sb()
      .from("partner_conversations")
      .insert({ user_id: userId, partner_id: input.partnerId, import_request_id: req.id })
      .select("*")
      .single(),
    "Conversation",
  );
  await sendMessage(conv.id, body);
  return conv.id;
}

/** "Contact" on a partner card: your open general chat with that partner, or a new one. */
export async function startConversation(partnerId: string): Promise<number> {
  if (isDemoMode) {
    const found = demoConversations.find((c) => c.partner_id === partnerId && c.import_request_id === null);
    if (found) return found.id;
    const conv: PartnerConversation = {
      id: demoConversations.length + 1,
      user_id: "demo",
      partner_id: partnerId,
      import_request_id: null,
      created_at: new Date().toISOString(),
      last_message_at: new Date().toISOString(),
    };
    demoConversations.unshift(conv);
    return conv.id;
  }
  const existing = rows<PartnerConversation[]>(
    await sb()
      .from("partner_conversations")
      .select("*")
      .eq("partner_id", partnerId)
      .is("import_request_id", null)
      .limit(1),
  );
  if (existing[0]) return existing[0].id;
  const userId = await requireUserId();
  return row<PartnerConversation>(
    await sb()
      .from("partner_conversations")
      .insert({ user_id: userId, partner_id: partnerId })
      .select("*")
      .single(),
    "Conversation",
  ).id;
}

// ---------------------------------------------------------------- conversations and messages

export async function getConversations(): Promise<ConversationSummary[]> {
  if (isDemoMode) {
    return demoConversations.map((c) => ({
      ...c,
      partner: demoPartners.find((p) => p.id === c.partner_id) ?? null,
      request: demoRequests.find((r) => r.id === c.import_request_id) ?? null,
      last: [...demoMessages].reverse().find((m) => m.conversation_id === c.id) ?? null,
    }));
  }
  type Joined = PartnerConversation & {
    partner: ImportPartnerRow | null;
    request: ImportRequest | null;
    messages: PartnerMessage[];
  };
  const list = rows<Joined[]>(
    await sb()
      .from("partner_conversations")
      .select(
        "*, partner:import_partners(*), request:import_requests(*), messages:partner_messages(*)",
      )
      .order("last_message_at", { ascending: false })
      .order("created_at", { referencedTable: "partner_messages", ascending: false })
      .limit(1, { referencedTable: "partner_messages" }),
  );
  return list.map(({ messages, ...c }) => ({ ...c, last: messages[0] ?? null }));
}

export async function getConversation(id: number): Promise<ConversationSummary> {
  if (isDemoMode) {
    const c = (await getConversations()).find((x) => x.id === id);
    if (!c) throw new Error("Conversation not found.");
    return c;
  }
  type Joined = PartnerConversation & { partner: ImportPartnerRow | null; request: ImportRequest | null };
  const c = row<Joined>(
    await sb()
      .from("partner_conversations")
      .select("*, partner:import_partners(*), request:import_requests(*)")
      .eq("id", id)
      .single(),
    "Conversation",
  );
  return { ...c, last: null };
}

export async function getMessages(conversationId: number): Promise<PartnerMessage[]> {
  if (isDemoMode) return demoMessages.filter((m) => m.conversation_id === conversationId);
  return rows<PartnerMessage[]>(
    await sb()
      .from("partner_messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .order("created_at"),
  );
}

export async function sendMessage(conversationId: number, body: string): Promise<PartnerMessage> {
  const text = body.trim();
  if (!text) throw new Error("Write a message first.");
  if (isDemoMode) {
    const msg = demoPush(conversationId, "user", text);
    const conv = demoConversations.find((c) => c.id === conversationId);
    const partner = demoPartners.find((p) => p.id === conv?.partner_id);
    const answered = demoMessages.some((m) => m.conversation_id === conversationId && m.sender === "partner");
    if (conv && partner && !answered) {
      const ref = conv.import_request_id ? `AX-${conv.import_request_id}` : "";
      setTimeout(() => demoPush(conversationId, "partner", demoReply(partner, ref).replace("  ", " ")), 1500);
    }
    return msg;
  }
  return row<PartnerMessage>(
    await sb()
      .from("partner_messages")
      .insert({ conversation_id: conversationId, sender: "user", body: text })
      .select("*")
      .single(),
    "Message",
  );
}

/** Calls `onInsert` for each new message in the conversation (yours and the partner's). */
export function subscribeToMessages(
  conversationId: number,
  onInsert: (message: PartnerMessage) => void,
): () => void {
  if (isDemoMode) {
    let seen = new Set(demoMessages.map((m) => m.id));
    const listener = () => {
      for (const m of demoMessages) {
        if (m.conversation_id === conversationId && !seen.has(m.id)) onInsert({ ...m });
      }
      seen = new Set(demoMessages.map((m) => m.id));
    };
    demoListeners.add(listener);
    return () => void demoListeners.delete(listener);
  }
  const channel = sb()
    .channel(`chat-${conversationId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "partner_messages",
        filter: `conversation_id=eq.${conversationId}`,
      },
      (payload) => onInsert(payload.new as PartnerMessage),
    )
    .subscribe();
  return () => void sb().removeChannel(channel);
}
