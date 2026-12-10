/**
 * Demo worker: what `/api/worker/*` returns when NEXT_PUBLIC_DEMO_MODE=true.
 * Stateless (it runs on the server), so it derives everything from the request body.
 * Demo search ids encode the matched product (see demoProductIndexForSearch).
 */
import type {
  AdKit,
  IndexJob,
  StoreResult,
  SupplierOffer,
  SupplierOfferDetails,
} from "@/lib/types";
import type { WorkerBody, WorkerErrorBody, WorkerPath } from "@/lib/worker/contract";
import { demoProductId, productSeeds } from "./catalog";
import { demoProductIndexForSearch } from "./seller";
import {
  demoHashFor,
  demoOfferDetails,
  demoStoreResultsFor,
  demoSupplierOffersFor,
  demoSupplierOffers,
} from "./sourcing";

export interface DemoWorkerResponse {
  status: number;
  body: unknown;
}

const ok = (body: unknown): DemoWorkerResponse => ({ status: 200, body });
const fail = (status: number, error: string, message: string): DemoWorkerResponse => ({
  status,
  body: { error, message } satisfies WorkerErrorBody,
});

// TODO: native review (Darija and Arabic wording).
const AD_COPY: Record<
  WorkerBody<"ad-kit">["language"],
  Record<WorkerBody<"ad-kit">["tone"], { hook: string; body: string; cta: string }>
> = {
  darija: {
    friendly: {
      hook: "{name} لي كنتي تحوس عليه 😍",
      body: "{name} بجودة مليحة وسومة معقولة. الخلاص عند الاستلام والتوصيل لجميع الولايات 📦",
      cta: "كوموندي دركا!",
    },
    urgent: {
      hook: "بقاو غير شوية حبات ⏳",
      body: "{name} راهو يطير! الخلاص عند الاستلام 📦 ما تضيعش الفرصة.",
      cta: "كوموندي قبل ما يخلاص!",
    },
    premium: {
      hook: "جودة تبان من أول نظرة ✨",
      body: "{name} مختار بعناية، مضمون ومجرب. الخلاص عند الاستلام 📦",
      cta: "اطلب نسختك",
    },
  },
  ar: {
    friendly: {
      hook: "{name} الذي تبحث عنه 😍",
      body: "{name} بجودة عالية وسعر مناسب. الدفع عند الاستلام والتوصيل لجميع الولايات 📦",
      cta: "اطلب الآن",
    },
    urgent: {
      hook: "الكمية محدودة ⏳",
      body: "{name} ينفد بسرعة! الدفع عند الاستلام 📦",
      cta: "اطلب قبل نفاد الكمية",
    },
    premium: {
      hook: "جودة تستحقها ✨",
      body: "{name} مختار بعناية ومجرّب. الدفع عند الاستلام 📦",
      cta: "اطلب الآن",
    },
  },
  fr: {
    friendly: {
      hook: "{name} : exactement ce que vous cherchiez 😍",
      body: "{name} de qualité, à un prix juste. Paiement à la livraison, partout en Algérie 📦",
      cta: "Commandez maintenant",
    },
    urgent: {
      hook: "Plus que quelques pièces ⏳",
      body: "{name} part très vite ! Paiement à la livraison 📦",
      cta: "Commandez avant la rupture",
    },
    premium: {
      hook: "La qualité se voit ✨",
      body: "{name}, sélectionné et testé pour vous. Paiement à la livraison 📦",
      cta: "Commandez le vôtre",
    },
  },
};

function productIndexFromId(productId: string): number {
  const index = productSeeds.findIndex((_, i) => demoProductId(i) === productId);
  return index >= 0 ? index : 0;
}

/**
 * `simulate` lets the demo show error states on purpose: send the header
 * `x-demo-simulate: 402` (or 429, 502) to get that error back.
 */
