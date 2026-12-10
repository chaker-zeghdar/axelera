# Build the AXELERA worker (Python, VPS)

You are turning the teammate's **Product Finder** (Python app on the VPS at `/opt/product-finder`, data in files) into the **AXELERA worker**: a FastAPI service that does everything that costs money or needs a secret key, and writes the results to **Supabase**. The Next.js dashboard is already built and calls this worker through its own route handler, so **the API contract below is fixed: match it exactly.**

## 0. Read these first

1. `SUPABASE_WORKFLOW.md`: architecture, flows (§4) and the API contract (§5).
2. `supabase/migrations/0001_init.sql` and `0002_delivery_stats_demo_flag.sql`: the database. Every table and column name you use comes from here.
3. `supabase/seed/demo_seed.sql`: demo data and the v1 score formula in SQL (your Python must give the same numbers for the same inputs).
4. `web/lib/worker/contract.ts`: the request bodies the dashboard sends (zod). `web/lib/types.ts`: the response shapes it expects (`StoreResult`, `SupplierOffer`, `SupplierOfferDetails`, `AdKit`, `IndexJob`, `ScoreExplanation`, `PriceTier`).
5. `web/lib/demo/worker.ts`: what the dashboard's demo mode returns for each route. **Your real responses must have the same shape.**
6. The teammate's existing code and `product-finder-database.md`. **Keep his scraping, embedding and parsing logic.** Change where the data goes (files → Supabase), not how it is collected.

## 1. Stack

- Python 3.12, **FastAPI** + uvicorn, **pydantic v2** (request/response models), **httpx** (async HTTP), **psycopg 3** (`psycopg[binary,pool]`) + **pgvector** (Python package) for the database, **supabase-py** only for Auth (`auth.get_user`) and Storage, **APScheduler** for hourly jobs, **tenacity** for retries, **pytest** + **pytest-asyncio** for tests.
- Ask before adding anything else.
- Layout:
  ```
  worker/
    app/
      main.py            # FastAPI app, routers, /health, error handlers
      config.py          # settings from env (pydantic-settings)
      db.py              # psycopg async pool, transaction helper
      auth.py            # shared secret + JWT → user, admin check
      budget.py          # monthly spend check + api_usage logging
      ratelimit.py       # per-user token bucket (in memory)
      storage.py         # Supabase Storage helpers (download/upload, signed paths)
      models.py          # pydantic models = the dashboard's TypeScript types
      routes/            # search.py stores.py suppliers.py products.py ad_kit.py scores.py index_jobs.py
      providers/         # jina.py apify.py serpapi.py llm.py  (wrap the teammate's code)
      jobs/              # search_job.py scores_job.py alerts_job.py index_job.py
      scoring.py         # pure functions: the Winning score maths (unit-tested)
    scripts/migrate_files.py   # one-time: VPS files → Supabase (§8)
    tests/
    Dockerfile  docker-compose.yml  .env.example  README.md
  ```

## 2. Environment (`.env`, never committed)

```
SUPABASE_URL=https://<ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=...        # bypasses RLS: server only
SUPABASE_DB_URL=postgresql://postgres.<ref>:<password>@<pooler-host>:5432/postgres   # session pooler, port 5432
WORKER_SHARED_SECRET=...             # same value as the Next.js app
JINA_API_KEY=...  APIFY_TOKEN=...  SERPAPI_KEY=...  LLM_API_KEY=...  LLM_MODEL=...
RATE_LIMIT_PER_MINUTE=10
```

Read `usd_to_dzd`, `score_weights`, `likely_match_threshold` and `min_sellers_for_stats` from the `app_settings` table, cached for 5 minutes. Don't hard-code them.

## 3. Every request (auth, ownership, budget, rate limit)

