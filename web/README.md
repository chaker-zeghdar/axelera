# AXELERA: landing page and dashboard

Marketing landing page for **AXELERA** (GDGC E-commerce Ideathon 2026, Algeria).
Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS v4 · Motion · Lenis · lucide-react · zod.

## Run

```bash
npm install
npm run dev          # http://localhost:3000
npm run build && npm start
npm test             # Vitest: profit and pricing maths, waitlist and sign-up params, demo data vs schema
npm run lint         # ESLint (Prettier-compatible)
npm run typecheck
npm run format       # Prettier (format:check in CI)
```

Set `SITE_URL` (e.g. `https://axelera.dz`) in production so canonical, Open Graph, robots and
sitemap URLs are absolute and correct. It defaults to `http://localhost:3000`.

The Open Graph image fetches Comfortaa from Google Fonts **once at build time**, the same way
`next/font` does. Offline builds still work: the image falls back to the default font.

## Dashboard (`/app`, in progress: steps 1–6 of 7)

The seller dashboard lives in the same app. Copy `.env.example` to `.env.local`.

- `NEXT_PUBLIC_DEMO_MODE=true` runs everything on fixtures (`lib/demo`): no Supabase, no worker,
  300–800 ms simulated latency. Demo changes (logged results, watched products…) last for the
  browser tab (sessionStorage). "Reset demo data" in the banner restores the fixtures.
  To see the worker's error states, run `sessionStorage.setItem("axl-demo-simulate", "402")`
  in the console (also `429`, `502`); remove the key to stop.
- With demo mode off, set the Supabase URL and anon key, plus `WORKER_URL` and
  `WORKER_SHARED_SECRET` (server-only). The service role key never belongs in this app.

Done so far:

- **Auth and onboarding** (`/login`, `/signup`, `/reset-password`, `/onboarding`): email and
  password with Supabase Auth. Auth emails land on `/auth/callback`; in Supabase, add
  `<site>/auth/callback` to the allowed redirect URLs. Forms use react-hook-form with a small
  local zod resolver (`lib/forms`). In demo mode any email and password work, and sign-up
  goes through onboarding.
- **Photo search** (`/app/search`, `/app/search/[id]`): drop, pick, paste or take a photo; it
  is re-encoded in the browser (JPEG, ≤ 1600 px, no EXIF), hashed, uploaded, then matched by
  the worker. Status follows the `searches` row live (Realtime), then: matches (sort by score,
  plays, days running), a detail drawer, online stores, suppliers (with full details and
  "Keep"), and "Save as product". In demo mode the photo's hash picks which demo product it
  "matches": the matching itself can't run without the worker.
- **Product page** (`/app/products/[id]`): header (watch, page wilaya), a sticky section nav,
  then 8 sections: score (ring, 4 parts, why, next step, sample size), by wilaya (sortable
  table and a 69-tile delivered-rate grid; a click sets the page's wilaya), creatives, online
  stores, suppliers (yours with the preferred one pinned, local wholesalers with WhatsApp,
  China offers), profit (the landing page's `lib/profit.ts`, pre-filled by
  `lib/productProfit.ts`, saved runs), ad kit (language, tone, typing animation, favourites,
  cost per kit from `api_usage`) and your results with the shared "Log results" form
  (`components/app/OutcomeForm.tsx`, validated by `lib/forms/outcomeSchema.ts` against the
  `outcome_logs` checks). Stores and China suppliers need a photo search of the product to
  ask the worker; without one, cached results show with a link to search.
- **Overview** (`/app`): greeting with the best opportunity in your wilaya, 4 KPI tiles
  (watchlist, your delivered rate, photo searches this month, spend vs budget), your top 6
  products, quick actions, the latest alerts and your delivered rate per week.
- **Winning products** (`/app/products`): category chips, minimum score, "only real seller
  data" (`sample_orders > 0`), 4 sorts, grid or table (table from 768 px; it shows the sample
  size and a watch star). The wilaya is the one in the top bar.
