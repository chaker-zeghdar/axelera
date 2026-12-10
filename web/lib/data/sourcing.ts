import type { TablesInsert } from "@/lib/database.types";
import type {
  LocalSupplier,
  LocalSupplierPrice,
  LocalSupplierPriceWithSupplier,
  ProductSupplier,
  StoreResult,
  SupplierOffer,
  SupplierOfferDetails,
  SupplierSite,
} from "@/lib/types";
import { demoOfferDetails } from "@/lib/demo/sourcing";
import { demoRead, demoUuid, demoWrite } from "@/lib/demo/store";
import { DataError, isDemoMode, requireUserId, row, rows, sb } from "./core";

// ---------------------------------------------------------------- Caches (written by the worker)

/** Online stores found for a photo (cached Lens results). */
export async function getStoreResults(imageHash: string, country = "dz"): Promise<StoreResult[]> {
  if (isDemoMode) {
    return demoRead((db) =>
      db.store_results
        .filter((s) => s.image_hash === imageHash && s.country === country)
        .sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99)),
    );
  }
  return rows<StoreResult[]>(
    await sb()
      .from("store_results")
      .select("*")
      .eq("image_hash", imageHash)
      .eq("country", country)
      .order("rank"),
  );
}

/** Chinese supplier offers for a photo, optionally for one site. */
export async function getSupplierOffers(
  imageHash: string,
  site?: SupplierSite,
): Promise<SupplierOffer[]> {
  if (isDemoMode) {
    return demoRead((db) =>
      db.supplier_offers
        .filter((o) => o.image_hash === imageHash && (!site || o.site === site))
        .sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99)),
    );
  }
  let query = sb().from("supplier_offers").select("*").eq("image_hash", imageHash).order("rank");
  if (site) query = query.eq("site", site);
  return rows<SupplierOffer[]>(await query);
}

/** Cached full details for an offer, or null if nobody loaded them yet. */
export async function getSupplierOfferDetails(
  productUrl: string,
): Promise<SupplierOfferDetails | null> {
  if (isDemoMode) {
    return demoRead((db) => {
      const offer = db.supplier_offers.find((o) => o.product_url === productUrl);
      return offer ? demoOfferDetails(offer) : null;
    });
  }
  return rows<SupplierOfferDetails | null>(
    await sb().from("supplier_offer_details").select("*").eq("product_url", productUrl).maybeSingle(),
  );
}

// ---------------------------------------------------------------- Local wholesalers

export interface LocalSupplierFilters {
  wilayaId?: number | null;
  categoryId?: number | null;
  /** Admin view: only those waiting for review. */
  pendingOnly?: boolean;
}

/**
 * Without a delete policy on local_suppliers, an admin's "Reject" writes this note
 * (see reviewLocalSupplier); such rows are left out of every list.
 */
export const REJECTED_NOTE = "Rejected by an admin";

/** Verified suppliers plus your own pending ones (RLS decides; admins see all). */
export async function getLocalSuppliers(filters: LocalSupplierFilters = {}): Promise<LocalSupplier[]> {
  if (isDemoMode) {
    return demoRead((db) =>
      db.local_suppliers
        .filter((s) => s.verified || s.added_by === db.profile.id || db.profile.role === "admin")
        .filter((s) => !filters.wilayaId || s.wilaya_id === filters.wilayaId)
        .filter((s) => !filters.categoryId || s.category_ids.includes(filters.categoryId))
        .filter((s) => !filters.pendingOnly || !s.verified)
        .filter((s) => s.notes !== REJECTED_NOTE)
        .sort((a, b) => Number(b.verified) - Number(a.verified) || a.name.localeCompare(b.name)),
    );
  }
  let query = sb().from("local_suppliers").select("*").order("verified", { ascending: false }).order("name");
  if (filters.wilayaId) query = query.eq("wilaya_id", filters.wilayaId);
  if (filters.categoryId) query = query.contains("category_ids", [filters.categoryId]);
  if (filters.pendingOnly) query = query.eq("verified", false);
  return rows<LocalSupplier[]>(await query).filter((s) => s.notes !== REJECTED_NOTE);
}

