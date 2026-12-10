import type { ImportRequest, ImportStatus, SupplierOffer, Wilaya } from "@/lib/types";
import { isDemoMode, requireUserId, row, rows, sb } from "./core";

/**
 * "Import with our partner": the seller picks a China supplier offer and an Algerian import
 * partner; the request is saved here and a chat with the partner starts with a ready-made
 * message (see lib/data/partners.ts). The seller updates the status.
 */

export interface NewImportRequest {
  offer: SupplierOffer;
  productId: string | null;
  partnerId: string;
  partnerName: string;
  quantity: number;
  color: string;
  wilayaId: number | null;
  notes: string;
}

// Demo mode keeps requests for the tab only.
export const demoRequests: ImportRequest[] = [];

export async function createImportRequest(input: NewImportRequest): Promise<ImportRequest> {
  const values = {
    partner: input.partnerName,
    partner_id: input.partnerId,
    supplier_offer_id: input.offer.id,
    product_id: input.productId,
    title: input.offer.title,
    product_url: input.offer.product_url,
    image_url: input.offer.images?.[0] ?? null,
    unit_price_usd: input.offer.price_usd,
    quantity: input.quantity,
    color: input.color.trim() || null,
    wilaya_id: input.wilayaId,
    notes: input.notes.trim() || null,
  };
  if (isDemoMode) {
    const now = new Date().toISOString();
    const req: ImportRequest = {
      ...values,
      id: demoRequests.length + 1,
      user_id: "demo",
      status: "sent",
      partner_ref: null,
      created_at: now,
      updated_at: now,
    };
    demoRequests.unshift(req);
    return req;
  }
  const userId = await requireUserId();
  return row<ImportRequest>(
    await sb()
      .from("import_requests")
      .insert({ ...values, user_id: userId })
      .select("*")
      .single(),
    "Import request",
  );
}

export async function getImportRequests(): Promise<ImportRequest[]> {
  if (isDemoMode) return [...demoRequests];
  return rows<ImportRequest[]>(
    await sb().from("import_requests").select("*").order("created_at", { ascending: false }),
  );
}

export async function updateImportRequest(
  id: number,
  patch: { status?: ImportStatus; partner_ref?: string | null },
): Promise<void> {
  if (isDemoMode) {
    const r = demoRequests.find((x) => x.id === id);
    if (r) Object.assign(r, patch, { updated_at: new Date().toISOString() });
    return;
  }
  rows(await sb().from("import_requests").update(patch).eq("id", id));
}

/** The first chat message to the partner, in French, built from the saved request. */
export function importMessage(
  req: ImportRequest,
  wilaya: Wilaya | null,
  sellerName: string | null,
  extra: { site?: string; moq?: number | null; priceMaxUsd?: number | null } = {},
): string {
  const price =
    req.unit_price_usd != null
      ? `${req.unit_price_usd.toFixed(2)} $${extra.priceMaxUsd ? ` – ${extra.priceMaxUsd.toFixed(2)} $` : ""}`
      : "—";
  const lines = [
    "Bonjour, demande d'importation via AXELERA",
    `Réf. AXELERA : AX-${req.id}`,
    "",
    `Produit : ${req.title ?? "—"}`,
    req.product_url
      ? `Lien fournisseur${extra.site ? ` (${extra.site})` : ""} : ${req.product_url}`
      : null,
    req.image_url ? `Photo : ${req.image_url}` : null,
    `Prix indicatif : ${price}${extra.moq ? ` · MOQ ${extra.moq}` : ""}`,
    `Quantité : ${req.quantity}`,
    req.color ? `Couleur / variante : ${req.color}` : null,
    wilaya ? `Livraison : ${wilaya.name_fr}` : null,
    req.notes ? `Remarques : ${req.notes}` : null,
    sellerName ? `Vendeur : ${sellerName}` : null,
    "",
    "Merci de m'envoyer un devis (produit + frais de service + transport).",
  ];
  return lines.filter((l): l is string => l !== null).join("\n");
}
