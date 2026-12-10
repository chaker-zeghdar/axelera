# Landing page update: CTAs, sign in / sign up, pricing (beta, no payment)

Update the existing landing page in `web/` (Next.js). Read `LANDING_PAGE_PROMPT.md` again for the brand, the motion system and the **honesty rules**. They all still apply. Don't redesign what exists; extend it in the same style.

## 1. The decisions (from the team's business model)

- **Model:** freemium + subscription.
- **Free:** essential tools, free forever.
- **Pro:** **4,990 DA / month**, or **55,000 DA / year**. The yearly price is 12 × 4,990 = 59,880 DA, so it saves 4,880 DA (about 8%). Show "Save 4,880 DA", **not** a rounded percentage.
- **Pro AI usage:** **100 AI operations per month**. More → "Contact the AXELERA team".
- **Wholesalers:** listing is free, and AXELERA earns **5% only on completed sales** between sellers and local wholesalers. **This marketplace is not built yet**, so it is shown as **"Coming soon"**, never as a working feature.
- **Beta:** nothing is charged now. No payment form, no card fields, no checkout. Every beta account gets Pro features free.

## 2. Navbar and CTAs

- **Navbar (desktop):** keep the section links and add **Pricing** (anchor `#pricing`). Right side: a text link **"Sign in"** → `/login`, and the primary pill **"Start free"** → `/signup`.
- **Navbar (mobile sheet):** the same two actions at the bottom, full width.
- **Signed-in visitors:** if a Supabase session exists (read it client-side with the existing browser client, or pass it from the server layout), replace both buttons with **"Open dashboard"** → `/app`. `proxy.ts` already redirects `/login` and `/signup` to `/app` for signed-in users. Keep that as the safety net.
- **Hero:**
  - primary CTA **"Start free"** → `/signup`;
  - secondary CTA **"See how it works"** (unchanged);
  - under the buttons, a small note: *"Free during the beta · No card needed"*.
- **Final CTA section:** primary **"Start free"** → `/signup`, secondary **"See pricing"** → `#pricing`.
- **Replace the existing Early access section.** Keep the waitlist form, but move it into a small block under the pricing cards: *"Not ready yet? Leave your email and we'll keep you posted."*, using the same `/api/waitlist` route and validation.
- Pass the chosen plan to sign-up: `/signup?plan=free` or `/signup?plan=pro&billing=monthly|yearly`. The sign-up page reads it and shows a small line above the form:
  - for `free`: *"You're joining the free plan."*
  - for `pro`: *"Beta: you get Pro free while the beta lasts."*

  **Don't** store or change `profiles.plan` from the browser. It is protected by a trigger and stays `beta` for now.

## 3. Pricing section (`components/landing/Pricing.tsx`, id `pricing`)

Place it after the Comparison section and before the FAQ. Use the same section header pattern (eyebrow pill `Pricing`, H2 with one word in `--primary`):

- H2: **"Simple pricing, in dinars."**
- Sub: *"Start free. Upgrade when AXELERA pays for itself. During the beta, everything is free."*

**Billing toggle:**
- a segmented control **Monthly / Yearly**, with a small "Save 4,880 DA" pill on Yearly;
- default Monthly;
- keyboard accessible (`role="radiogroup"`);
- the price animates (count-up) when it changes.

**Two cards (Free | Pro), centred, equal height. Pro is highlighted** (Apptics style: navy or blue-gradient card, "Most popular" ribbon):

| | **Free** | **Pro** |
|---|---|---|
| Price | **0 DA** forever | **4,990 DA / month**, or **55,000 DA / year** (≈ 4,583 DA/month, billed yearly) |
| Beta badge | — | Price shown **struck through** + badge **"Free during beta"** |
| For | Testing the waters | Sellers who launch products every month |
| CTA | "Start free" → `/signup?plan=free` | "Start Pro free" → `/signup?plan=pro&billing=…` |