1. `X-Worker-Secret` must equal `WORKER_SHARED_SECRET` (constant-time compare), otherwise `401`.
2. `Authorization: Bearer <jwt>` → `supabase.auth.get_user(jwt)` → `user_id`. Invalid → `401 {"error":"unauthenticated","message":"Your session has expired. Please sign in again."}`.
3. Load the user's `profiles` row (role, plan, `monthly_budget_usd`).
4. **Ownership:** every `search_id` must belong to the user (`searches.user_id = user_id`). Otherwise `404 {"error":"not_found","message":"Not found, or not yours."}`. Never reveal that it exists.
5. **Admin-only routes:** `scores/refresh` and `index-jobs` require `role = 'admin'`, otherwise `404`.
6. **Rate limit:** `RATE_LIMIT_PER_MINUTE` per user, otherwise `429`.
7. **Budget:** before any paid call, `select coalesce(sum(cost_usd),0) from api_usage where user_id = $1 and created_at >= date_trunc('month', now())`. If ≥ `monthly_budget_usd` → `402 {"error":"budget_reached","message":"Monthly limit reached."}`. Cached results are free and never blocked.
8. After every paid call, insert into `api_usage` (`provider`, `action`, `units`, the real `cost_usd` when the provider reports it, or your best estimate, and `ref`).

Error body is **always** `{"error": "<code>", "message": "<plain words>"}`. Codes: `400 invalid_body`, `401 unauthenticated`, `402 budget_reached`, `404 not_found`, `429 rate_limited`, `502 provider_failed`. Never leak stack traces or provider error text.

## 4. Routes (the contract; bodies come from `web/lib/worker/contract.ts`)

