import { describe, expect, it } from "vitest";
import type { ImportRequest, Wilaya } from "@/lib/types";
import { importMessage, importWhatsappUrl } from "./imports";

const req: ImportRequest = {
  id: 42,
  user_id: "u",
  partner: "rabah_sourcing",
  supplier_offer_id: 7,
  product_id: null,
  title: "Mini projector HY300",
  product_url: "https://detail.1688.com/offer/1.html",
  image_url: "https://img/1.jpg",
  unit_price_usd: 23.5,
  quantity: 50,
  color: "white",
  wilaya_id: 16,
  notes: null,
  status: "sent",
  partner_ref: null,
  created_at: "2026-12-10T12:00:00Z",
  updated_at: "2026-12-10T12:00:00Z",
};
const alger = { id: 16, name_fr: "Alger" } as Wilaya;

describe("import request message", () => {
  it("has everything the importer needs, in French", () => {
    const text = importMessage(req, alger, "Akram", { site: "1688", moq: 2 });
    expect(text).toContain("Réf. AXELERA : AX-42");
    expect(text).toContain("Produit : Mini projector HY300");
    expect(text).toContain("Lien fournisseur (1688) : https://detail.1688.com/offer/1.html");
    expect(text).toContain("Prix indicatif : 23.50 $ · MOQ 2");
    expect(text).toContain("Quantité : 50");
    expect(text).toContain("Couleur / variante : white");
    expect(text).toContain("Livraison : Alger");
    expect(text).toContain("Vendeur : Akram");
    expect(text).not.toContain("Remarques");
    expect(text).not.toContain("58");
  });

  it("builds a wa.me link with the message", () => {
    const url = importWhatsappUrl(
      { name: "Rabah Sourcing", whatsapp: "+213 500 00 00 00", website: null, placeholder: true },
      "Bonjour\nQuantité : 50",
    );
    expect(url).toBe("https://wa.me/213500000000?text=Bonjour%0AQuantit%C3%A9%20%3A%2050");
  });

  it("gives no link for an unusable number", () => {
    expect(
      importWhatsappUrl({ name: "x", whatsapp: "123", website: null, placeholder: false }, "hi"),
    ).toBeNull();
  });
});
