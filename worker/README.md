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
| 3 | `/search`, `/stores`, `/suppliers`, `/supplier-details` | – |
| 4 | `/products/from-search`, `/ad-kit` | – |
| 5 | Winning score, `/scores/refresh`, alerts, scheduler | – |
| 6 | `/index-jobs` | – |
| 7 | Deploy | – |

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
