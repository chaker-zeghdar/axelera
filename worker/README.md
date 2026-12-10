# AXELERA worker

FastAPI service on the VPS that does everything that costs money or needs a secret key
(Jina, Apify, SerpApi, the LLM) and writes results to Supabase. The Next.js dashboard calls it
through its route handler `app/api/worker/[...path]`; the contract is in `web/lib/worker/contract.ts`.
It wraps the Product Finder code (scraping, embedding, parsing); only where the data goes changes.

## Status

| Step | What | State |
|---|---|---|
| 1 | Skeleton: config, db pool, auth, budget, rate limit, error format, `/health`, Docker | ✅ |
| 2    | `scripts/migrate_files.py` (VPS files → Supabase)                                    | ✅ (tested locally) |
| 3    | `/search`, `/stores`, `/suppliers`, `/supplier-details`                              | ✅ (live-tested) |
| 4    | `/products/from-search` ✅, `/ad-kit` (needs an LLM key)                              | ½     |
| 5    | Winning score, `/scores/refresh`, alerts, scheduler                                  | ✅    |
| 6    | `/index-jobs`                                                                        | ✅    |
| 7    | Deploy                                                                               | ✅ (VPS, systemd) |

## Setup

```bash
cp .env.example .env      # fill in; never commit .env
uv sync
uv run uvicorn app.main:app --reload --port 8000
uv run pytest -q
```

## Every request

1. `X-Worker-Secret` must equal `WORKER_SHARED_SECRET` (constant-time compare) → else `401`.
2. `Authorization: Bearer <jwt>` → Supabase `auth.get_user` → `profiles` row → else `401`.
3. Rate limit `RATE_LIMIT_PER_MINUTE` per user (in memory) → `429`.
4. `search_id` must belong to the user → else `404` (same answer as "does not exist").
5. Admin routes (`scores/refresh`, `index-jobs`) → `404` for non-admins.
6. Before a paid call: this month's `api_usage.cost_usd` ≥ `monthly_budget_usd` → `402`. Cached results are free.
7. After a paid call: insert into `api_usage`.

Errors are always `{"error": "<code>", "message": "<plain words>"}`, never stack traces or provider text.
`GET /health` needs no auth: `200 {"ok":true,"db":true}`, or `503` while the database is unreachable.

## Deploy (VPS)

```bash
docker compose up -d --build      # worker + Caddy (HTTPS on $WORKER_DOMAIN)
docker compose logs -f worker     # JSON logs: user_id, route, status, ms (no tokens, keys or photos)
```

Point a DNS A record for `$WORKER_DOMAIN` (e.g. `worker.axelera.online`) at the VPS first.

## Rotate the shared secret

1. Generate one: `openssl rand -hex 32`.
2. Set it as `WORKER_SHARED_SECRET` in the worker's `.env` **and** in the Next.js app's env.
3. `docker compose up -d worker`, then redeploy the Next.js app. Requests fail with `401` in between.

## Migrate the Product Finder files (step 2)

```bash
uv run python -m scripts.migrate_files --data /opt/product-finder/data --dry-run   # check only
uv run python -m scripts.migrate_files --data /opt/product-finder/data             # DB + Storage
uv run python -m scripts.verify_migration --data /opt/product-finder/data a.jpg b.jpg c.jpg
```

Needs migrations 0001–0004 (0004 adds the ad region: `meta_ad_details.market`, `searches.market`
and a `market` argument for `match_frames`). Safe to re-run: existing rows are skipped, files already in a bucket are not uploaded again.
It ends with a table of counts (files vs database). `verify_migration` embeds each photo once
and checks that `match_frames` returns the same top 10, with the same scores, as the old app;
`--source meta --market DZ` checks a filtered search.

## Local test database

`tests/sql/supabase_stub.sql` stands in for Supabase's `auth`, `storage`, roles and Realtime so
the real migrations run on a plain `pgvector/pgvector:pg16` container:

```bash
docker run -d --name axl-pg -e POSTGRES_PASSWORD=pw -p 55432:5432 pgvector/pgvector:pg16
for f in worker/tests/sql/supabase_stub.sql supabase/migrations/*.sql; do
  docker exec -i axl-pg psql -q -v ON_ERROR_STOP=1 -U postgres < $f; done
```

## Photo search, stores, suppliers (step 3)

| Route | Paid call (estimate in `api_usage`) | Cache |
|---|---|---|
| `POST /search` | Jina embedding (~274 tokens) | same `image_hash` + `source_filter` + `market` → results copied, free |
| `POST /stores` | SerpApi Google Lens ($0.015) | `(image_hash, country)` in `store_results` |
| `POST /suppliers` | Apify per site: 1688 $0.006, Alibaba $0.005, AliExpress $0.02 | `(image_hash, site)` in `supplier_offers`; only missing sites are fetched |
| `POST /supplier-details` | Apify ($0.005–0.008) | `product_url` in `supplier_offer_details` |