**Feature lists.** Put them in `content/pricing.ts`, typed. The **Free limits are a team proposal** (`// TODO: confirm with the team`):
- **Free:**
  - Winning products list (top 10 per category);
  - Winning score with breakdown;
  - Profit calculator in DA;
  - 5 photo searches per month;
  - 10 AI operations per month;
  - 1 watchlist product.
- **Pro:**
  - Everything in Free;
  - Full Winning products list, every category and wilaya;
  - Unlimited photo searches *(fair use)*;
  - Suppliers: local wholesalers + 1688 / Alibaba / AliExpress;
  - **100 AI operations per month** (ad kits in Darija, Arabic, French);
  - Saturation and score alerts;
  - Results tracking (delivered / returned);
  - Priority support from the team.
- Under the Pro list: *"Need more than 100 AI operations? Contact the team."* → `mailto:` link, with the address from `lib/site.ts` (`// TODO: real contact email`).

**Notes under the cards** (small, muted):
- *"Beta: no payment is taken. We'll tell you before any charge, and you can stay on Free."*
- *"Prices in Algerian dinars (DA)."*

**Wholesalers band** (full width, soft blue, under the notes):
- title **"Are you a wholesaler?"**;
- text *"List your products for free and reach sellers across Algeria. AXELERA earns 5% only on sales completed through the platform."*;
- badge **"Coming soon"**;
- button **"Join the wholesaler list"**. It opens the waitlist form with `source = 'wholesaler'`. Extend the zod schema and the route to accept `source: 'landing' | 'wholesaler'`; the `waitlist.source` column already exists.

**Motion:** the same `blurIn` + stagger; the Pro card lifts 4px on hover; respect reduced motion.

## 4. Copy elsewhere that must change

- **FAQ, "How much will it cost?":** *"Free during the beta. After the beta: a Free plan forever, and Pro at 4,990 DA per month or 55,000 DA per year. No payment is taken during the beta."*
- **FAQ, add "What counts as an AI operation?":** *"One generation: an ad kit in one language, or one AI analysis. Pro includes 100 per month."*
- **Comparison table,** row "Price in DA, made for small sellers": keep ✓ for AXELERA.
- Remove any leftover text that says pricing is undecided or "Fair pricing in DA comes later".
- Update the Open Graph/metadata description only if it mentions early access.

## 5. Honesty rules (as before)

- Never show a feature as live if it isn't: the wholesaler marketplace is **"Coming soon"**.
- No fake "most chosen by X sellers" or user counts. "Most popular" is a design label; if you prefer to be strict, use **"Recommended"** instead.
- No payment UI of any kind during the beta.

## 6. Quality

- **i18n:** all new strings go in the landing content files (FR/EN now, AR-ready, RTL-safe logical classes). Format prices with `Intl.NumberFormat('fr-DZ')` + " DA".
- **Tests (Vitest):**
  - yearly saving = 59,880 − 55,000 = 4,880;
  - monthly-equivalent display = 4,583;
  - waitlist schema accepts `source: 'wholesaler'` and rejects other values;
  - sign-up reads the `plan` / `billing` params safely (unknown values are ignored).
- **Accessibility:** cards are `<article>` with headings; the struck-through price has `aria-label` "Pro, 4,990 dinars per month, free during beta"; the toggle works with keyboard and screen readers.
- Responsive at 360 / 768 / 1024 / 1440; on mobile the Pro card comes first.
- Lighthouse stays ≥ 90; no console errors; `tsc`, lint, prettier and tests pass.

## 7. Order of work

1. Navbar + hero + final CTA links, and the signed-in "Open dashboard" state.
2. `content/pricing.ts` + the Pricing section + toggle + tests.
3. Wholesaler band + waitlist `source`, FAQ and copy updates, sign-up `plan` banner.
4. Responsive, accessibility and Lighthouse pass. Update the README (list the Free-plan limits as "to confirm"). Commit after each step and show me.
