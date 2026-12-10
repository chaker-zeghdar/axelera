# Build the AXELERA dashboard (frontend)

You are building the **seller dashboard** of AXELERA, inside the **same Next.js app as the landing page** (landing at `/`, dashboard under `/app`). A jury will score **UI/UX, code quality, and whether it works as presented**, so build fewer things that truly work rather than many half-done screens.

## 0. Read these first (in this folder)

1. `LANDING_PAGE_PROMPT.md`: product story, brand tokens, the `<Logo>` component and honesty rules. **All of it applies here.**
2. `AXELERA Brand Identity v2.pdf`: brand. Page 12 shows the intended dashboard look (navy sidebar, white cards, KPI tiles, blue bar charts).
3. `SUPABASE_WORKFLOW.md`: architecture, data flows and the **worker API contract** (section 5).
4. `supabase/migrations/0001_init.sql`: the database. **Every type you use must come from it.**
5. `refs/`: visual mood (soft blue gradients, glass cards, pill labels, generous white space).

## 1. What the dashboard must let a seller do (the demo story)

> Upload a product photo → see matching TikTok videos and Meta ads → open the product → see its **Winning score** and **delivered rate per wilaya** → compare **local and Chinese suppliers** → check **real profit in DA** → generate an **ad in Darija/Arabic/French** → later, **log delivered/returned results**, which make the score smarter.

The whole flow must work end to end in **demo mode** (mock data) first, then with Supabase.

## 2. Stack

- Next.js App Router + TypeScript (strict) + Tailwind + Framer Motion. Same tokens and Comfortaa font as the landing page; Arabic fallback IBM Plex Sans Arabic.
- `@supabase/supabase-js` + `@supabase/ssr` (cookie sessions, server and browser clients, middleware that protects `/app/*`).
- `@tanstack/react-query` for data fetching/caching, `zod` + `react-hook-form` for forms, `recharts` for charts, `lucide-react` icons, `sonner` for toasts.
- Ask before adding any other dependency.
- Types: `lib/database.types.ts`, generated from Supabase (see the workflow, section 2.7). Until the team generates it, write it by hand to match `0001_init.sql` exactly, with a header comment saying it must be replaced by the generated file.

## 3. Data layer (build this before the pages)

- `lib/supabase/client.ts`, `lib/supabase/server.ts`, `middleware.ts`: session refresh, redirects `/app/*` to `/login` when signed out, and to `/onboarding` when `profiles.onboarded = false`.
- `lib/data/*.ts`: **one typed function per query or mutation** (`getProducts(filters)`, `getProduct(id)`, `getProductScores(id)`, `createSearch(file, filter)`, `logOutcome(input)`, …). Pages call React Query hooks in `hooks/*`, which call these functions. **No Supabase calls inside components.**
- **Demo mode:** when `NEXT_PUBLIC_DEMO_MODE=true`, every function in `lib/data` returns realistic fixtures from `lib/demo/*` (typed with the same DB types), with a 300–800 ms delay. Fixtures: about 12 products across 4 categories, scores for 6 wilayas, 30 creatives (mix of TikTok and Meta), stores, 1688/Alibaba/AliExpress offers, 4 local suppliers, outcome logs and alerts. Mark every fixture `is_demo` / `is_illustrative = true`.
- Worker calls go through **Next.js route handlers** `app/api/worker/[...path]/route.ts`. They forward to `WORKER_URL` with the user's JWT and `X-Worker-Secret`. In demo mode they return fixtures. Follow the contract in the workflow doc exactly, including error codes (`402` → "Monthly limit reached" banner).
- **Realtime:** subscribe to the user's `searches` row (status), `alerts` (new badge) and `index_jobs` (admin).
- Storage: show `thumbs`/`ad-media`/`search-uploads` images through signed URLs (`createSignedUrl`, 1 hour) via a small `useSignedUrl(path)` hook. `product-images` is public.
- Money: amounts in DA are integers. Format with `Intl.NumberFormat('fr-DZ')` + " DA". Supplier prices are in USD; show "≈ X DA" only when `app_settings.usd_to_dzd` is set, otherwise USD only.

## 4. Layout and navigation

