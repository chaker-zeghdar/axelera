# Build the AXELERA landing page

You are building the marketing landing page for **AXELERA**, our hackathon SaaS (GDGC E-commerce Ideathon, Algeria). It will be shown to a jury that scores **UI/UX, code quality, and whether it works as presented**. It must look like a premium, funded startup — and every claim on it must be honest.

## 0. Read these first (in this folder)

1. `AXELERA Brand Identity v2.pdf` — logo, colours, type, tone, mockups. Follow it strictly.
2. `refs/f0709d587d46c1ae2b92072d4ffeb657.jpg` — **Apptics**: layout + section rhythm reference (floating pill nav, centred hero with an inline icon in the headline, small pill "eyebrow" labels above every section title, bento feature cards with live mini-UI inside them, numbered step cards, ROI calculator, comparison table, blue pricing block, FAQ grid in 2 columns, giant faded wordmark in the footer).
3. `refs/téléchargement (6).png` — **Gabrun**: hero treatment (bright blue gradient hero, glassy floating UI cards at the bottom of the hero, centred headline with one word highlighted in blue), soft grid lines behind sections, a centred "hero card" per section with small satellite cards around it.
4. `refs/0edd87c831e189b1d78e59a3b0039957.jpg` — **Kids Academy**: sky/cloud soft gradient atmosphere, rotated floating pill tags (`#writing`, `#Art work`) scattered around the headline, primary CTA + "Watch video" secondary CTA.
5. `refs/Recording 2026-12-09 233303.mp4` — **animation reference** (a "Maily" Framer template promo). You probably can't watch it, so here is what it shows:
   - The whole page is shown in **3D perspective**: sections arrive tilted back (rotateX ≈ 25–35°) and straighten to flat as they scroll into view.
   - **Floating 3D objects** (glossy white envelopes) drift around the hero with slow parallax at different depths.
   - **Blur-in reveals**: headings and cards enter from `blur(12px) + opacity 0 + translateY(24px)` to sharp.
   - A section with **colourful glossy pill tags** ("IT-Team", "Work", "Design") floating around a centred headline ("Categorization? Done for you!").
   - Testimonial cards in a slightly tilted grid, a "Works with your favourite tools" **orbit/cloud of small logo chips**, FAQ accordion, 3-tier pricing, and a **giant blue brand wordmark** at the very bottom.
   - Fast, smooth, premium motion with slight motion blur between scenes. Nothing bouncy or cartoonish.

Take the **mood and motion** from these references. Do not copy their text, logos, or layouts pixel for pixel — the result must be our own design.

## 1. What AXELERA is (the story the page must sell)

**Problem.** Algerian online sellers (Facebook, Instagram and TikTok pages) pick products by guesswork and by copying other pages. Most buyers pay **cash on delivery**, so an order only becomes a sale when the parcel is **accepted and paid at the door**. A product with lots of likes can still lose money: the seller pays for stock, ads, delivery **and** return fees on refused parcels. Delivery price and speed also change **by wilaya**.

**Solution.** AXELERA is an AI platform that tells sellers **which products actually get delivered and paid in Algeria**, **where to buy them**, and **how to sell them**.

- **Find:** products ranked by a **Winning score** = demand + **delivered rate** + margin + competition, per wilaya.
- **Source:** local wholesalers vs. import, buy price, minimum quantity, plus a **real-profit calculator** (buy price + ad cost + delivery fee for the wilaya + cost of returns).
- **Sell:** AI generates ready-to-post ad copy in **Darija, Arabic and French**, a suggested price and target wilayas.
- **Learns:** sellers log delivered / returned outcomes, and the score gets smarter for everyone (anonymised).

**What makes us different.** Global "ad spy" tools rank products by likes and are built for Shopify sellers abroad, priced in dollars. We rank by **what gets delivered**, in **DA**, **per wilaya**, with **Darija**.

**Brand line:** *Intelligence. Accelerated.*
**Voice:** clear, confident, precise. Explain the why, then recommend the next move. Intelligent but never cold, fast but never rushed, trustworthy but never stiff.

## 2. Honesty rules (non-negotiable — the jury disqualifies for fake claims)

