import { describe, expect, it } from "vitest";
import { fr } from "@/messages/fr";
import {
  emptyPriceValues,
  emptySupplierValues,
  priceSchema,
  supplierSchema,
  type PriceFormValues,
  type SupplierFormValues,
} from "./supplierSchema";

const v = fr.suppliers.validation;

describe("supplierSchema (local_suppliers)", () => {
  const schema = supplierSchema(v);
  const valid: SupplierFormValues = {
    ...emptySupplierValues(19),
    name: "  Ets Benali ",
    city: "El Eulma",
    phone: "0555 12 34 56",
    category_ids: [1],
  };
  const errorFor = (values: Partial<SupplierFormValues>, field: string) =>
    schema.safeParse({ ...valid, ...values }).error?.issues.find((i) => i.path.join(".") === field)
      ?.message;

  it("trims text and turns empty optional fields into null", () => {
    const out = schema.parse(valid);
    expect(out).toMatchObject({
      name: "Ets Benali",
      wilaya_id: 19,
      city: "El Eulma",
      address: null,
      whatsapp: null,
      notes: null,
      category_ids: [1],
    });
    // verified and added_by are never sent from the form: the data layer sets them.
    expect(out).not.toHaveProperty("verified");
  });

  it("requires a name, a wilaya, a category and a way to reach them", () => {
    expect(errorFor({ name: " a " }, "name")).toBe(v.nameRequired);
    expect(errorFor({ wilaya_id: null }, "wilaya_id")).toBe(v.wilayaRequired);
    expect(errorFor({ category_ids: [] }, "category_ids")).toBe(v.categoryRequired);
    expect(errorFor({ phone: "", whatsapp: "" }, "phone")).toBe(v.contactRequired);
    expect(errorFor({ phone: "", whatsapp: "+213 661 00 00 00" }, "phone")).toBeUndefined();
  });

  it("rejects text that is not a phone number", () => {
    expect(errorFor({ phone: "call me" }, "phone")).toBe(v.phone);
  });
});

describe("priceSchema (local_supplier_prices)", () => {
  const today = "2026-12-10";
  const schema = priceSchema(v, today);
  const valid: PriceFormValues = {
    ...emptyPriceValues(today),
    product_id: "p-1",
    price_da: "1 450",
  };
  const errorFor = (values: Partial<PriceFormValues>, field: string) =>
    schema.safeParse({ ...valid, ...values }).error?.issues.find((i) => i.path.join(".") === field)
      ?.message;

  it("parses numbers typed with spaces; optional ones become null", () => {
    expect(schema.parse(valid)).toEqual({
      product_id: "p-1",
      price_da: 1450,
      moq: null,
      lead_days: null,
      observed_at: today,
    });
  });

  it("mirrors the checks: price ≥ 0 and required, whole numbers, smallint lead time", () => {
    expect(errorFor({ price_da: "" }, "price_da")).toBe(v.priceRequired);
    expect(errorFor({ price_da: "-5" }, "price_da")).toBe(v.notNegative);
    expect(errorFor({ price_da: "12.5" }, "price_da")).toBe(v.wholeNumber);
    expect(errorFor({ price_da: "0" }, "price_da")).toBeUndefined();
    expect(errorFor({ moq: "0" }, "moq")).toBe(v.between(1, 1_000_000));
    expect(errorFor({ lead_days: "400" }, "lead_days")).toBe(v.between(0, 365));
  });

  it("needs a product and a date that isn't in the future", () => {
    expect(errorFor({ product_id: "" }, "product_id")).toBe(v.productRequired);
    expect(errorFor({ observed_at: "2026-12-11" }, "observed_at")).toBe(v.dateFuture);
  });
});