/** Local prices for a product, each with its supplier, cheapest first. */
export async function getLocalSupplierPrices(
  productId: string,
): Promise<LocalSupplierPriceWithSupplier[]> {
  if (isDemoMode) {
    return demoRead((db) =>
      db.local_supplier_prices
        .filter((p) => p.product_id === productId)
        .flatMap((p) => {
          const supplier = db.local_suppliers.find((s) => s.id === p.local_supplier_id);
          const visible = supplier && (supplier.verified || supplier.added_by === db.profile.id);
          return visible ? [{ ...p, supplier }] : [];
        })
        .sort((a, b) => a.price_da - b.price_da),
    );
  }
  // Inner join: prices of suppliers you can't see (unverified, someone else's) drop out.
  return rows<LocalSupplierPriceWithSupplier[]>(
    await sb()
      .from("local_supplier_prices")
      .select("*, supplier:local_suppliers!inner(*)")
      .eq("product_id", productId)
      .order("price_da"),
  );
}

export type NewLocalSupplier = Omit<
  TablesInsert<"local_suppliers">,
  "id" | "verified" | "added_by" | "created_at" | "updated_at"
>;

/** Adds a supplier for review (`verified = false`, enforced by RLS too). */
export async function addLocalSupplier(input: NewLocalSupplier): Promise<LocalSupplier> {
  if (isDemoMode) {
    return demoWrite((db) => {
      const now = new Date().toISOString();
      const supplier: LocalSupplier = {
        id: demoUuid(),
        name: input.name,
        wilaya_id: input.wilaya_id ?? null,
        city: input.city ?? null,
        address: input.address ?? null,
        phone: input.phone ?? null,
        whatsapp: input.whatsapp ?? null,
        category_ids: input.category_ids ?? [],
        notes: input.notes ?? null,
        verified: false,
        added_by: db.profile.id,
        created_at: now,
        updated_at: now,
      };
      db.local_suppliers.push(supplier);
      return supplier;
    });
  }
  const userId = await requireUserId();
  return row<LocalSupplier>(
    await sb()
      .from("local_suppliers")
      .insert({ ...input, verified: false, added_by: userId })
      .select("*")
      .single(),
  );
}

export type NewLocalPrice = Pick<
  TablesInsert<"local_supplier_prices">,
  "local_supplier_id" | "product_id" | "price_da" | "moq" | "lead_days" | "observed_at"
>;

export async function addLocalSupplierPrice(input: NewLocalPrice): Promise<LocalSupplierPrice> {
  if (input.price_da < 0) throw new DataError("The price can't be negative.");
  if (isDemoMode) {
    return demoWrite((db) => {
      const now = new Date().toISOString();
      const price: LocalSupplierPrice = {
        id: demoUuid(),
        local_supplier_id: input.local_supplier_id,
        product_id: input.product_id,
        price_da: input.price_da,
        moq: input.moq ?? null,
        lead_days: input.lead_days ?? null,
        observed_at: input.observed_at ?? now.slice(0, 10),
        added_by: db.profile.id,
        created_at: now,
      };
      db.local_supplier_prices.push(price);
      return price;
    });
  }
  const userId = await requireUserId();
  return row<LocalSupplierPrice>(
    await sb()
      .from("local_supplier_prices")
      .insert({ ...input, added_by: userId })
      .select("*")
      .single(),
  );
}

/** Admin: approve (verified = true) or reject (delete) a pending supplier. */
export async function reviewLocalSupplier(id: string, approve: boolean): Promise<void> {
  if (isDemoMode) {
    await demoWrite((db) => {
      if (approve) {
        const s = db.local_suppliers.find((x) => x.id === id);
        if (s) s.verified = true;
      } else {
        db.local_suppliers = db.local_suppliers.filter((x) => x.id !== id);
      }
    });
    return;
  }
  if (approve) {
    rows(await sb().from("local_suppliers").update({ verified: true }).eq("id", id));
  } else {
    // The migration has no delete policy on local_suppliers, so rejecting marks it
    // archived in `notes` instead of deleting. TODO: add an admin delete policy.
    rows(
      await sb()
        .from("local_suppliers")
        .update({ notes: REJECTED_NOTE })
        .eq("id", id),
    );
  }
}

// ---------------------------------------------------------------- Your kept suppliers

export async function getProductSuppliers(productId: string): Promise<ProductSupplier[]> {
  if (isDemoMode) {
    return demoRead((db) =>
      db.product_suppliers
        .filter((p) => p.product_id === productId && p.user_id === db.profile.id)
        .sort((a, b) => Number(b.is_preferred) - Number(a.is_preferred)),
    );
  }
  return rows<ProductSupplier[]>(
    await sb()
      .from("product_suppliers")
      .select("*")
      .eq("product_id", productId)
      .order("is_preferred", { ascending: false })
      .order("created_at"),
  );
}