export function demoWorker(
  path: WorkerPath,
  body: WorkerBody<WorkerPath>,
  simulate: number | null,
): DemoWorkerResponse {
  if (simulate === 402) return fail(402, "budget_reached", "Monthly limit reached.");
  if (simulate === 429)
    return fail(429, "rate_limited", "Too many requests. Please wait a moment and try again.");
  if (simulate === 502)
    return fail(502, "provider_failed", "The provider did not answer. Please try again.");

  switch (path) {
    case "search":
      return ok({ status: "running" });

    case "stores": {
      const b = body as WorkerBody<"stores">;
      const slug = productSeeds[demoProductIndexForSearch(b.search_id)].slug;
      const rows: StoreResult[] = demoStoreResultsFor(
        demoHashFor(slug),
        slug,
        b.search_id * 10,
      ).map((s) => ({
        ...s,
        country: b.country,
      }));
      return ok(rows);
    }

    case "suppliers": {
      const b = body as WorkerBody<"suppliers">;
      const slug = productSeeds[demoProductIndexForSearch(b.search_id)].slug;
      const rows: SupplierOffer[] = demoSupplierOffersFor(
        demoHashFor(slug),
        slug,
        b.search_id * 10,
        b.sites,
      );
      return ok(rows);
    }

    case "supplier-details": {
      const b = body as WorkerBody<"supplier-details">;
      const offer =
        demoSupplierOffers.find((o) => o.product_url === b.product_url) ??
        productSeeds
          .flatMap((p, i) => demoSupplierOffersFor(demoHashFor(p.slug), p.slug, 1 + i * 10))
          .find((o) => o.product_url === b.product_url);
      if (!offer) return fail(404, "not_found", "Not found, or not yours.");
      const details: SupplierOfferDetails = demoOfferDetails(offer);
      return ok(details);
    }

    case "products/from-search": {
      const b = body as WorkerBody<"products/from-search">;
      // The demo can't create catalogue rows on the server: it links the matched demo product.
      return ok({ product_id: demoProductId(demoProductIndexForSearch(b.search_id)) });
    }

    case "ad-kit": {
      const b = body as WorkerBody<"ad-kit">;
      const index = productIndexFromId(b.product_id);
      const seed = productSeeds[index];
      const name = b.language === "fr" ? seed.name_fr : seed.name_ar;
      const copy = AD_COPY[b.language][b.tone];
      const fill = (s: string) => {
        const text = s.replaceAll("{name}", name);
        return text.charAt(0).toUpperCase() + text.slice(1);
      };
      const kit: AdKit = {
        id: 0, // the browser demo store assigns the id
        user_id: "",
        product_id: b.product_id,
        language: b.language,
        tone: b.tone,
        hook: fill(copy.hook),
        body: fill(copy.body),
        cta: copy.cta,
        hashtags: ["#dz", "#algerie", `#${seed.slug.split("-")[0]}`],
        suggested_price_da: seed.sellDa,
        target_wilaya_ids: [31, 19, 25],
        model: "demo-model",
        input_tokens: 380 + Math.round(Math.random() * 60),
        output_tokens: 110 + Math.round(Math.random() * 40),
        is_favorite: false,
        created_at: new Date().toISOString(),
      };
      return ok(kit);
    }

    case "scores/refresh":
      return ok({
        updated: (body as WorkerBody<"scores/refresh">).product_id ? 7 : productSeeds.length * 7,
      });

    case "index-jobs": {
      const b = body as WorkerBody<"index-jobs">;
      const job: IndexJob = {
        id: 0,
        user_id: null,
        source: b.source,
        keywords: b.keywords,
        hashtags: b.hashtags,
        profiles: b.profiles,
        country: b.country,
        per_source: b.per_source,
        apify_run_id: null,
        status: "queued",
        found: 0,
        added: 0,
        skipped: 0,
        error: null,
        created_at: new Date().toISOString(),
        started_at: null,
        finished_at: null,
      };
      return ok(job);
    }
  }
}