- **No invented statistics.** No "10,000+ sellers", no "95% accuracy", no "+40% profit", no market-size numbers.
- **No fake testimonials, user avatars or reviews.** Replace any testimonial section with something true (see section 7).
- **No third-party logos implying partnership** (Yalidine, ZR Express, Meta, TikTok, banks…). If you mention them, use plain text such as "Designed around how COD delivery works in Algeria". Never use their logos.
- Every number shown inside a product mockup (scores, DA amounts, bars) must carry a small **"Illustrative"** tag. The only real numbers on the page come from the visitor's own inputs in the calculator.
- Pricing is **not decided**. Show an **Early access** offer (see section 7). Do not invent prices.
- Darija / Arabic sample copy must be short and natural. Put every sample string in `content/samples.ts` with a `// TODO: review by a native Algerian speaker` comment.

## 3. Tech stack and setup

- **Next.js 14+ (App Router) + TypeScript + Tailwind CSS + Framer Motion** (`motion`). Add **Lenis** for smooth scrolling.
- Icons: **lucide-react**.
- No other UI kits. Build components ourselves (clean, typed, reusable).
- Before creating anything, **inspect this folder**. If a Next.js app already exists, add the landing page at `/` inside it. Otherwise create one at `./web`.
- All page copy goes in `content/landing.ts` (typed objects), not hard-coded in JSX, so we can translate it later.
- i18n-ready: structure copy by locale (`en` now). Add `dir` support so an `ar` locale renders RTL later. Do not build the Arabic version now, but don't block it.
- Folder suggestion: `app/page.tsx`, `components/landing/*` (one file per section), `components/brand/Logo.tsx`, `components/ui/*` (Button, Pill, Card, Tag, Reveal), `lib/motion.ts` (shared variants), `content/*`.
- Write a short `README.md` covering how to run it and the structure.

## 4. Brand tokens (from the brand PDF — use exactly)

```
--primary:    #087FD1   /* logo, buttons, highlights */
--navy:       #101B73   /* headlines, dark grounds */
--deep:       #063C9B   /* gradients, depth */
--light:      #EAF4FF   /* soft panels */
--soft-white: #F7F9FC   /* page ground */
--white:      #FFFFFF   /* cards */
--accent:     #5BB4F5   /* sparingly, mostly on dark grounds */
Gradient: linear-gradient(135deg, #087FD1 0%, #063C9B 55%, #101B73 100%)
Ratio: ~50% white/light, 30% blue, 15% navy, 5% accent
```

- **Font: Comfortaa** (`next/font/google`, weights 300–700). Headings Comfortaa 700 with tight tracking (`-0.02em`). Body Comfortaa 400/500, line-height ~1.7. Small labels in UPPERCASE with wide tracking (`0.2em`), 11–12px, weight 700.
- Comfortaa has no Arabic glyphs, so set **IBM Plex Sans Arabic** as the Arabic fallback in the font stack.
- Radius: cards 28px, tiles 22px, pills fully rounded.
- Shadows: soft and blue-tinted (`0 30px 60px -30px rgba(16,27,115,.35)`). No hard black shadows.
- Ground: `#F7F9FC` with very faint grid lines (Gabrun style) behind some sections.

### Logo (use this exact SVG, make it a `<Logo>` component)

The mark is two rounded A strokes; the second is pushed forward and crosses over the first with a small gap, forming an X. Wordmark: "AXELERA" in Comfortaa 700, letter-spacing `0.09em`, with **the X coloured `--primary`** (or `--accent` on dark).

```svg
<svg viewBox="0 0 118 100" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <mask id="axl-cut" maskUnits="userSpaceOnUse">
      <rect x="-10" y="-10" width="140" height="120" fill="#fff"/>
      <path d="M46 90 L74 14 L102 90" stroke="#000" stroke-width="19" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    </mask>
  </defs>
  <path d="M16 90 L44 14 L72 90" stroke="#101B73" stroke-width="13" fill="none" stroke-linecap="round" stroke-linejoin="round" mask="url(#axl-cut)"/>
  <path d="M46 90 L74 14 L102 90" stroke="#087FD1" stroke-width="13" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
```

- Props: `variant: "light" | "dark" | "mono"`. Light uses navy + primary. Dark uses white + accent. Mono uses one colour for both strokes.
- Use `useId()` for the mask id so several logos can sit on one page.
- Also generate `app/icon.svg` (favicon) from the mark on a navy rounded square.

## 5. Page structure — section by section

