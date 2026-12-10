import { describe, expect, it } from "vitest";
import type { ImportRequest, Wilaya } from "@/lib/types";
import { importMessage } from "./imports";

const req: ImportRequest = {
  id: 42,
  user_id: "u",
  partner: "Sahara Cargo Express",
  partner_id: "p1",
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

describe("first chat message to the import partner", () => {
  it("has everything the partner needs, in French", () => {
    const text = importMessage(req, { id: 16, name_fr: "Alger" } as Wilaya, "Akram", {
      site: "1688",
      moq: 2,
    });
    expect(text).toContain("Réf. AXELERA : AX-42");
    expect(text).toContain("Produit : Mini projector HY300");
    expect(text).toContain("Lien fournisseur (1688) : https://detail.1688.com/offer/1.html");
    expect(text).toContain("Prix indicatif : 23.50 $ · MOQ 2");
    expect(text).toContain("Quantité : 50");
    expect(text).toContain("Couleur / variante : white");
    expect(text).toContain("Livraison : Alger");
    expect(text).toContain("Vendeur : Akram");
    expect(text).not.toContain("Remarques");
  });
});