- **Results** (`/app/results`): log, edit and delete your results (the same form, with a
  product picker), filter by product, wilaya and period, delivered rate per week (line) and
  orders by wilaya (bar), both drawn with recharts from `lib/outcomeStats.ts` and each with a
  screen-reader table. `/app/results?log=1` opens the form directly.
- **Watchlist** (`/app/watchlist`): watched products with score, change since your last
  visit, delivered rate and an alerts switch; alerts with All / Unread and "Mark all as read".
  The schema keeps no score history, so "last visit" is remembered per browser
  (`lib/watchSeen.ts`, localStorage): a new device shows no change until its second visit.
- **Suppliers** (`/app/suppliers`): verified local wholesalers plus your own pending ones,
  filtered by wilaya and category; "Add a supplier" (`verified = false`) and "Add a price"
  (`local_supplier_prices`), validated by `lib/forms/supplierSchema.ts`.
- **Settings** (`/app/settings`): profile (name, language, home wilaya, categories), this
  month's spend vs budget, calls by provider, your last 20 paid calls, sign out.
- **Admin** (`/app/admin`, `role = 'admin'` only, otherwise 404): index jobs (form →
  `POST /index-jobs`, live table), recompute scores (`POST /scores/refresh`), supplier review
  and this month's costs by provider and by user. The migration has no delete policy on
  `local_suppliers`, so outside demo mode "Reject" marks the row with a note and hides it
  (`REJECTED_NOTE` in `lib/data/sourcing.ts`); an admin delete policy would be cleaner.

Layers, from the database up:

| Path                                                 | What it is                                                                                                   |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `lib/database.types.ts`                              | DB types. **Hand-written stand-in**: replace with `supabase gen types` output                                |
| `lib/types.ts`                                       | CHECK-constraint unions, narrowed rows, JSON shapes, UI composites                                           |
| `lib/supabase/*`, `proxy.ts`                         | Browser/server clients; `proxy.ts` (Next 16's name for middleware) refreshes the session and guards `/app/*` |
| `lib/data/*`                                         | One typed function per query or mutation; each has a demo branch. Components never call Supabase             |
| `lib/demo/*`                                         | Fixtures (12 products, 9 categories, the 69 wilayas, 30 creatives, …) and the in-browser demo store          |
| `lib/worker/contract.ts`, `app/api/worker/[...path]` | Worker API contract (zod) and the proxy route that adds the JWT and secret                                   |
| `hooks/*`                                            | React Query hooks over `lib/data`                                                                            |
| `messages/{fr,ar,en}.ts`                             | Typed UI strings (French is the source shape; Arabic awaits native review)                                   |
| `components/app/*`                                   | Shell (sidebar, top bar, mobile sheet) and shared dashboard components                                       |

`npm test` also checks every demo data function against `supabase/migrations/0001_init.sql`
(columns, NOT NULL, CHECK values, demo flags), so fixtures can't drift from the schema.

## Structure

```
app/
  layout.tsx            fonts (Comfortaa + IBM Plex Sans Arabic fallback), metadata, lang/dir
  page.tsx              assembles the sections
  globals.css           brand tokens (from the brand book), utilities, content-visibility
  opengraph-image.tsx   1200×630 OG image (navy gradient, logo, tagline), prerendered
  icon.svg              favicon
  robots.ts, sitemap.ts
  api/waitlist/         POST endpoint for the waitlist forms (general and wholesaler lists)
components/
  brand/                Logo (+ LogoMark), MotionLines
  ui/                   Button, Magnetic, Pill, IllustrativeTag, Card, Reveal, CountUp,
                        ScoreRing, AnimatedNumber, SectionHeading, Icon, ScrollLink
  landing/              one file per section, in page order (Pricing.tsx + PricingExtras.tsx:
                        wholesaler band and "Not ready yet?" waitlist block)
  landing/hero/         dashboard mock, satellites, parcels, floating tags, background
  landing/features/     the six bento cards
  landing/calculator/   slider + number field
  landing/shared/       AdCopyCard (used in How it works and Languages)
  providers/            SmoothScroll (Lenis + Motion reduced-motion config)
content/
  landing.ts            all page copy, typed, grouped by locale
  pricing.ts            pricing section copy and plan feature lists, typed
  samples.ts            Darija / Arabic / French ad samples
  wilayas.ts            the 69 wilayas
lib/
  profit.ts (+ test)    COD profit maths used by the calculator
  waitlist.ts (+ test)  shared zod schema for the form and the API
  pricing.ts (+ test)   Pro prices, yearly saving, monthly equivalent, DA formatting, sign-up links
  signupPlan.ts (+ test) reads ?plan / ?billing on /signup (unknown values ignored)
  motion.ts             shared variants (blurIn, fadeIn, stagger, tilt constants)
  i18n.ts               locales + text direction (RTL-ready for `ar`)
  format.ts             deterministic DA / % formatting (no hydration mismatches)
  algeriaDots.ts        dot map of Algeria (projection + point-in-polygon)
  useScrollToSection, useReducedMotionSafe, useMediaQuery, useTypewriter, site
```

## Calculator maths

For 100 orders at refusal rate `r`, with buy price `B`, sell price `S`, delivery fee `D`,
ad cost per order `A` and return fee `R`:

- delivered = 100 × (1 − r)
- revenue = delivered × S
- costs = delivered × (B + D) + 100 × A + refused × R
- profit per delivered order = (revenue − costs) / delivered
- break-even refusal rate = (S − B − D − A) / (S − B − D + R), clamped to 0–100 %

Verdict: **loss** if profit ≤ 0, **thin** if profit per delivered order is under 10 % of the sell
price, otherwise **worth testing**. These are assumptions to agree on with the team.

## Waitlist

`POST /api/waitlist` validates with the same schema as the form: email (required),
Algerian mobile `05/06/07` + 8 digits (optional), wilaya from the list (optional), plus a
honeypot field, and `source`: `"landing"` (default) or `"wholesaler"` (the "Join the
wholesaler list" dialog). One entry is kept per email and list. It always answers `201` for valid input, so it never reveals whether an
email is already registered.

**Placeholder storage:** entries go to `data/waitlist.json` (gitignored). That only works on
a server with a writable disk, not on serverless hosting. Swap in the real backend
(database / CRM) before launch: see the TODO in `app/api/waitlist/route.ts`.

## Pricing (beta, no payment)

The pricing section (`#pricing`) follows `LANDING_PRICING_PROMPT.md`:

- **Free:** 0 DA, forever. **Pro:** 4,990 DA / month or 55,000 DA / year. The page shows
  "Save 4 880 DA" (12 × 4,990 − 55,000) and "≈ 4 583 DA per month, billed yearly"
  (55,000 / 12, rounded down). Both are computed in `lib/pricing.ts` and tested.
- **Beta:** nothing is charged. The Pro price is struck through with "Free during beta".
  There is no payment form, no card field and no checkout.
- Plan buttons go to `/signup?plan=free` or `/signup?plan=pro&billing=monthly|yearly`. The
  sign-up page only shows a line about the plan; `profiles.plan` stays `beta` and is never
  written from the browser.
- **Wholesaler marketplace:** shown as **Coming soon** (5 % only on completed sales). Its
  button only adds the visitor to the wholesaler waitlist.
- The ribbon on Pro says **Recommended**, a design label, not a usage claim.

**To confirm with the team:** the Free-plan limits are a proposal
(`// TODO: confirm with the team` in `content/pricing.ts`):

- Winning products list: top 10 per category
- 5 photo searches per month
- 10 AI operations per month
- 1 watchlist product

**Placeholder:** the "Contact the team" email (`contactEmail` in `lib/site.ts`,
`// TODO: real contact email`).

## Illustrative content and placeholders

Every number inside a product mockup is sample data and carries an **Illustrative** tag.
No statistic on the page is a real measurement, and there are no testimonials and no
third-party logos.

**Illustrative (sample data, tagged on the page)**

- Hero dashboard: product names, Winning scores, delivered rates, DA profits, weekly chart.
- Hero satellites: Portable blender · score 87, delivered rate 82 %, +640 DA / order,
  "38 pages selling in Oran — try Sétif".
- How it works: niche chips, ranked list, the profit receipt (+890 DA), the ad copy card.
- Features: score breakdown (87; demand 84, delivered 82, margin 76, competition 61),
  wilaya map percentages, saturation alert, supplier card (El Eulma wholesaler, 1 900 DA),
  photo → launch kit, "learns from every parcel" feed.
- Languages: the blender ad in Darija, Arabic and French, suggested price 3 900 DA, target wilayas.

**Example values (editable by the visitor, labelled "example")**

- Calculator defaults (buy 1 900, sell 3 900, ad 450 DA, refusal 20 %, …) and the wilaya
  delivery fees (Alger 400 DA … Tamanrasset 1 200 DA). Check these against current courier prices.

**Needs review before the demo**

- `content/samples.ts`: Darija and Arabic copy, marked
  `// TODO: review by a native Algerian speaker`.
- Comparison table: our own assessment of "global ad-spy tools" and "guesswork", with no
  named competitors. The team should agree on each tick and "partial".
- FAQ and pricing promises ("no card needed", "we'll tell you before any charge", "your
  data stays anonymised", the data sources and the privacy answer): product commitments
  the team must confirm are true.
- The Free-plan limits (see Pricing above).

**Placeholders**

- Footer: About, Contact, Privacy and Terms are shown as "Soon" (no pages yet). A Privacy
  page is needed before collecting real sign-ups.
- Footer line "Made in Algeria for the GDGC E-commerce Ideathon 2026".
- Waitlist storage (see above). `SITE_URL` must be set for production.

## Accessibility and motion

- Semantic landmarks, one `h1`, no skipped heading levels, skip link, visible focus ring.
- The nav, FAQ accordion, ad-copy tabs (arrow keys), calculator and form are fully
  keyboard-operable. Form errors are linked with `aria-describedby`, and focus moves to the
  first invalid field and to the success message.
- `prefers-reduced-motion`: no parallax, tilt, blur or idle float. Content fades in and
  anchor jumps are instant.
- Text meets WCAG AA contrast. Small white text sits on the `deep` token (#063C9B). The
  primary blue (#087FD1) is used for large text, icons and accents only, because white on
  primary is 4.2:1.

## Performance notes

- Sections below the fold use `content-visibility: auto`. `useScrollToSection` renders them
  all before measuring a jump target, so anchor links land exactly.
- Idle animations run only while on screen, and blur-in reveals clear their `filter` when
  they finish. A leftover `blur(0px)` forces Chrome to re-layerize the page on every
  animation frame.
- The hero paragraph (the LCP element) starts faint and blurred, never invisible, so it
  counts as painted at first render.
- Don't wrap sections in `<Suspense>`: React streams large boundaries out of order, so a
  later section paints first and then shifts (CLS 1.0 on mobile).

### Lighthouse (production build, localhost, Lighthouse 12)

|         | Performance | Accessibility | Best practices | SEO |
| ------- | ----------- | ------------- | -------------- | --- |
| Desktop | 98          | 100           | 100            | 100 |
| Mobile  | 71          | 100           | 100            | 100 |

Measured after the pricing update (mobile ranged 66–71 over five runs). Mobile performance
is still below 90: Total Blocking Time is about 0.45–0.65 s (down from 0.8–1.3 s), mostly the
cost of hydrating a motion-heavy page on a throttled phone CPU, and Lighthouse's simulated
LCP is about 4.7 s (the hero paragraph, all render delay). CLS is 0. The Supabase client is
not in the landing page's initial scripts: the signed-in check loads it after hydration.
