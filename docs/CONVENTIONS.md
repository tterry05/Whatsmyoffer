# Conventions

## Code

- TypeScript strict; functional React components
- Server Components unless state, effects, or browser APIs require `"use client"`
- Tailwind + existing design tokens — no new CSS-in-JS
- Small diffs; no drive-by refactors
- Direct imports (no barrel files)

## Adjusted Value (critical)

```
adjusted = grossPackage + tax + COL + benefits + flexCommute
```

When changing offer numbers in `lib/map-data.ts`, `lib/data.ts`, or `lib/negotiation-emails.ts`:

1. Every pin profile must reconcile: `gross + sum(adjustments) === displayed adjusted`
2. Map pins, breakdown panel, and static demo copy must stay aligned
3. Rebuild and visually check all demo personas

## Tax drag vs take-home vs adjusted value

The UI row labeled **"Tax drag (modeled)"** is **not** total income tax. It is a
modeled purchasing-power delta that captures how much a location's tax
environment reduces real value compared to an idealized zero-state-tax baseline
(e.g., a remote worker in WA, TX, TN, or FL).

| Term | What it means | What it is NOT |
|------|---------------|----------------|
| **Tax drag (modeled)** | Dollar drag from federal + state + local tax differences relative to a low-tax reference point | Total income tax or FICA withholding |
| **Total tax** | Federal income tax + state income tax + FICA (SS + Medicare) + local tax. Ranges 24–35% of gross at demo incomes | Not shown directly in the UI |
| **Adjusted value** | `gross + taxDrag + COL + benefits + flex` — a single purchasing-power number for apples-to-apples comparison | Not take-home pay or net pay |
| **Take-home / net pay** | Gross minus total tax minus pre-tax deductions (401k, HSA, etc.) | Not the same as adjusted value |

### Why it works this way

The product compares offers across metros. A user in Nashville (TN, no state
income tax) comparing an LA offer (CA progressive up to 9.3%) needs to see the
_marginal_ tax cost of moving — not the absolute tax bill they'd already be
paying regardless of location. Federal income tax and FICA apply everywhere, so
the tax drag row isolates the incremental penalty (or benefit) of each metro's
tax regime.

### Geography-specific notes

- **WA, TX, TN, FL, NV** — no state income tax. Tax drag for these locations
  reflects federal + FICA only, relative to an idealized no-tax baseline.
- **CA** — progressive rates up to 9.3% (12.3% above $1M). CA also has SDI
  (~1.2%) which is not modeled.
- **NY + NYC** — NY state progressive (4–6.85%) plus NYC local (3.08–3.88%).
  Combined marginal can reach ~10.7% on mid-high incomes.
- **IL** — flat 4.95%.
- **MA** — flat 5% (9% above $1M, not relevant at demo incomes).
- **DC** — progressive up to 8.5% at demo incomes.
- **CO** — flat 4.4%.

### Source citations (in product copy)

- "Tax Foundation 2026 progressive schedules" — federal and state rate tables
- "C2ER COLI quarterly benchmarks" — cost-of-living index
- "BLS employer benefit surveys" — 401k match and health premium norms

These are directional references. The product does not reproduce Tax Foundation
tables verbatim; it models purchasing-power differences using their published
rate structures.

## Map (`UsOfferMap`)

- Do **not** use `react-simple-maps` `Marker` — use `useMapContext` + manual `<g transform>`
- Null-guard projections; skip pins that fall off-map
- Coordinates in `lib/city-coordinates.ts`; nudges must stay on land
- Pins show **adjusted** value from stack, not headline gross

## Content

- FAQ: edit only `faqItems` in `lib/data.ts` (UI + JSON-LD import from there)
- Demo negotiation/AI sections are static until workspace exists
- Persona picker: name, role, offer count — no dollar amounts in picker

## SEO

- Use `pageMetadata()` / `safeJsonLd()` from `lib/seo.ts`
- No fake `SearchAction` schema
- Sitemap includes all public routes; keep `public/llms.txt` current
- Set `NEXT_PUBLIC_SITE_URL` in production

## Deploy

Vercel; `npm run build` must pass.

## Supabase

- Server-only admin client in `lib/supabase/admin.ts` — uses `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` (never `NEXT_PUBLIC_`)
- Writes go through Next.js API routes, not browser Supabase client
- Waitlist table SQL: `docs/supabase-waitlist.sql`