Every section opens with a small **eyebrow pill** (white pill, 1px border, tiny blue dot + uppercase label), then an H2 where **one key word is set in `--primary`** (sometimes with an inline mini icon tile, like Apptics' "Subscription [icon] Powerhouse"), then one line of muted sub-copy.

### 5.1 Navbar
- A floating glass pill centred at the top (blur backdrop, white/70, thin border). It shrinks slightly and gains a shadow after 40px of scroll.
- Left: `<Logo>`. Centre: How it works · Features · Calculator · Pricing · FAQ (anchor links, smooth scroll, active-section underline). Right: dark navy pill **"Get early access"**.
- Mobile: a hamburger opens a full-width sheet.

### 5.2 Hero (the "wow" moment)
- Background: a sky gradient from `--primary` (top) through `--accent` to `--light`/white (bottom), with soft blurred white "cloud" blobs (Kids Academy) and very faint forward-leaning **motion lines** (parallel diagonal strokes, an element from the brand PDF).
- Eyebrow pill: `Built for Algerian online sellers · COD-ready`.
- H1 (white, Comfortaa 700, ~72–88px desktop, 2 lines): **"Stop guessing. Sell what gets delivered."** Highlight "delivered" with a soft glow underline in `--accent`.
- Sub (white/85, max 560px): *"AXELERA ranks products by what Algerian buyers actually accept at the door, shows you where to buy them, and writes your ad in Darija. Intelligence. Accelerated."*
- CTAs: a primary white pill with navy text **"Find my next winning product →"** (scrolls to the calculator or opens the early-access form), and a secondary glass pill with a play icon **"See how it works"** (scrolls to How it works).
- **Floating tags** (rotated −8° to 10°, glass pills, slow bobbing at different speeds/delays): `#DeliveredRate`, `#Oran`, `#Sétif`, `#Darija`, `#COD`, `#WinningScore`, `#Alger`. Hide most of them on mobile.
- **Hero visual** at the bottom of the hero (Gabrun + Maily): a large dashboard card shown in **3D perspective** (`rotateX(28deg)`) that **straightens to 0°** and scales up as you scroll (use `useScroll` + `useTransform`). Glass satellite cards float around it with parallax:
  - Product card: product photo placeholder (simple illustrated shape, no stock photos of people), name "Portable blender" (illustrative), **Winning score 87** with a circular gauge.
  - "Delivered rate" card: a bar or ring, `82%` → tag "Illustrative".
  - "Real profit / order" card: `+640 DA` → "Illustrative".
  - "Saturation alert" chip: "38 pages selling in Oran — try Sétif" → "Illustrative".
  - The main dashboard inside: sidebar (Overview, Products, Suppliers, Ad kit, Results), a list of 4 product rows with score bars, a small weekly chart.
- Add 2–3 **floating 3D brand objects** (Maily envelopes, our version): glossy, softly shaded **parcel boxes** with the AXELERA mark, built in CSS/SVG with gradients and highlights (no 3D libraries needed). They drift with parallax depth.

### 5.3 "The old way vs. the AXELERA way"
- A two-column contrast.
  - **Left, "The guessing game"** (muted, slightly desaturated, small red/amber accents): a vertical flow — Copy a page that looks busy → Buy stock → Pay for ads → Orders come in → Parcels refused at the door → Pay delivery and returns → Repeat. Each step is a small card that **dims as you scroll**.
  - **Right, "With AXELERA"** (bright, blue): Pick your niche and wilaya → See products ranked by delivered rate → Check real profit before you buy → Launch with an AI ad kit → Log results, and the score learns.
- One honest line underneath: *"In cash-on-delivery commerce, an order isn't a sale until it's paid at the door. We built AXELERA around that."*

### 5.4 How it works (4 numbered steps, Apptics style)
- Large faded numbers `01–04` behind each card. Each card has a mini-UI on the right:
  1. **Tell us what you sell.** Niche + wilaya selector chips. *"Pick your category and where you deliver."*
  2. **See what really wins.** A ranked list with Winning score badges. *"Products ranked by demand, delivered rate, margin and competition."*
  3. **Know your real profit.** A mini calculator receipt (buy price, ads, delivery, returns, = profit). *"Before you buy stock, not after the returns."*
  4. **Launch in minutes.** An ad-copy card with language tabs (Darija / العربية / Français). *"Your ad, written in the words your buyers use."*
- A scroll-linked progress line connects the steps and fills in `--primary` as you scroll.

### 5.5 Features bento grid ("Everything you need to pick, source and sell")
Six cards in an asymmetric bento (two large cards, four small). Each holds a small **live** UI that animates when it enters view:
1. **Delivered score (large):** a product card with score ring counting up to 87, and a breakdown with 4 thin bars — Demand, Delivered, Margin, Competition.
2. **Wilaya map (large):** a stylised Algeria map built from a simple SVG of dots or hexagons (no copyrighted map assets; a generic dot-grid shape is fine) with 5–6 glowing wilaya dots. Hovering a dot shows a tooltip "Oran · delivered 78% · Illustrative".
3. **Saturation alert:** a notification card sliding in: "Too many pages in Oran. Sétif is wide open."
4. **Supplier finder:** two rows, "Local wholesaler · El Eulma" vs "Import", with buy price, minimum quantity and delivery time (illustrative).
5. **Photo → launch kit (AI):** drop-zone illustration → product name → ad copy streams in with a typewriter effect.
6. **Learns from every parcel:** a delivered/returned toggle and a tiny score that nudges up — *"Log outcomes and the score gets smarter for everyone (anonymised)."*

### 5.6 Interactive profit calculator (real, working — key demo moment)
- Title: **"Know your real profit before you buy stock."** Eyebrow: `Calculator`.
- Inputs (sliders + number fields, DA): Buy price, Selling price, Ad cost per order, Delivery fee (with a **wilaya dropdown** that pre-fills an example fee, marked "example fee, edit it"), Return / refusal rate (%), Return fee.
- Outputs, live with animated counters:
  - Profit per **delivered** order.
  - Profit for **100 orders** after refusals.
  - Break-even refusal rate.
  - A verdict chip: 🟢 "Worth testing" / 🟠 "Thin margin" / 🔴 "Loses money at this refusal rate".
- Maths (put it in `lib/profit.ts` with unit tests in `lib/profit.test.ts` using Vitest):
  - `delivered = orders × (1 − refusalRate)`
  - `revenue = delivered × sellPrice`
  - `costs = delivered × (buyPrice + deliveryFee) + orders × adCostPerOrder + (orders − delivered) × returnFee`
  - Assumption: returned stock is resold, so buy price only counts on delivered units. Show this assumption as a small note under the result.
  - `profit100 = revenue − costs` with `orders = 100`
  - Break-even refusal rate: solve `profit = 0` for `refusalRate`, clamped to 0–100%.
- Under it: *"This is the calculation AXELERA runs for every product, with real delivery data."*

### 5.7 "Darija? Arabic? French? Done for you." (the Maily pill-tags moment)
- A centred big headline with glossy, colourful **3D pill tags floating around it** (brand blues plus 2–3 soft accent hues allowed only here: mint, amber, coral): `Darija`, `العربية`, `Français`, `Prix suggéré`, `Wilayas cibles`, `Hook`.
- Below it: an **ad-copy demo card** with 3 language tabs. Clicking a tab re-types a short sample ad (from `content/samples.ts`) with a typewriter effect and a "Copy" button that really copies to the clipboard (with a toast).

### 5.8 Comparison table ("Why AXELERA, not another ad-spy tool")
Columns: **AXELERA** (highlighted blue column, like Apptics), **Global ad-spy tools**, **Guesswork & Facebook groups**. Rows:
- Ranks by delivered & paid orders, not likes
- Built around cash on delivery
- Per-wilaya insights
- Real profit in DA (delivery + returns)
- Local supplier options
- Ad copy in Darija, Arabic, French
- Price in DA, made for small sellers

Use ✓ / ✕ / "Partial". Be fair: give global tools ✓ on "Large ad database" as an extra row, which makes the table more credible.

### 5.9 Who it's for (replaces testimonials — honest)
Four cards from the brand book, each with an icon and one line of benefit:
- E-commerce brands and online sellers: *"Test fewer products, win more often."*
- Growth and marketing teams: *"Ad copy and targets in minutes."*
- Founders who need answers fast: *"One score, one next step."*
- Analysts who want AI, not spreadsheets: *"The why behind every score."*

### 5.10 Early access (instead of invented pricing)
- A blue gradient block (Apptics pricing style) with motion lines.
- Left: **"Free while we're in beta."** *"Early sellers get full access and help shape the score. Fair pricing in DA comes later, and you'll hear it first."*
- Right: a white card titled **"Early access"** with a checklist (Winning score, Profit calculator, Supplier finder, AI ad kit in 3 languages, Saturation alerts) and an **email + phone (optional) + wilaya** form.
- Validation: email required; Algerian phone format `0[5-7]XXXXXXXX` if filled. Submits to `POST /api/waitlist` (a route handler that validates with **zod** and appends to `data/waitlist.json` for now; add a TODO to swap for the real backend).
- Success state: a confetti-free, elegant check animation, then *"You're on the list. We'll reach out on WhatsApp or email."*

### 5.11 FAQ (2-column accordion, Apptics style)
Write honest answers:
- What is a Winning score?
- Where does the delivery data come from? *(Sellers' own logged results and, where delivery companies allow it, connected accounts. Everything is anonymised. Be honest that connections are in progress.)*
- Do I need a Shopify store? *(No — built for Facebook, Instagram and TikTok sellers too.)*
- Does it work for my wilaya?
- Is my data shared with other sellers? *(Only anonymised, aggregated outcomes.)*
- Can it guarantee a product will sell? *(No tool can. AXELERA lowers the risk of a bad pick.)*
- How much will it cost?
- Which languages does the AI write in?

### 5.12 Final CTA + footer
- Big centred CTA: **"Your next winning product is already being delivered somewhere. Find it first."** Buttons: "Get early access" + "Try the calculator".
- Footer: logo, short line, link columns (Product, Company, Legal placeholders), *"Made in Algeria for the GDGC E-commerce Ideathon 2026"*, and a **giant faded "AXELERA" wordmark** across the bottom (Apptics/Maily) that slides up and sharpens on reveal.

## 6. Motion system (Framer Motion — premium, calm, fast)

- Shared variants in `lib/motion.ts`:
  - `blurIn`: `{opacity:0, y:24, filter:'blur(12px)'}` → `{opacity:1, y:0, filter:'blur(0px)'}`, 0.7s, ease `[0.22, 1, 0.36, 1]`.
  - `stagger` for children: 0.08s.
- **3D tilt-in on scroll** for the hero dashboard and the bento grid container (perspective 1200px, rotateX 25° → 0°).
- **Parallax** floating objects and tags (`useScroll` + `useTransform`, different depth factors).
- **Idle float**: tags bob 6–10px over 4–7s with random delays.
- **Count-up numbers** when in view (score 87, calculator results).
- Magnetic hover on primary CTAs (a subtle 4–6px follow). Cards lift 4px with a stronger shadow on hover.
- Marquee: a slow, infinite row of **feature chips** (not logos): Delivered score · Wilaya insights · Real profit · Local suppliers · Darija ad copy · Saturation alerts.
- Respect `prefers-reduced-motion`: disable parallax, tilt and floats; keep simple fades.
- 60fps: animate only transform/opacity/filter; use `will-change` sparingly; no layout thrash.

## 7. Quality bar (the jury checks this)

- Fully responsive: 360px, 768px, 1024px, 1440px. Test each section at all four widths.
- Accessibility: semantic landmarks, one `h1`, ordered headings, visible focus rings (accent), alt text, contrast AA (navy/blue on white passes per the brand book), full keyboard support for accordions and tabs, `aria-live` on calculator results.
- Performance: Lighthouse ≥ 90 on Performance, Accessibility, Best Practices and SEO. Optimise images with `next/image`; prefer SVG/CSS illustrations.
- SEO: metadata, Open Graph image (navy gradient + logo + "Intelligence. Accelerated."), favicon.
- Clean code: typed props, no `any`, small components, ESLint + Prettier passing, no console errors.
- Never copy code or assets from the reference sites or GitHub templates. Write it all ourselves.

## 8. Order of work

1. Inspect the folder and read the brand PDF and refs. Set up the project, tokens, fonts, `<Logo>`, and base UI components.
2. Build Navbar + Hero (with the scroll tilt) **first**, then show me.
3. Build the remaining sections in page order, committing after each.
4. Calculator logic + tests, waitlist API.
5. Motion polish, responsive pass, accessibility pass, Lighthouse.
6. In `README.md`, list what is illustrative or a placeholder, so the team can review it before the demo.

Ask me before adding any dependency not listed here, or before changing any brand token.