`/search` answers at once (`{"status":"running"}`) and the job sets `searches.status` to
`done`/`failed` (Realtime). Paid lookups run as "single flight": the same lookup requested
twice runs once, and it finishes and caches even if the caller gives up (the dashboard's proxy
times out after 60 s; Apify actors can take longer, so a retry then returns the cached rows).
A supplier site that fails is skipped and not billed; the others are still returned.

Tests: `tests/integration/` runs every route against the local test database (real migrations,
fake providers). `scripts/e2e_live.py` is the live check (creates and deletes a test user;
costs about $0.05).

## Production (VPS 172.239.6.118, since 2026-12-10)

Both apps run on the VPS as systemd services under the `axelera` user; Caddy (already on the
machine) serves the dashboard with HTTPS. The worker is **not public**: only the dashboard,
on the same machine, calls it.

| Part | Where | Service |
|---|---|---|
| Dashboard (Next.js) | `/opt/axelera-web`, `127.0.0.1:3000` → https://axelera.online | `axelera-web` |
| Worker (FastAPI) | `/opt/axelera-worker`, `127.0.0.1:8000` | `axelera-worker` |
| Caddy | `/etc/caddy/Caddyfile` (www and sslip.io redirect to axelera.online) | `caddy` |

Env files (chmod 600, never committed): `/opt/axelera-worker/.env` and
`/opt/axelera-web/.env.production.local` (`WORKER_URL=http://127.0.0.1:8000`, the same
`WORKER_SHARED_SECRET`, `NEXT_PUBLIC_DEMO_MODE=false`, `SITE_URL=https://axelera.online`).

Update from a checkout:

```bash
# worker
rsync -az --exclude .venv --exclude .env --exclude __pycache__ worker/ root@VPS:/opt/axelera-worker/
ssh root@VPS 'cd /opt/axelera-worker && ~/.local/bin/uv sync --no-dev && chown -R axelera: . && systemctl restart axelera-worker'
# dashboard (NEXT_PUBLIC_* are baked in at build time)
rsync -az --delete --exclude node_modules --exclude .next --exclude '.env*.local' web/ root@VPS:/opt/axelera-web/
ssh root@VPS 'cd /opt/axelera-web && PATH=/opt/node/bin:$PATH npm ci && NODE_OPTIONS=--max-old-space-size=1536 npm run build && chown -R axelera: . && systemctl restart axelera-web'
journalctl -u axelera-worker -f     # logs
```

The old Product Finder (`/opt/product-finder`, service `product-finder`) is stopped and
disabled; its files stay on disk as a backup.

## Winning score (step 5)

`app/scoring.py` is the maths (pure functions, `tests/test_scoring.py` reproduces all 56 seed
rows exactly: Postgres rounding, exact delivered rate). `app/jobs/scores_job.py` gathers the
signals and upserts `product_scores` (national row + one per wilaya with delivery data, never
over `is_illustrative` rows, demo products skipped); `app/jobs/alerts_job.py` then writes
`score_up` / `score_down` / `saturation` alerts for watchers. APScheduler runs it every hour
and once at start-up; `POST /scores/refresh` (admin) runs it now.

Choices worth knowing:
- Demand counts items from the last 60 days **and Meta ads still running** (an ad live for
  200 days is current demand). Competition: authors in the last 30 days or with a live ad.
- Delivered needs real `outcome_logs` (≥ 20 orders, `min_sellers_for_stats` sellers); margin
  needs a sell price from logs plus a local price or `usd_to_dzd`. Until then a score is
  demand + competition, re-weighted, and `explanation.missing` says so.

`scripts/seed_catalog.py catalog.json` creates products from photos the way "Save as product"
does (photo search → product → items with score ≥ `likely_match_threshold` linked → scores).
The first 20 real products were made with `scripts/catalog.example.json`.

## Index jobs (step 6)

`POST /index-jobs` (admin) returns the `index_jobs` row (`queued`) and runs the Product Finder's
pipeline in the background, one job at a time: Apify run (TikTok `clockworks~tiktok-scraper`
or Meta `apify~facebook-ads-scraper` on Ad Library URLs with the job's country), started
asynchronously and polled (`apify_run_id` stored) → per new item: cover + 4 video frames
(yt-dlp + OpenCV for TikTok, the ad's own mp4 for Meta) + ad images → Jina → thumbs to bucket
`thumbs`, ad videos/images/card images to `ad-media` → `items` + details + `ad_media` +
`frames` in one transaction (`on conflict do nothing`). `found / added / skipped` update as it
goes. The run's real Apify cost (`usageTotalUsd`) goes to `api_usage`, plus Jina's.
TikTok photo slideshows have no video: they get the cover only (as before).
Live test 2026-12-10: TikTok 5 found / 5 added ($0.001), Meta DZ 5 found / 1 added ($0.029).
