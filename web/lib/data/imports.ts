import type { ImportPartner, ImportRequest, ImportStatus, SupplierOffer, Wilaya } from "@/lib/types";
import { whatsappLink } from "@/lib/whatsapp";
import { isDemoMode, requireUserId, row, rows, sb } from "./core";

/**
 * "Import with our partner" (option 1): the request is saved here, then sent to the
 * importer on WhatsApp with a ready-made message. The seller updates the status.
 */

export interface NewImportRequest {
  offer: SupplierOffer;
  productId: string | null;
  quantity: number;
  color: string;
  wilayaId: number | null;
  notes: string;
}

// Demo mode keeps requests for the tab only.
const demoRequests: ImportRequest[] = [];

export async function createImportRequest(input: NewImportRequest): Promise<ImportRequest> {
  const values = {
    partner: "rabah_sourcing",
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

/** The WhatsApp message to the importer, in French (their site's language), built from the
 * saved request so it can be sent again later. */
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
    req.product_url ? `Lien fournisseur${extra.site ? ` (${extra.site})` : ""} : ${req.product_url}` : null,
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

/** wa.me link with the message, or null when the partner's number is not usable. */
export function importWhatsappUrl(partner: ImportPartner, message: string): string | null {
  const base = whatsappLink(partner.whatsapp);
  return base ? `${base}?text=${encodeURIComponent(message)}` : null;
}
