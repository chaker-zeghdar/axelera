# AXELERA · Supabase integration workflow

The schema is in `supabase/migrations/0001_init.sql`. It was tested on PostgreSQL 16 with pgvector 0.8: the migration runs cleanly, Row Level Security blocks cross-user reads and writes, and photo search uses the HNSW vector index.

**Assumption:** the Product Finder worker (scraping, embeddings, Lens, suppliers) is the teammate's **Python service on the VPS**. If it isn't Python, only the code snippets change; the flow stays the same.

---

## 1. Architecture

```
Browser (Next.js: landing at /, dashboard at /app)
   │  anon key + user session → Row Level Security applies
   ▼
Supabase ── Auth · Postgres + pgvector · Storage · Realtime
   ▲
   │  service_role key → bypasses RLS (server only, never in the browser)
Worker (Python, VPS) ── Apify · Jina · SerpApi · LLM
   ▲
   │  POST with the user's JWT
Next.js route handlers (/api/worker/*)
```

- **Reads** (products, scores, results, history): the browser reads Supabase directly. RLS decides what each user sees.
- **Writes the user owns** (outcome logs, profit calcs, watchlist, a new search row, uploading a photo): browser → Supabase directly.
- **Anything that costs money or uses a secret key** (embedding, Lens, supplier search, ad generation, indexing): browser → Next.js route handler → worker. The worker checks the user's JWT and monthly budget, calls the provider, writes results with the service key, and logs the cost in `api_usage`.
- **Live status:** the browser subscribes with Realtime to its `searches` row, `index_jobs` and `alerts`.

## 2. One-time setup

1. **Create the project** at supabase.com. Pick the closest region (Frankfurt, `eu-central-1`).
2. **Run the migrations, in order** (`0001` … `0004`). Either:
   - SQL editor → paste each file of `supabase/migrations/` → Run, or
   - CLI: `supabase init` → `supabase link --project-ref <ref>` → copy the file into `supabase/migrations/` → `supabase db push`.
3. **Auth:** Authentication → Providers → enable Email (password). Set Site URL to `http://localhost:3000`, then the production URL. Google sign-in is optional, later.
4. **Make yourself admin.** After signing up once in the app, run:
   ```sql
   update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');
   ```
5. **Fill the TODOs:**
   - `app_settings.usd_to_dzd` (rate used for import cost estimates).
   - `wilayas.example_delivery_fee_da` / `example_stopdesk_fee_da` with real fees.
   - Codes 59–69 for the 11 new wilayas: sources disagree, so check the Journal officiel n° 25 (2026).