All are `POST`, JSON in and out. Responses are **database rows with the same snake_case columns** as the tables (that's what `web/lib/types.ts` expects).

### `POST /search` `{ search_id }` → `{ "status": "running" }`
Return immediately, then work in the background (an asyncio task queue with a concurrency limit of 4):
1. Set `searches.status = 'running'`. Realtime pushes it to the browser.
2. **Cache:** if another search with the same `image_hash` and `source_filter` is `done`, copy its `search_results` and its `embedding`, set `done`, and stop. That's free.
3. Download `searches.image_path` from bucket `search-uploads` (service role), embed it with **the teammate's Jina model and normalisation** (`vector(1024)`), and store `searches.embedding`. Log `api_usage(provider='jina', action='embed')`.
4. `select * from match_frames(%s, %s, 30, 300)`.
5. Insert `search_results` (`rank` 1..n, `score`, `best_frame_id`). Then `status = 'done'`. On any error: `status = 'failed'`, `error = '<plain words>'`.

### `POST /stores` `{ search_id, country }` → `StoreResult[]`
Cache key `(image_hash, country)` in `store_results`. On a cache miss, run the teammate's Google Lens (SerpApi) code with a signed URL of the photo, insert the rows, and log `api_usage(provider='serpapi', action='lens')`. Return the rows ordered by `rank`.

### `POST /suppliers` `{ search_id, sites[] }` → `SupplierOffer[]`
Per site, cache key `(image_hash, site)` in `supplier_offers`. Fetch only the missing sites (the teammate's 1688/Alibaba/AliExpress code), insert them, and log cost per site (`action='suppliers_<site>'`). Return every requested site's rows, ordered by site then rank.

### `POST /supplier-details` `{ product_url }` → `SupplierOfferDetails`
Cache key `product_url` in `supplier_offer_details`. Only allow URLs that exist in `supplier_offers` (otherwise `404`). **`price_tiers` must be `[{ "min_qty": int, "max_qty": int|null, "price_usd": number }]`.** That is the dashboard's `PriceTier` shape, so convert the teammate's `{min, max, price}`.

### `POST /products/from-search` `{ search_id, name, category_id }` → `{ "product_id": "<uuid>" }`
One transaction:
- insert `products` (`created_by = user_id`);
- copy the search photo to `product-images/<product_id>.jpg` and set `cover_path`;
- set `searches.product_id`;
- link matched items: `update items set product_id = $p where id in (search_results with score >= likely_match_threshold) and product_id is null`.

Then queue a score refresh for that product.

### `POST /ad-kit` `{ product_id, language: 'darija'|'ar'|'fr', tone: 'friendly'|'urgent'|'premium' }` → `AdKit` row
- Context sent to the LLM: product name (+ Arabic name), category, description, the national `product_scores` row, the 3 best wilayas by `winning_score`, and the median `sell_price_da` from `outcome_logs` (if there is none, use the price range of `store_results` for its photo).
- Ask for **JSON only**: `{hook, body, cta, hashtags[], suggested_price_da, target_wilaya_ids[]}`. Validate it with pydantic and retry once if it's invalid.
- Prompt rules:
  - Darija written in Arabic script, natural Algerian wording.
  - Mention cash on delivery.
  - **No false claims:** no "guaranteed", no fake discounts, no fake stock counts, no medical claims.
  - Delivery coverage: say "partout en Algérie" / "لجميع الولايات". **Never** write "58 wilayas": Algeria has 69 since 2026.
  - At most 2 emojis.
- `target_wilaya_ids` must be existing `wilayas.id` values. `suggested_price_da` must be an integer between 0.5× and 2× the reference price.
- Insert into `ad_kits` (`model`, `input_tokens`, `output_tokens`) and `api_usage(provider='llm', action='ad_kit')`. Return the row.
- Keep the prompt templates in `app/providers/prompts/*.txt`. A native Algerian speaker must review them.

### `POST /scores/refresh` `{ product_id? }` → `{ "updated": n }` (admin)
Runs `jobs/scores_job.py` for one product or all of them (section 5). Returns the number of `product_scores` rows written.

### `POST /index-jobs` `{ source, keywords[], hashtags[], profiles[], country, per_source }` → `IndexJob` row (admin)
Insert `index_jobs` (`status='queued'`), return the row, then run in the background:
- `running` → the teammate's Apify flow → insert `items` + `tiktok_details`/`meta_ad_details`;
- upload media to `ad-media/` and thumbnails to `thumbs/` (store the paths, not URLs);
- embed the frames into `frames`;
- update `found/added/skipped`, then `done` (or `failed` + `error`);
- log the Apify cost from the run, and the Jina cost.

Skip items that already exist (`on conflict (id) do nothing`).

### `GET /health` → `{ "ok": true, "db": true }`
No auth. Checks the database connection.

## 5. Winning score v1 (`app/scoring.py` = pure functions; `jobs/scores_job.py` = I/O)

For each product (and each wilaya with data), compute four parts from 0 to 100:

- **Delivered** = `round(delivered_rate × 100)` from `delivery_stats(min_sellers, 90, include_demo=false)`, where `min_sellers` comes from `app_settings` (1 for the demo, 3 in production). It counts only if `orders ≥ 20`; otherwise the part is **missing**.
- **Demand**, from linked `items` in the last 60 days:
  - per TikTok item: `log10(1+plays) + 2·log10(1+shares+saves)`;
  - per Meta ad: `min(days_running/7, 8) + (2 if is_active)`.
  
  Sum them, then convert to a **percentile rank inside the product's category** (all products if the category has fewer than 5), × 100. No linked items → missing.
- **Margin** = `(sell − unit_cost − delivery_fee) / sell`, mapped linearly so that `0% → 0` and `50%+ → 100` (clamped).
  - `sell` = median `sell_price_da` from real logs.
  - `unit_cost` = the cheapest local `price_da`, otherwise the cheapest `supplier_offers.price_usd × usd_to_dzd` (skipped if `usd_to_dzd` is null).
  - `delivery_fee` = the wilaya's `example_delivery_fee_da`, otherwise the median from logs.
  
  If any input is missing, this part is missing.
- **Competition** = distinct `items.author` linked to the product with `created` in the last 30 days or an active Meta ad. Store the count in `active_pages`. Score = `min(100, round(100 · log10(1+n) / log10(51)))`, where 50 pages = 100.
- **Winning** = the weighted sum with `score_weights` (`delivered .35, demand .25, margin .25, competition .15`, using `100 − competition`), **re-weighted over the parts that exist**. If fewer than 2 parts exist, write no row.
- `explanation` = `{"why": [3 short facts with numbers], "next_step": "...", "missing": ["delivered", ...]}`. Examples: "Delivered 78% in Oran (31 orders, 3 sellers)", "12 pages selling it this month".
- Write with psycopg:
  ```sql
  insert into product_scores (...) values (...)
  on conflict (product_id, (coalesce(wilaya_id, 0))) do update set ..., computed_at = now()
  ```
  `is_illustrative = false`. **Never overwrite rows where `is_illustrative = true`.** Skip demo products (`products.is_demo`).
- Schedule: every hour (APScheduler), plus on demand.

`tests/test_scoring.py`:
- one test per part;
- re-weighting when parts are missing;
- the "fewer than 2 parts" rule;
- one case that reproduces a row of `demo_seed.sql` exactly, e.g. delivered 0.79, demand 84, margin 72, competition 46 → **75**.

## 6. Alerts job (after every scores run)

For each `watchlist` row with `notify = true`:
- `score_up` / `score_down` when `winning_score` moved by ≥ 10 since the last alert of that kind for that product;
- `saturation` when `active_pages` in the user's watched wilaya grew by ≥ 50% and is ≥ 10.

Insert into `alerts` with a short `title` and `body` in plain words. Never more than one alert per product, kind and day.

## 7. Background work and reliability

- One in-process asyncio queue with workers (search: 4 concurrent, index jobs: 1). If the process restarts, a startup task resets `searches`/`index_jobs` stuck in `running` for more than 10 minutes to `failed` with "Interrupted, please retry".
- Provider calls: timeouts (Jina 20s, SerpApi 30s, LLM 45s, Apify per its run), 2 retries with backoff via tenacity, then `502 provider_failed`.
- Structured logs (JSON) with user_id, route, ms, cost. Never log tokens, keys or photos.

## 8. One-time migration: `scripts/migrate_files.py`

Follow `SUPABASE_WORKFLOW.md` §3.
- Idempotent (`on conflict do nothing`), with `--dry-run`, and batches of 500 via `COPY` or `executemany`.
- `vectors.npy` row *i* ↔ `frames.json` entry *i*. Assert that the lengths match and that the vectors are 1024-dimensional and normalised (norm ≈ 1).
- Upload `thumbs/` and `media/` to Storage with the same relative names, and store those paths.
- Finish with `ANALYZE frames;` and a printed report (counts per table vs files).
- Then verify: 3 known photos must give the same top results as the old app.

## 9. Deployment (VPS)

- `Dockerfile` (python:3.12-slim, non-root user) and `docker-compose.yml` with the worker plus **Caddy** for HTTPS on `worker.<domain>`. Restart `unless-stopped`.
- The worker isn't public-facing: every route except `/health` needs the shared secret.
- The README covers setup, env, migrate, run, logs, and how to rotate the secret.

## 10. Tests (pytest)

- `test_scoring.py` (section 5).
- `test_auth.py`: wrong secret, bad JWT, someone else's `search_id`, a non-admin calling an admin route.
- `test_budget.py`: over budget → 402, cached result still allowed.
- `test_contract.py`: every route's response validates against pydantic models that mirror `web/lib/types.ts`, plus a JSON snapshot that the dashboard's demo fixtures also satisfy.
- `test_ad_kit.py`: a mocked LLM returns bad JSON → one retry → 502; the output never contains "58".
- Integration tests run against a Postgres with pgvector in Docker (`pgvector/pgvector:pg16`). Apply the migrations plus a tiny stub of `auth.users`/`storage` before the tests. Mock all providers.

## 11. Order of work (commit after each, show me)

1. Skeleton: config, db pool, auth, budget, rate limit, error format, `/health`, Dockerfile. Tests for auth and budget.
2. `migrate_files.py`; run it on a copy of the data and check the counts.
3. `/search` end to end with Realtime status, then `/stores`, `/suppliers`, `/supplier-details`.
4. `/products/from-search`, `/ad-kit`.
5. `scoring.py` + `scores_job.py` + `/scores/refresh` + the alerts job + the scheduler.
6. `/index-jobs`.
7. Deploy on the VPS. Set `WORKER_URL` + `WORKER_SHARED_SECRET` in the Next.js app, turn demo mode off, and run the full demo story with 2 test accounts.
