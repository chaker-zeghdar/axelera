# AXELERA

**Find, source and sell the products that actually get delivered in Algeria.**
*Intelligence. Accelerated.*

![AXELERA dashboard, Overview (demo mode, illustrative data)](docs/screenshot.png)

## What it does

AXELERA is an AI product-intelligence tool for Algerian online sellers who sell on Facebook,
Instagram and TikTok with cash on delivery (COD).

- **Find:** a photo search across TikTok videos and Meta ads, and a list of winning products
  per category and wilaya.
- **Source:** local wholesalers plus 1688 / Alibaba / AliExpress offers, and import partners.
- **Sell:** a profit calculator in DA, an AI ad kit (Darija, Arabic, French), and results
  tracking (delivered / returned).

The **Winning score** (0–100) combines demand, delivered rate, margin after delivery and
returns, and competition. In COD commerce an order is only a sale once it is paid at the door,
so the delivered rate weighs most. The wilaya selector covers all **69 wilayas** (the 58
official ones and the 11 created in 2026); how precise a wilaya's score is depends on how much
delivery data exists there, and the app says so.

**Live:** https://axelera.online <!-- TODO (coworker): confirm the URL -->

## Architecture

| Part | Tech | Folder |
|---|---|---|
| Web app (landing page + dashboard) | Next.js (App Router), TypeScript, Tailwind, React Query | `web/` |
| Worker (paid APIs, secrets, scoring, scheduled jobs) | Python, FastAPI | `worker/` |
| Database, auth, storage | Supabase: Postgres + pgvector, Row Level Security | `supabase/migrations/0001–0007` |

The browser only talks to Supabase (protected by RLS) and to the web app. The web app calls the
worker server-side with a shared secret; only the worker holds the Supabase service role key.
Details: [docs/architecture.md](docs/architecture.md).

## Repo map

```
web/          Next.js app: landing page (/) and dashboard (/app). See web/README.md
worker/       FastAPI worker: search, suppliers, ad kit, scores, index jobs. See worker/README.md
supabase/     SQL migrations (apply in order) and an optional demo seed
docs/         architecture.md, brand/ (brand identity PDF), screenshot.png
```

## Run locally

**Web**

```bash
cd web
npm ci
cp .env.example .env.local   # NEXT_PUBLIC_DEMO_MODE=true runs on built-in demo data, no keys needed
npm run dev                  # http://localhost:3000
```

**Worker**

```bash
cd worker
uv sync
cp .env.example .env         # Supabase service role key, API keys, shared secret
uv run uvicorn app.main:app --reload --port 8000
```

**Database:** in a Supabase project, apply `supabase/migrations/0001_init.sql` to
`0007_import_partners_chat.sql` in order. `supabase/seed/demo_seed.sql` adds illustrative demo
data (optional).

## Tests

```bash
cd web && npm test           # Vitest: pricing and profit maths, forms, demo data vs the schema
cd worker && uv run pytest -q
```

## Honesty notes

- **Real vs illustrative:** in demo mode, and wherever data is sample data, the UI shows an
  "Illustrative" tag. Product mockups on the landing page are illustrative. There are no
  testimonials, user counts or partner logos.
- **Creatives index:** the TikTok / Meta creatives come from a research and demo index
  collected via Apify. It is not a live feed of every ad.
- **Pricing:** Free and Pro plans are shown, but no payment is taken during the beta. Every
  beta account gets the Pro features for free.
- **Wholesaler marketplace:** shown as "Coming soon". Wholesalers can only join a waitlist.
- **AI ad kit:** the worker route needs an LLM API key; see the status table in
  `worker/README.md`.

## Team

| Name | Role |
|---|---|
| TODO | TODO |
| TODO | TODO |
| TODO | TODO |
| TODO | TODO |
| TODO | TODO |

## Brand

Brand identity: [docs/brand/](docs/brand/).
