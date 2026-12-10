# AXELERA worker: step 1 report

**Date:** 2026-12-10 · **Spec:** WORKER_PROMPT (message.txt), section 11 "Order of work", step 1
**Code:** `~/AI-Projects/axelera-worker` (local git, commit `817c6e7`, not pushed). This folder is a copy of that commit.

## What step 1 asked for

Skeleton: config, db pool, auth, budget, rate limit, error format, `/health`, Dockerfile. Tests for auth and budget.

## What was built

**Every request is checked in this order (`app/auth.py`, `app/ratelimit.py`, `app/budget.py`):**

1. **Shared secret.** `X-Worker-Secret` must equal `WORKER_SHARED_SECRET`, compared in constant time. Otherwise `401`.
2. **Login.** `Authorization: Bearer <jwt>` is checked with Supabase `auth.get_user`, then the user's `profiles` row (role, plan, monthly_budget_usd) is loaded. Otherwise `401 "Your session has expired. Please sign in again."`.
3. **Rate limit.** `RATE_LIMIT_PER_MINUTE` per user, using an in-memory token bucket. Otherwise `429`.
4. **Ownership.** The `search_id` must belong to the user. Otherwise `404 "Not found, or not yours."`, the same answer as for a search that doesn't exist.
5. **Admin routes.** `scores/refresh` and `index-jobs` need `role = 'admin'`. Otherwise `404`.
6. **Budget.** Before a paid call, this month's `sum(api_usage.cost_usd)` must be below `monthly_budget_usd`. Otherwise `402 "Monthly limit reached."`. Cached results are free and never blocked.
7. **Cost logging.** After a paid call, `log_usage()` inserts into `api_usage` (provider, action, units, cost_usd, ref).

**Errors (`app/errors.py`).** Always `{"error": "<code>", "message": "<plain words>"}`. The codes are:

| Status | Code |
|---|---|
| 400 | invalid_body |
| 401 | unauthenticated |
| 402 | budget_reached |
| 404 | not_found |
| 429 | rate_limited |
| 502 | provider_failed |

Messages match the dashboard's `WORKER_ERROR_MESSAGES`. Stack traces and provider error text are never sent.

**`GET /health`.** No login needed. Returns `200 {"ok":true,"db":true}`, or `503 {"ok":false,"db":false}` while the database is unreachable. The worker starts even when the database is down.

**Settings (`app/config.py`).** Secrets come from `.env` (pydantic-settings, stored as SecretStr). These come from the `app_settings` table and are cached for 5 minutes, never hard-coded:
- `usd_to_dzd`
- `score_weights`
- `likely_match_threshold`
- `min_sellers_for_stats`

**Database (`app/db.py`).** Async psycopg 3 pool, set up for the Supabase session pooler: dict rows, autocommit, and prepared statements off. Also has a `transaction()` helper.

**Logs (`app/logs.py`).** JSON lines with user_id, route, status and ms. Tokens, keys and photos are never logged.

**Storage (`app/storage.py`).** Supabase Storage helpers (download, upload, signed URL) for steps 2 and 3.

**Deployment.**
- `Dockerfile`: python:3.12-slim, runs as the non-root user `worker`, with a healthcheck.
- `docker-compose.yml`: the worker plus Caddy (HTTPS on `$WORKER_DOMAIN`), both `restart: unless-stopped`.

## Files

| File | What it is |
|---|---|
| `app/main.py` | FastAPI app (`create_app()`), access log, `/health`. Routers get added in later steps |
| `app/config.py` | Env settings and the `app_settings` cache |
| `app/db.py` | Async pool and query helpers |
| `app/auth.py` | Secret, JWT and profile checks; `admin_user`; `own_search` |
| `app/budget.py` | `spent_this_month`, `require_budget` (402), `log_usage` |
| `app/ratelimit.py` | Per-user token bucket (429) |
| `app/errors.py` | Error format and exception handlers |
| `app/logs.py` | JSON logger |
| `app/storage.py` | Supabase Storage helpers |
| `app/models.py` | Pydantic models (more are added per route) |
| `app/routes/`, `app/providers/`, `app/jobs/` | Empty for now (steps 3–6) |
| `tests/conftest.py` | Fakes for Supabase and the database, plus test routes that use the real checks |
| `tests/test_auth.py` | 13 tests: secret, JWT, ownership, admin, rate limit, error format, health |
| `tests/test_budget.py` | 5 tests: over budget → 402, cached allowed, just under the limit, token refill |
| `pyproject.toml`, `uv.lock` | Dependencies, all from the spec's stack: FastAPI, uvicorn, pydantic v2, pydantic-settings, httpx, psycopg[binary,pool], pgvector, supabase, APScheduler, tenacity, pytest, pytest-asyncio |
| `Dockerfile`, `docker-compose.yml`, `Caddyfile` | Deployment |
| `.env.example` | Every variable needed. The real `.env` is never committed |
| `README.md` | Setup, the request checks, deploy, logs, and how to rotate the secret |

## Checks run

- **18 automated tests pass** (`uv run pytest -q`), covering:
  - wrong or missing secret → 401
  - forged or missing login → 401
  - someone else's search → 404, with the same body as a search that doesn't exist
  - non-admin on an admin route → 404; admin → 200
  - the 6th request in a minute → 429, without affecting other users
  - over budget → 402 with no paid call; a cached result while over budget → 200
  - `/health` returns 200, or 503 when the database is down
- **Real SQL check** against Postgres 16 with pgvector in Docker:
  - profile lookup and search owner
  - this month's spending (last month's cost correctly left out)
  - inserting into `api_usage`
  - the `app_settings` cache
  - a transaction
- **Docker image** builds and runs as the non-root user. `/health` returns 503 with no database; an unknown route returns 404 in the error format.

## Not done yet / needed

1. **Files from the teammate:** `SUPABASE_WORKFLOW.md`, `supabase/migrations/0001_init.sql` and `0002_delivery_stats_demo_flag.sql`, and `supabase/seed/demo_seed.sql`. Step 1 used the table definitions in the repo's `lib/database.types.ts` instead and will be checked against the real migrations. Step 2 can't start without them.
2. **A Supabase project:** URL, service role key, and the session-pooler DB URL, for the worker's `.env`.
3. **A shared secret** set in both the worker and the Next.js app (`openssl rand -hex 32`).

## Next: step 2

`scripts/migrate_files.py` copies the Product Finder files (`videos.json`, `frames.json`, `vectors.npy`, `thumbs/`, `media/`) into Supabase. It can be re-run safely, has a `--dry-run` option and works in batches of 500. It then checks the row counts against the files.
