/**
 * Browser side of the worker API. Every call goes through our route handler
 * (`/api/worker/[...path]`), which adds the user's JWT and the shared secret, or returns
 * fixtures in demo mode. Errors arrive as `WorkerError` with the HTTP status, so the UI
 * can react to 402 ("Monthly limit reached") and friends.
 *
 * In demo mode the route handler is stateless, so after a successful call these functions
 * also update the in-browser demo store (the real worker writes to Supabase instead).
 */
import type {
  AdKit,
  IndexJob,
  StoreResult,
  SupplierOffer,
  SupplierOfferDetails,
} from "@/lib/types";
import {
  WORKER_ERROR_MESSAGES,
  type WorkerBody,
  type WorkerErrorBody,
  type WorkerPath,
} from "@/lib/worker/contract";
import { demoApplyNow, demoDb, demoWrite } from "@/lib/demo/store";
import { demoResultsFor } from "@/lib/demo/seller";
import { isDemoMode } from "./core";

export class WorkerError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "WorkerError";
  }

  get isBudgetReached(): boolean {
    return this.status === 402;
  }
}

/**
 * Demo only: `sessionStorage.setItem("axl-demo-simulate", "402")` in the console makes the
 * next worker calls fail with that status, to show the error states (402, 429, 502).
 */
function demoSimulateHeader(): Record<string, string> {
  if (!isDemoMode || typeof window === "undefined") return {};
  const code = window.sessionStorage.getItem("axl-demo-simulate");
  return code ? { "x-demo-simulate": code } : {};
}

async function callWorker<P extends WorkerPath, T>(path: P, body: WorkerBody<P>): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/worker/${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", ...demoSimulateHeader() },
      body: JSON.stringify(body),
    });
  } catch {
    throw new WorkerError(0, "network", "No connection. Check your internet and try again.");
  }
  const json: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const err = (json ?? {}) as Partial<WorkerErrorBody>;
    throw new WorkerError(
      response.status,
      err.error ?? "error",
      err.message ?? WORKER_ERROR_MESSAGES[response.status] ?? "Something went wrong. Please try again.",
    );
  }
  return json as T;
}

// ---------------------------------------------------------------- Photo search

/** Asks the worker to embed and match a search. Results arrive via Realtime. */
export async function startSearch(searchId: number): Promise<{ status: string }> {
  const result = await callWorker<"search", { status: string }>("search", { search_id: searchId });
  if (isDemoMode) {
    markDemoStarted(searchId);
    simulateDemoSearch(searchId);
  }
  return result;
}

/** Demo searches whose simulated worker is running in this tab. */
const demoRunning = new Set<number>();

const STARTED_KEY = "axl-demo-started";
const startedInMemory = new Set<number>();

/** Demo: remembers (for this tab, across reloads) which searches the worker accepted. */
function markDemoStarted(searchId: number): void {
  startedInMemory.add(searchId);
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(STARTED_KEY, JSON.stringify([...demoStartedIds()]));
}

function demoStartedIds(): Set<number> {
  const ids = new Set(startedInMemory);
  if (typeof window !== "undefined") {
    try {
      const stored: unknown = JSON.parse(window.sessionStorage.getItem(STARTED_KEY) ?? "[]");
      if (Array.isArray(stored)) for (const id of stored) if (typeof id === "number") ids.add(id);
    } catch {
      // Ignore a damaged entry: worst case, a reload leaves a search queued.
    }
  }
  return ids;
}

/**
 * Demo only: timers don't survive a reload, so a search page that finds a started search
 * still queued or running restarts the simulation. A search whose start failed (402, 502…)
 * stays queued, as it would with the real worker. No-op in real mode (the worker owns it).
 */
export function resumeDemoSearch(searchId: number): void {
  if (!isDemoMode || demoRunning.has(searchId) || !demoStartedIds().has(searchId)) return;
  const search = demoDb().searches.find((s) => s.id === searchId);
  if (search && (search.status === "queued" || search.status === "running")) {
    simulateDemoSearch(searchId);
  }
}

/** Demo stand-in for the worker: running → done with ranked results, like Realtime would show. */
function simulateDemoSearch(searchId: number): void {
  if (demoRunning.has(searchId)) return;
  demoRunning.add(searchId);
  const set = (status: "running" | "done") =>
    demoApplyNow((db) => {
      const search = db.searches.find((s) => s.id === searchId);
      if (!search) return;
      search.status = status;
      if (status === "done") {
        db.search_results = db.search_results.filter((r) => r.search_id !== searchId);
        db.search_results.push(...demoResultsFor(searchId, search.source_filter));
        db.api_usage.push({
          id: db.api_usage.length + 1,
          user_id: db.profile.id,
          provider: "jina",
          action: "embed",
          units: 1,
          cost_usd: 0.002,
          ref: `search:${searchId}`,
          created_at: new Date().toISOString(),
        });
      }
    });
  setTimeout(() => set("running"), 700);
  setTimeout(() => {
    set("done");
    demoRunning.delete(searchId);
  }, 2600);
}

