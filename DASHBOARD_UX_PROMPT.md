# Dashboard UX pass: layout shell and Overview

The dashboard works. This pass makes it **feel** like a premium SaaS: the right things at the top, nothing hidden behind a scrollbar, and numbers in the units sellers understand. Keep the brand (navy sidebar, Comfortaa, white cards, `#087FD1`). Don't change data functions or the database, only the UI layer and its copy.

## Problems seen on the current Overview (desktop, 1900 px wide)

1. **The sidebar menu scrolls inside a tiny box** with a white native scrollbar. Only 4 of the 8 links are visible (Watchlist, Suppliers, Settings and Admin are hidden), because the bottom of the sidebar (spend, language switch, profile, sign out) takes half the height.
2. **The language switch and the profile/sign-out sit at the bottom of the sidebar.** Users look for them **top right**.
3. **The Next.js dev badge ("N") covers "Sign out".**
4. **Spend is shown in US dollars ($0.00 of $5.00)** while everything else is in DA. Sellers think in **AI operations** (the pricing page promises 100 per month on Pro), not in provider dollars.
5. "Top winning products for you" shows **one big card** with a lot of empty space; Quick actions take a whole column.

## 1. Top bar (sticky, white, 72 px, thin bottom border, blur when scrolling)

Left → right:
- **Page title**, plus breadcrumbs on inner pages (e.g. `Winning products / Portable blender`).
- **Global search** (unchanged); **⌘K / Ctrl+K** focuses it. Show the shortcut hint inside the field on desktop.
- **Wilaya selector** (unchanged).
- **Language switch: a compact dropdown** showing the current code (`EN ▾`, `FR ▾`, `ع ▾`) with the options Français, العربية, English. Same behaviour as today (sets `dir`). Remove the big 3-way toggle from the sidebar.
- **Alerts bell** with an unread count (unchanged).
- **Avatar button** (initial in a gradient circle) opening a **profile menu**. It contains:
  - name, email, and a badge **"Beta · Pro features free"** (plus "Admin" for admins);
  - the **AI operations meter** (see §3);
  - Settings, Usage, **Sign out**.
  - Keyboard accessible (Esc closes it, focus is trapped while open, arrow keys move between items), and it opens toward the end side (RTL-aware).

On mobile, the top bar shows: menu button, page title, bell, avatar. Search and wilaya move into a second row that collapses on scroll.

## 2. Sidebar (navy, full height, **no inner scrollbar**)

- **Structure:** logo + collapse button at the top; the nav takes the remaining height; at the bottom, **only** a small "Beta" card (one line: *"You're in the beta: Pro features are free."*, with a link to `/#pricing`).
- **Group the links** with small uppercase labels:
  - **Discover:** Overview, Photo search, Winning products
  - **Sell:** Results, Watchlist, Suppliers
  - **Account:** Settings, Admin (admins only)
- Item height 44 px, icon 20 px, active item = solid primary pill with a white left marker (as today).
- If the window is very short, the **whole sidebar** scrolls, not the nav box. Use a thin, styled scrollbar (`scrollbar-width: thin`, navy track), never the default white one.
- **Collapsed mode** (72 px, icons only, tooltips on hover). Remember the choice in `localStorage`, wrapped in try/catch.

## 3. Usage in AI operations, not dollars

- **Sellers see:** **"AI operations: 3 / 100 this month"** with a progress bar.
  - Count = this month's `api_usage` rows where `provider = 'llm'` (ad kits and AI analyses). Put it in `lib/data/usage.ts` as `getAiOperationsThisMonth()`.
  - Limit: 100 for `beta` and `pro`, 10 for `free`. Put these constants in `lib/plans.ts` and mirror `content/pricing.ts` (Free 10 / Pro 100).
  - Bar colour: primary under 80%, amber at 80–99%, and at 100% the text *"Limit reached: contact the team for more"* (mailto).
- **Admins also see:** the dollar spend vs `monthly_budget_usd`, but only on **Settings → Usage** and **Admin → Costs**. Never in the sidebar or the Overview.
- Overview KPI tile 4 becomes **"AI operations"** (`3 / 100`), instead of "Spend vs budget".

## 4. Overview layout

- **Header row:** the greeting (smaller, 32 px) + the one-line insight on the left; on the right, the two main actions as buttons: **"New photo search"** (primary) and **"Log results"** (secondary). The Quick actions card is removed (its actions now live here).
- **KPI row:** 4 tiles, as today, with the 4th = AI operations. Tiles are clickable (watchlist → `/app/watchlist`, delivered rate → `/app/results`, searches → `/app/search`, AI operations → Settings → Usage).
- **"Top winning products for you":** full width, a **row of 4 compact cards** on desktop (2 on tablet, a horizontal scroll-snap row on mobile). Each card:
  - image 4:3 with object-contain on a soft background;
  - name, score chip, delivered %, competition chip;
  - watch star;
  - an "Illustrative" tag when needed.
- **Bottom row, 2 columns:** **Alerts** (latest 5, "See all" → watchlist) | **Your delivered rate per week** (chart, or the existing empty state).
- Nothing important should need scrolling at 1440×900: the header row, KPIs and the product row are all visible.

## 5. Small fixes everywhere

- **The Next.js dev badge:** in `next.config.ts` set `devIndicators: { position: 'bottom-right' }` (or `false`), so it never covers the sidebar.
- **Page headers:** every page uses the same `PageHeader` component (title, one-line description, actions on the right). Product page: breadcrumbs + watch + wilaya on the right.
- **Money:** DA amounts always go through `MoneyDA`. USD only appears on supplier prices (with "≈ DA" when `usd_to_dzd` is set) and the admin cost pages.
- **Focus rings** are visible on every interactive element; hit targets are ≥ 40 px.
- **Loading:** skeletons match the new layouts (top bar, product row, KPI tiles).
- **RTL:** check the top bar order, the profile menu, the sidebar groups and the drawers with Arabic selected.

## 6. Quality and order

1. Top bar + profile menu + language dropdown + dev badge fix.
2. Sidebar restructure (groups, no inner scroll, collapsed mode, beta card).
3. AI operations meter (`lib/plans.ts`, `getAiOperationsThisMonth`, tests for the count and the thresholds 80% / 100%).
4. Overview layout.
5. `PageHeader` on every page, plus the responsive pass at 360 / 768 / 1024 / 1440 and an RTL check. Then `tsc`, lint, tests and the build must pass.

Commit after each step and show me a screenshot of the Overview at 1440 px and at 390 px.