- **Sidebar** (navy `#101B73`, collapsible to icons, a bottom sheet on mobile): Logo · Overview · Photo search · Winning products · Results · Watchlist · Suppliers · Settings · (Admin, if `role = 'admin'`). At the bottom: profile chip, language switch (FR / عربي / EN), and a **monthly spend bar** (spend vs `monthly_budget_usd`).
- **Top bar:** page title, global search (products by name, `pg_trgm`-friendly `ilike`), wilaya selector (defaults to `profiles.home_wilaya_id`, applies to scores everywhere), and an alerts bell with an unread count.
- Content: `#F7F9FC` ground, white cards with radius 28px and soft blue shadows. One accent per screen.
- **RTL:** when the language is Arabic, set `dir="rtl"` on `<html>`. Use logical Tailwind classes (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`) **everywhere**, so RTL works without special cases. All UI strings go in `messages/{fr,ar,en}.ts`, typed. Build French and English fully. Arabic strings get a `// TODO: native review` marker.

## 5. Pages

Every page needs four states: **loading** (skeletons that match the layout), **empty** (friendly illustration + one clear action), **error** (plain words + retry), and **success**.

### 5.1 Auth and onboarding: `/login`, `/signup`, `/onboarding`
- Email + password with Supabase Auth, plus reset-password. Split layout: form on the left, brand gradient with the mark and the tagline on the right.
- Onboarding (3 steps, progress dots): your name and language → your **home wilaya** (searchable list of the 69, French + Arabic names) → your **categories** (multi-select chips). Saves `profiles`, sets `onboarded = true`.

### 5.2 Overview: `/app`
- Greeting ("Bonsoir, Amine") + one sentence of the day's best opportunity ("Portable blender is delivering well in Oran").
- 4 KPI tiles: Products tracked (watchlist count) · Your delivered rate (from your `outcome_logs`) · Searches this month · Spend vs budget.
- **"Top winning products for you":** top 6 by `winning_score` in your wilaya and categories, as cards (cover, name, score ring, delivered %, competition chip, "Illustrative" tag when `is_illustrative`).
- **Alerts feed** (latest 5) and **quick actions:** New photo search · Log results · Profit calculator.
- A small chart: your delivered rate per week (from your logs). If there are no logs, show the empty state "Log your first results to see this."

### 5.3 Photo search: `/app/search` and `/app/search/[id]` (the teammate's feature, upgraded)
- Big drop zone (drag & drop, click, **paste from clipboard**, camera capture on mobile). Accepts JPEG/PNG/WebP up to 10 MB. Compresses to JPEG at most 1600 px in the browser before upload.
- Source filter segmented control: All · TikTok · Meta ads.
- Flow, as in the workflow §4.1: SHA-256 → upload → insert `searches` → call the worker → **animated status steps** (Uploading → Reading the image → Matching against N frames → Done), driven by Realtime.
- **Results grid:** best-matching frame thumbnail, score as % with a **"Likely match"** badge when ≥ `likely_match_threshold`, source icon, author, plays/likes (TikTok) or days running + active badge (Meta), posted date. Sort by score / plays / days running.
- Click a result → **side drawer** (the teammate's detail panel): TikTok embedded player, or Meta ad media from `ad_media` (video/images/carousel), caption, CTA, landing link, countries, platforms, page info, "Open original" link.
- Action bar for the whole search:
  - **Find online stores:** a list of `store_results` with shop, price and link. Country selector, default DZ.
  - **Find suppliers:** tabs 1688 / Alibaba / AliExpress; offer cards with price range, MOQ, sold, rating, supplier years, badge, similarity. "Load full details" opens a drawer with price tiers table, variants, shipping, sample, services and supplier info. "Keep this supplier" saves to `product_suppliers`.
  - **Save as product:** modal (name, category) → `POST /products/from-search` → go to the product page.
- Left rail: **search history** (thumbnails, date, result count), with delete.

### 5.4 Winning products: `/app/products`
- Filters: category, wilaya (uses the top-bar value), min score slider, "only products with real seller data" toggle (`sample_orders > 0`), sort (score, delivered %, demand, newest).
- Grid/table toggle. Table columns: product, Winning score, delivered %, margin, competition, active pages, sample size ("31 orders · 3 sellers"), watch star.
- Score chip colours: ≥ 70 primary blue, 40–69 deep blue outline, < 40 grey. Never red/green alone; always show the number.

### 5.5 Product page: `/app/products/[id]` (the core screen; make it excellent)
Header: cover, name (+ Arabic name), category, watch toggle, wilaya selector, "Illustrative" tag if needed. Then a sticky tab bar with anchor links:
1. **Score:** a big score ring (count-up animation); 4 breakdown bars (Delivered, Demand, Margin, Competition, the last inverted and labelled "lower is better"); `explanation.why` as bullet chips; `explanation.next_step` as a highlighted card; "Based on N orders from M sellers in the last 90 days"; computed-at time.
2. **By wilaya:** a sortable table of `product_scores` per wilaya (score, delivered %, active pages), plus a simple **tile grid of wilayas** coloured by delivered rate (accessible: numbers inside tiles, not colour alone). Clicking a wilaya sets the page's wilaya.
3. **Creatives:** linked `items` grid (same card as search results), filter by source, sort by plays / days running.
4. **Stores:** `store_results` for the product's photo hash.
5. **Suppliers:** a **Local** tab (`local_suppliers` + `local_supplier_prices`: name, city, wilaya, price DA, MOQ, lead time, WhatsApp button `https://wa.me/213…`) and a **China** tab (1688/Alibaba/AliExpress offers). The preferred supplier is pinned at the top.
6. **Profit:** reuse `lib/profit.ts` from the landing page (same tested maths). Pre-fill the buy price from the preferred supplier, the delivery fee from the wilaya's `example_delivery_fee_da`, and the sell price from the median of your logs. Live result + verdict chip + **Save** (to `profit_calcs`) + history of saved runs.
7. **Ad kit:** language tabs (Darija · العربية · Français), tone select (Friendly · Urgent · Premium), Generate → typing animation → card with hook, body, CTA, hashtags, suggested price, target wilayas, with Copy / Favourite / Regenerate. History list below. Show the cost of each generation from `api_usage` in small text.
8. **Your results:** this product's `outcome_logs` + "Log results" button (opens the same form as 5.6).

### 5.6 Results: `/app/results`
- **"Log results" form:** product (search select), wilaya, period (start/end, default last 7 days), orders total, delivered, returned; optional: sell price, buy price, ad spend, delivery fee, return fee, channel. Validation mirrors the DB checks (`delivered + returned ≤ orders_total`, end ≥ start, no negatives). Show a live "Delivered rate: 77%" preview while typing.
- Table of your logs (filter by product/wilaya/period) with delivered-rate chips, edit/delete.
- Charts: delivered rate over time (line) and orders by wilaya (bar).
- A friendly note: *"Your numbers stay private. AXELERA only uses anonymised totals from several sellers to improve scores."*

### 5.7 Watchlist and alerts: `/app/watchlist`
- Watched products with current score, change since last visit (↑/↓ with the number), notify toggle.
- Alerts list (saturation, score up/down, trending) with read/unread, mark all as read, and a link to the product.

### 5.8 Suppliers: `/app/suppliers`
- A directory of verified local suppliers plus your own pending ones (filter: wilaya, category). Card: name, city/wilaya, categories, phone/WhatsApp, "Verified" or "Pending review" badge.
- "Add a supplier" form → `local_suppliers` (`verified = false`), and "Add a price" → `local_supplier_prices`.

### 5.9 Settings: `/app/settings`
- Profile (name, language, home wilaya, categories).
- **Usage:** this month's spend vs budget (progress bar), calls by provider (from `monthly_spend` / `api_usage`), last 20 paid calls.
- Sign out.

### 5.10 Admin: `/app/admin` (only `role = 'admin'`, otherwise 404)
- **Index jobs:** a form (source, keywords, hashtags, profiles, country, per source) → `POST /index-jobs`; jobs table with live status (Realtime), found/added/skipped, error.
- **Verify local suppliers:** a pending list with Approve / Reject.
- **Costs:** totals by provider this month, and by user.
- **Recompute scores** button → `POST /scores/refresh`.

## 6. Shared components (`components/app/*`)

`ScoreRing`, `ScoreBar`, `ScoreChip`, `DeliveredRateChip`, `IllustrativeTag`, `WilayaSelect` (searchable, FR + AR names), `CategoryChips`, `ProductCard`, `CreativeCard`, `CreativeDrawer`, `SupplierOfferCard`, `SupplierDetailsDrawer`, `LocalSupplierCard`, `StoreResultRow`, `ProfitCalculator` (shared with the landing page), `AdKitCard`, `OutcomeForm`, `KpiTile`, `EmptyState`, `ErrorState`, `PageSkeletons`, `StatusSteps`, `MoneyDA`, `SpendBar`, `AlertItem`.

Each gets typed props from the DB types, and is accessible: keyboard support, focus rings, `aria-*` on tabs, drawers and dialogs.

## 7. Motion (subtle; this is a work tool)

- Page content: `blurIn` + stagger from `lib/motion.ts` (shared with the landing page), but faster (0.4s).
- Score rings and KPI numbers count up once when they come into view.
- Search status steps animate between states; results fade in in a stagger.
- Drawers slide from the end side (RTL-aware). Hover lift 2px on cards.
- Respect `prefers-reduced-motion`.

## 8. Honesty and quality rules

- Anything with `is_demo` / `is_illustrative` shows the `IllustrativeTag`. Never present demo numbers as real.
- Every score shows its sample size. If `sample_orders = 0`, show **"Not enough delivery data yet"**, never a made-up delivered rate.
- No fake users, reviews or partner logos. External names (TikTok, Meta, 1688, Alibaba, AliExpress) appear as plain text labels/links, not brand logos.
- Responsive at 360 / 768 / 1024 / 1440 px. Tables become cards on mobile.
- Lighthouse Accessibility ≥ 95 on the main pages. No console errors. ESLint + Prettier clean. No `any`.
- **Tests (Vitest):** `lib/profit.ts`; the outcome form validation; the demo-mode data functions return objects that match the DB types; the `useSignedUrl` hook.
- Never commit keys. The service role key never appears in this app.

## 9. Order of work (show me after each step)

1. Data layer: Supabase clients, middleware, `database.types.ts`, demo fixtures, `lib/data/*`, worker route-handler proxy (demo responses). Layout shell: sidebar, top bar, i18n, RTL switch.
2. Auth + onboarding.
3. **Photo search** (5.3) end to end in demo mode.
4. **Product page** (5.5) with all 8 sections.
5. Overview, Winning products, Results.
6. Watchlist/alerts, Suppliers, Settings, Admin.
7. Switch demo mode off and test against the real Supabase project with 2 test accounts (check that A can't see B's searches or logs).
8. Polish pass: states, responsive, RTL, accessibility, tests. Update `README.md` with how to run, demo mode, what is illustrative, and known limits.