6. **Environment variables:**

   `web/.env.local` (Next.js):
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   WORKER_URL=https://<vps-domain>        # server-side only
   WORKER_SHARED_SECRET=...               # server-side only, also set on the worker
   NEXT_PUBLIC_DEMO_MODE=false            # true = use mock data, no Supabase calls
   ```
   Worker `.env` (VPS):
   ```
   SUPABASE_URL=https://<ref>.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=...          # never commit, never send to the browser
   SUPABASE_DB_URL=postgresql://...       # for bulk import and the score job (psycopg)
   JINA_API_KEY=...  APIFY_TOKEN=...  SERPAPI_KEY=...  LLM_API_KEY=...
   WORKER_SHARED_SECRET=...
   ```
7. **Generate TypeScript types** (re-run after every schema change):
   ```
   npx supabase gen types typescript --project-id <ref> --schema public > web/lib/database.types.ts
   ```

## 3. Move the teammate's data from files to Supabase (one-time script)

Write `worker/scripts/migrate_files.py`, using **psycopg 3** + the **pgvector** Python package with `SUPABASE_DB_URL`. It's much faster than the REST API for bulk inserts.

| From (VPS files) | To |
|---|---|
| `.env` shared login | Create the team's accounts through the app sign-up; drop the shared login |
| `videos.json` | `items` + `tiktok_details` / `meta_ad_details` (`raw` = full record) |
| `media/*` | Upload to Storage bucket `ad-media` → `ad_media.stored_path` |
| `thumbs/*` | Upload to bucket `thumbs` → `frames.thumb_path` |
| `frames.json` + `vectors.npy` | `frames` (row *i* of `vectors.npy` = embedding of frame *i*; check the order matches) |
| `lens_cache/` | `store_results` |
| `suppliers_cache/` | `supplier_offers` |
| `details_cache/` | `supplier_offer_details` |

Order:
1. `items` → details → `ad_media` → `frames`. Insert in batches of 500 with `COPY` or `executemany`.
2. Run `ANALYZE public.frames;` afterwards.
3. Check the counts against the files and run 3 known photos to compare results with the old app.

Nothing needs to be scraped again.

## 4. Flows (who does what)

### 4.1 Photo search
1. Browser: compute SHA-256 of the image (Web Crypto).
2. Browser: upload to `search-uploads/<user_id>/<sha256>.jpg` (RLS: own folder only).
3. Browser: insert a `searches` row (`status = 'queued'`, `image_hash`, `image_path`, `source_filter`), then call `POST /api/worker/search { search_id }`.
4. Route handler: forward to the worker with `Authorization: Bearer <user JWT>` and `X-Worker-Secret`.
5. Worker:
   - verify the JWT (`supabase.auth.get_user(jwt)`) and that the search belongs to that user;
   - **budget check:** this month's sum of `api_usage.cost_usd` for the user < `profiles.monthly_budget_usd`; otherwise return 402 "Monthly limit reached";
   - **cache:** if another `done` search has the same `image_hash` and filter, copy its `search_results` and skip Jina;
   - otherwise download the image, embed it with Jina, insert into `api_usage`, then `select * from match_frames(:embedding, :filter, 30, 300)`;
   - insert `search_results` (`rank`, `score`, `best_frame_id`), then set `searches.status = 'done'` (or `'failed'` + `error`).
6. Browser: a Realtime subscription on that `searches` row flips the UI from "Matching…" to results.

### 4.2 Online stores and suppliers (lazy, paid once)
- "Find online stores" → `POST /api/worker/stores { search_id, country: 'dz' }`. The worker returns cached `store_results` for `(image_hash, country)`, or calls SerpApi Lens and caches the result.
- "Find suppliers" → `POST /api/worker/suppliers { search_id, sites: ['1688','alibaba','aliexpress'] }`. Cache key `(image_hash, site)`.
- "Load full details" → `POST /api/worker/supplier-details { product_url }`. Cache key `product_url`.
- "Keep this supplier" → the browser inserts into `product_suppliers`.

### 4.3 Save as product
"Save as product" on a search: the browser inserts into `products` (`created_by = auth.uid()`) and sets `searches.product_id`. The worker then links the matched `items` to that product (`items.product_id`). This is a shared catalogue write, so the worker does it.

### 4.4 Delivered score job (worker, every hour + on demand)
1. `select * from delivery_stats(:min_sellers, 90, false)` (migration 0002: the last argument `include_demo` stays false so demo logs never count). Use `min_sellers` from `app_settings`: 1 for the demo, **3 in production** so no single seller's numbers can be read back.
2. Per product (and per wilaya where there's data), compute four scores from 0 to 100:
   - **Delivered** = `delivered_rate × 100`.
   - **Demand** = normalised signals from linked `items` (TikTok plays/likes/shares, Meta `days_running` and active ads), compared with the other products in the same category.
   - **Margin** = (median `sell_price_da` from `outcome_logs` − (cheapest local price, or supplier `price_usd × usd_to_dzd`) − delivery fee) ÷ sell price, mapped to 0–100.
   - **Competition** = distinct `items.author` selling it in the last 30 days, mapped to 0–100 (higher = more crowded). Store the raw count in `active_pages`.
3. `winning_score = 0.35·delivered + 0.25·demand + 0.25·margin + 0.15·(100 − competition)`, with the weights read from `app_settings.score_weights`. If a part is missing, re-weight over the parts that exist and say so in `explanation`.
4. Write `explanation` as JSON the UI shows, e.g. `{"why": ["Delivered 78% in Oran (31 orders, 3 sellers)", "Few pages selling it"], "next_step": "Test in Oran and Sétif"}`.
5. Upsert:
   ```sql
   insert into public.product_scores (...) values (...)
   on conflict (product_id, (coalesce(wilaya_id, 0))) do update set ... , computed_at = now();
   ```
   (Use psycopg here. The REST upsert can't target this expression index.)
6. **Alerts:** for users with the product in `watchlist`, insert `alerts` when the score moves ±10, or when `active_pages` in their wilaya crosses a threshold (`kind = 'saturation'`).

Explain the weights to the jury as "v1, tuned with real seller data after launch".

### 4.5 AI ad kit
`POST /api/worker/ad-kit { product_id, language: 'darija'|'ar'|'fr', tone }` → the worker calls the LLM, inserts into `ad_kits` (with tokens and model) and `api_usage` (`provider = 'llm'`), and returns the row. A native Algerian speaker reviews the prompt templates.

### 4.6 Index jobs (admin)
Admin page → `POST /api/worker/index-jobs { source, keywords, hashtags, profiles, country, per_source }` → the worker inserts `index_jobs` (`queued` → `running` → `done`/`failed`), runs Apify, embeds the frames, and logs the cost. The UI watches the row with Realtime.

## 5. Worker API contract (the frontend can mock this first)

All routes take `Authorization: Bearer <user JWT>` + `X-Worker-Secret`, and return JSON.

| Method & path | Body | Returns |
|---|---|---|
| `POST /search` | `{ search_id }` | `{ status }`. Results are written to `search_results` |
| `POST /stores` | `{ search_id, country }` | `store_results[]` |
| `POST /suppliers` | `{ search_id, sites[] }` | `supplier_offers[]` |
| `POST /supplier-details` | `{ product_url }` | `supplier_offer_details` |
| `POST /products/from-search` | `{ search_id, name, category_id }` | `{ product_id }` |
| `POST /ad-kit` | `{ product_id, language, tone }` | `ad_kits` row |
| `POST /scores/refresh` | `{ product_id? }` (admin) | `{ updated }` |
| `POST /index-jobs` | `{ source, keywords[], hashtags[], profiles[], country, per_source }` (admin) | `index_jobs` row |

Errors: `401` bad token, `402` monthly budget reached, `404` not found or not yours, `429` too many requests, `502` provider failed. Send `{ error, message }` in plain words the UI can show.

## 6. Demo safety
- Seed **demo products** (`products.is_demo = true`), their scores (`product_scores.is_illustrative = true`) and some `outcome_logs` (`is_demo = true`), so every page has content even with zero real users. The UI shows an "Illustrative" tag wherever these flags are true.
- Run 5–10 photo searches before the demo, so their results are cached and the live demo works even if Apify, SerpApi or Jina fails.
- Keep `monthly_budget_usd` low for every test account.

## 7. Security checklist
- [ ] The service role key exists only on the worker, never in Next.js client code and never in git.
- [ ] RLS is enabled on every table (the migration does this). New tables must enable it too.
- [ ] Every worker route verifies the JWT **and** row ownership before spending money.
- [ ] Rate-limit worker routes per user (e.g. 10 searches/minute).
- [ ] `delivery_stats` is executable only by `service_role` (the migration does this).
- [ ] Storage: users write only to `search-uploads/<their id>/`; `thumbs` and `ad-media` are read-only for signed-in users.
- [ ] Before the pitch, be ready to explain that scraped creatives come from a research/demo index.