export async function findStores(searchId: number, country = "dz"): Promise<StoreResult[]> {
  const stores = await callWorker<"stores", StoreResult[]>("stores", { search_id: searchId, country });
  if (isDemoMode) {
    const hash = demoDb().searches.find((s) => s.id === searchId)?.image_hash;
    if (hash) {
      await demoWrite((db) => {
        db.store_results = db.store_results.filter((s) => !(s.image_hash === hash && s.country === country));
        db.store_results.push(...stores.map((s) => ({ ...s, image_hash: hash })));
      });
    }
  }
  return stores;
}

export async function findSuppliers(
  searchId: number,
  sites: WorkerBody<"suppliers">["sites"],
): Promise<SupplierOffer[]> {
  const offers = await callWorker<"suppliers", SupplierOffer[]>("suppliers", { search_id: searchId, sites });
  if (isDemoMode) {
    const hash = demoDb().searches.find((s) => s.id === searchId)?.image_hash;
    if (hash) {
      await demoWrite((db) => {
        db.supplier_offers = db.supplier_offers.filter(
          (o) => !(o.image_hash === hash && sites.includes(o.site)),
        );
        db.supplier_offers.push(...offers.map((o) => ({ ...o, image_hash: hash })));
      });
    }
  }
  return offers;
}

export function loadSupplierDetails(productUrl: string): Promise<SupplierOfferDetails> {
  return callWorker("supplier-details", { product_url: productUrl });
}

/** "Save as product": the worker creates the product and links the matched creatives. */
export async function saveProductFromSearch(
  input: WorkerBody<"products/from-search">,
): Promise<{ product_id: string }> {
  const result = await callWorker<"products/from-search", { product_id: string }>(
    "products/from-search",
    input,
  );
  if (isDemoMode) {
    await demoWrite((db) => {
      const search = db.searches.find((s) => s.id === input.search_id);
      if (search) search.product_id = result.product_id;
    });
  }
  return result;
}

export async function generateAdKit(input: WorkerBody<"ad-kit">): Promise<AdKit> {
  const kit = await callWorker<"ad-kit", AdKit>("ad-kit", input);
  if (isDemoMode) {
    return demoWrite((db) => {
      const saved: AdKit = {
        ...kit,
        id: db.ad_kits.reduce((m, k) => Math.max(m, k.id), 0) + 1,
        user_id: db.profile.id,
      };
      db.ad_kits.push(saved);
      db.api_usage.push({
        id: db.api_usage.length + 1,
        user_id: db.profile.id,
        provider: "llm",
        action: "ad_kit",
        units: 1,
        cost_usd: 0.006,
        ref: `ad_kit:${saved.id}`,
        created_at: saved.created_at,
      });
      return saved;
    });
  }
  return kit;
}

export function refreshScores(productId?: string): Promise<{ updated: number }> {
  return callWorker("scores/refresh", productId ? { product_id: productId } : {});
}

export async function createIndexJob(input: WorkerBody<"index-jobs">): Promise<IndexJob> {
  const job = await callWorker<"index-jobs", IndexJob>("index-jobs", input);
  if (!isDemoMode) return job;

  const saved = await demoWrite((db) => {
    const row: IndexJob = { ...job, id: db.index_jobs.reduce((m, j) => Math.max(m, j.id), 0) + 1, user_id: db.profile.id };
    db.index_jobs.push(row);
    return row;
  });
  // Simulate the worker: queued → running → done, watched by the demo "Realtime".
  setTimeout(
    () =>
      demoApplyNow((db) => {
        const j = db.index_jobs.find((x) => x.id === saved.id);
        if (j) Object.assign(j, { status: "running", started_at: new Date().toISOString() });
      }),
    1500,
  );
  setTimeout(
    () =>
      demoApplyNow((db) => {
        const j = db.index_jobs.find((x) => x.id === saved.id);
        if (!j) return;
        const found = j.per_source ?? 50;
        Object.assign(j, {
          status: "done",
          found,
          added: Math.round(found * 0.15),
          skipped: found - Math.round(found * 0.15),
          finished_at: new Date().toISOString(),
        });
      }),
    6000,
  );
  return saved;
}
