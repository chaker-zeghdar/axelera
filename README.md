# AXELERA — landing page

Marketing landing page for **AXELERA** (GDGC E-commerce Ideathon 2026, Algeria).
Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Motion (Framer Motion) · Lenis · lucide-react.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
npm run lint       # ESLint (+ Prettier compatibility)
npm run format     # Prettier
npm run typecheck
npm test           # Vitest (calculator maths — added in step 4)
```

## Structure

```
app/
  layout.tsx          fonts (Comfortaa + IBM Plex Sans Arabic fallback), metadata, lang/dir
  page.tsx            assembles the sections
  globals.css         brand tokens (from the brand book) + utilities
  icon.svg            favicon (mark on a navy rounded square)
components/
  brand/              Logo (+ LogoMark), MotionLines
  ui/                 Button, Magnetic, Eyebrow (Pill), IllustrativeTag, Card, Reveal, CountUp, ScoreRing
  landing/            one file per section (Navbar, Hero, …)
  landing/hero/       hero parts: dashboard mock, satellites, parcels, floating tags, background
  providers/          SmoothScroll (Lenis + Motion reduced-motion config)
content/
  landing.ts          ALL page copy, typed and grouped by locale
lib/
  motion.ts           shared motion variants (blurIn, fadeIn, stagger, tilt constants)
  i18n.ts             locales + text direction (RTL-ready for `ar`)
  useScrollToSection  smooth anchor scrolling with nav offset + focus management
  useReducedMotionSafe hydration-safe prefers-reduced-motion
```

## Honesty rules

Every number inside a product mockup is sample data and carries an **Illustrative** tag.
A full list of illustrative content and placeholders will be kept here before the demo.

### Illustrative / placeholder (so far)

- Hero dashboard: product names, Winning scores, delivered rates, DA profits, weekly chart.
- Hero satellites: Portable blender · score 87, delivered rate 82%, +640 DA / order, "38 pages selling in Oran — try Sétif".
- Sections after the hero are temporary placeholders (step 2 preview).