/** A kept supplier with what it points to: a China offer, or a local supplier and its price. */
export interface KeptSupplier extends ProductSupplier {
  offer: SupplierOffer | null;
  local: LocalSupplier | null;
  /** The local supplier's latest price for this product, if any. */
  localPrice: LocalSupplierPrice | null;
}

/** Your kept suppliers for a product, preferred first, with their details. */
export async function getKeptSuppliers(productId: string): Promise<KeptSupplier[]> {
  if (isDemoMode) {
    return demoRead((db) =>
      db.product_suppliers
        .filter((p) => p.product_id === productId && p.user_id === db.profile.id)
        .sort((a, b) => Number(b.is_preferred) - Number(a.is_preferred))
        .map((p) => ({
          ...p,
          offer: db.supplier_offers.find((o) => o.id === p.supplier_offer_id) ?? null,
          local: db.local_suppliers.find((l) => l.id === p.local_supplier_id) ?? null,
          localPrice: latestPrice(
            db.local_supplier_prices.filter(
              (lp) => lp.product_id === productId && lp.local_supplier_id === p.local_supplier_id,
            ),
          ),
        })),
    );
  }
  const kept = rows<(ProductSupplier & { offer: SupplierOffer | null; local: LocalSupplier | null })[]>(
    await sb()
      .from("product_suppliers")
      .select("*, offer:supplier_offers(*), local:local_suppliers(*)")
      .eq("product_id", productId)
      .order("is_preferred", { ascending: false })
      .order("created_at"),
  );
  const localIds = kept.flatMap((k) => (k.local_supplier_id ? [k.local_supplier_id] : []));
  const prices = localIds.length
    ? rows<LocalSupplierPrice[]>(
        await sb()
          .from("local_supplier_prices")
          .select("*")
          .eq("product_id", productId)
          .in("local_supplier_id", localIds),
      )
    : [];
  return kept.map((k) => ({
    ...k,
    localPrice: latestPrice(prices.filter((p) => p.local_supplier_id === k.local_supplier_id)),
  }));
}

function latestPrice(prices: LocalSupplierPrice[]): LocalSupplierPrice | null {
  return [...prices].sort((a, b) => b.observed_at.localeCompare(a.observed_at))[0] ?? null;
}

export type KeepSupplierInput = { productId: string; preferred?: boolean; note?: string } & (
  | { supplierOfferId: number; localSupplierId?: never }
  | { localSupplierId: string; supplierOfferId?: never }
);

/** "Keep this supplier": saves an offer or a local supplier for a product. */
export async function keepSupplier(input: KeepSupplierInput): Promise<ProductSupplier> {
  const values = {
    product_id: input.productId,
    supplier_offer_id: input.supplierOfferId ?? null,
    local_supplier_id: input.localSupplierId ?? null,
    is_preferred: input.preferred ?? false,
    note: input.note ?? null,
  };
  if (isDemoMode) {
    return demoWrite((db) => {
      if (values.is_preferred) {
        for (const p of db.product_suppliers) if (p.product_id === input.productId) p.is_preferred = false;
      }
      const kept: ProductSupplier = {
        id: demoUuid(),
        user_id: db.profile.id,
        created_at: new Date().toISOString(),
        ...values,
      };
      db.product_suppliers.push(kept);
      return kept;
    });
  }
  const userId = await requireUserId();
  if (values.is_preferred) {
    rows(
      await sb()
        .from("product_suppliers")
        .update({ is_preferred: false })
        .eq("product_id", input.productId),
    );
  }
  return row<ProductSupplier>(
    await sb()
      .from("product_suppliers")
      .insert({ ...values, user_id: userId })
      .select("*")
      .single(),
  );
}

export async function setPreferredSupplier(productId: string, productSupplierId: string): Promise<void> {
  if (isDemoMode) {
    await demoWrite((db) => {
      for (const p of db.product_suppliers) {
        if (p.product_id === productId) p.is_preferred = p.id === productSupplierId;
      }
    });
    return;
  }
  rows(await sb().from("product_suppliers").update({ is_preferred: false }).eq("product_id", productId));
  rows(await sb().from("product_suppliers").update({ is_preferred: true }).eq("id", productSupplierId));
}

export async function removeProductSupplier(productSupplierId: string): Promise<void> {
  if (isDemoMode) {
    await demoWrite((db) => {
      db.product_suppliers = db.product_suppliers.filter((p) => p.id !== productSupplierId);
    });
    return;
  }
  rows(await sb().from("product_suppliers").delete().eq("id", productSupplierId));
}
