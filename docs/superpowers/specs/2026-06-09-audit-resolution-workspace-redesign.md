# Audit Resolution & Workspace Redesign — Design Spec

**Date:** 2026-06-09
**Status:** Approved
**Input:** 3 audit reports (QA acceptance, UX roadmap, PRD gap analysis)

## Executive Summary

Resolve all audit findings and redesign the workspace from a vertical section stack into a **map-first spatial dashboard** with priority-weighted adjusted value math.

**What the audits got wrong (verified):**
- `proxy.ts` is correct Next.js 16 convention — not dead code. Confirmed via `.next/dev/server/middleware.js` referencing `[project]/proxy.ts [middleware]`.
- DB pricing defaults ($15/1500 cents, 10 reports) were already fixed via migrations `20260606230000` and `20260606240000`.

**What remains (open gaps from all 3 audits):**
- 16 SEO/content routes return 500 (lucide-react SSR)
- Workspace is admin-panel flat vs landing's premium UX
- Settings missing password change form
- No offer reorder UI
- Priorities are binary checkboxes, not weighted sliders
- No teaser loading indicator
- No map visualization in workspace
- 6 enrichment categories running on seed data fallbacks
- Offer form exposes ~16% of specified fields
- Enrichment fan-out lacks per-category isolation

## Architecture

**5 sequential phases, one commit each:**

| Phase | Name | Files | Effort |
|-------|------|-------|--------|
| 0 | Fix lucide-react SSR | 7 files | S |
| 1 | Map-first workspace redesign | WorkspaceDashboard + new components | L |
| 2 | Priority-weighted adjusted value | Math engine, priority schema, sliders UI | M |
| 3 | Gap fixes | Settings, types, WorkspaceDashboard | M |
| 4 | Enrichment live upgrades | production-provider.ts, Trigger tasks | L |

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind CSS 4, Supabase, Trigger.dev v3, Gemini API, Stripe

## Phase 0 — Fix SSR Blocker

**Problem:** lucide-react uses `createContext()`. 7 files import icons in Server Components without `"use client"`.

**Fix:** Add `"use client"` to each file:
- `app/terms/page.tsx`
- `app/privacy/page.tsx`
- `app/compare/page.tsx`
- `app/compare/[slug]/page.tsx`
- `app/guides/page.tsx`
- `app/guides/[slug]/page.tsx`
- `components/seo/ContentHeader.tsx`

**Verification:** `npm run build` must pass. All 16 routes return 200.

## Phase 1 — Map-First Workspace Redesign

### Layout (desktop)

```
┌─────────────────────────────────────────────────────────┐
│  [Workspace name]                    [Settings] [Logout] │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  ┌─ Offer Cards ─┐  ┌────────── USA MAP ──────────┐    │
│  │  ★ Offer A     │  │    ★ San Francisco           │    │
│  │    $142,300    │  │        ↗ adjusted            │    │
│  │    [↑][↓][✎][✕]│  │                              │    │
│  │                │  │    ★ Austin                  │    │
│  │    Offer B     │  │                              │    │
│  │    $126,780    │  │    ★ New York                │    │
│  │    [↑][↓][✎][✕]│  │                              │    │
│  │                │  │                              │    │
│  │  [+ Add Offer] │  │                              │    │
│  └────────────────┘  └──────────────────────────────┘    │
│                                                          │
│  ┌── Priority Sliders ──────────────────────────────┐   │
│  │  ≡ Compensation ████████░░ 25%    ≡ Benefits ██ 12%│  │
│  │  ≡ Location     ████████░░ 25%    ≡ ...          │   │
│  └──────────────────────────────────────────────────┘   │
│                                                          │
│  ┌─ Teaser Ranking ───────┐ ┌─ Decision Pass CTA ──┐   │
│  │  #1 Offer A  $142,300  │ │  Unlock full report   │   │
│  │  #2 Offer B  $126,780  │ │  $15 · 10 reports     │   │
│  │                         │ │  [Get Decision Pass]  │   │
│  └─────────────────────────┘ └───────────────────────┘   │
│                                                          │
│  ┌─ Negotiation · AI Export · Complete Journey ─────┐   │
│  └──────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

### Component tree

```
WorkspaceDashboard (RSC wrapper — data fetch, auth check)
├── WorkspaceMapView (client — map + sidebar + priorities)
│   ├── OfferSidebar (client — cards, reorder, add/edit/delete)
│   │   ├── OfferCard (client — rank badge, amounts, actions)
│   │   └── OfferFormModal (client — full form, parse button)
│   ├── WorkspaceOfferMap (client — UsOfferMap adapted for user offers)
│   │   └── MapPinDetail (client — breakdown on pin click)
│   └── PrioritySliders (client — drag-ranked sliders w/ weights)
├── TeaserSection (client — table + paywall pitch)
│   └── DecisionPassCTA (client — Stripe Checkout trigger)
├── NegotiationSection (client)
├── AIExportSection (client)
└── CompleteJourneySection (client)
```

### Design system propagation from landing

- Ink background: `bg-[#050507]`
- Gold accents: `text-[#d9af4d]`, glow: `shadow-[0_0_16px_rgba(217,175,77,0.12)]`
- Surfaces: `bg-white/[0.03]` with `backdrop-blur-sm`
- Typography: Fraunces (hero numbers), Inter (body), JetBrains Mono (data)
- Ambient radial gradients around map container
- SignalBadge with tone detection from landing
- getRankTheme for gold/silver/bronze/rose

### Map reuse

- `UsOfferMap` patterns: manual `<g transform>`, no `Marker`, null-guard projections, skip off-map pins
- `lib/city-coordinates.ts` for geocoding (supplemented with user-entered city/state)
- Pin shows adjusted value from stack, not headline gross
- Map pin click opens breakdown panel (SignalBadge, adjustments, source disclosures)

## Phase 2 — Priority-Weighted Adjusted Value

### 8 Fixed Categories (from PRD §5 field groups)

| # | Category | Drives |
|---|----------|--------|
| 1 | Compensation | Base salary, bonus, equity, signing, commission, raise cadence |
| 2 | Benefits | Health premium, 401k match, dental/vision, HSA/FSA, life/disability |
| 3 | Work Structure | PTO, remote/hybrid/in-person, hours, flexibility, sabbatical |
| 4 | Location & COL | Tax drag, COL delta, housing, food, transport indexes |
| 5 | Commute | Commute time/cost, commuter benefits |
| 6 | Role & Growth | Title, level, trajectory, team size, brand, company stage |
| 7 | Healthcare & Family | Healthcare access, schools, parental leave, childcare |
| 8 | Quality of Life | Crime, air quality, walkability, culture, job security |

### Math

Each category gets a weight (0-100 normalized to 0-1). Default: equal (12.5% each).

```text
adjusted = grossPackage 
         + (tax * w_location)
         + (COL * w_location)
         + (benefits * w_benefits)
         + (flexCommute * w_commute)
         + (roleGrowthAdjustment * w_role)
         + (healthcareFamilyAdjustment * w_healthcare)
         + (qolAdjustment * w_qol)
```

With equal weights, this is mathematically equivalent to the current formula. As weights differ, categories with higher weight have amplified adjustment impact.

### New files

- `lib/math/priority-weights.ts` — types, defaults, normalize
- `lib/math/adjusted-value.ts` — extend to accept `PriorityWeights`
- `components/workspace/PrioritySliders.tsx` — drag-ranked sliders

## Phase 3 — Gap Fixes

- **Password change:** Add form to settings reusing `updatePasswordAction`
- **Offer reorder:** Up/down arrows on OfferCard, Server Action updates `offer_order`
- **Priorities standardization:** Remove `{ items: [...] }` wrapper, flat JSONB array
- **Teaser loading:** `isGenerating` state, "Generating…" button text + spinner
- **StaleBanner test:** Add component test
- **State cleanup:** Remove per-page `getUser()` checks (proxy.ts handles auth centrally)

## Phase 4 — Enrichment Live Upgrades

| Category | Current | Target |
|----------|---------|--------|
| Benefits benchmark | KFF 2024 seed | BLS Employee Benefits Survey API |
| Local economy | Derived COL fallback | BLS LAUS + Census ACS |
| Quality of life | State seed data | Walk Score API + FBI Crime + EPA AirNow |
| Healthcare access | Commonwealth Fund seeds | CMS Provider Data API |
| Schools/family | NCES state proxy seeds | NCES district-level API |

- **Fan-out refactor:** `Promise.all` → `batch.triggerByTaskAndWait` for per-category isolation
- **Form expansion:** Expose benefits, work structure, and commute fields in OfferFormModal

## Edge Cases

- **Empty workspace (no offers):** Map shows centered US + "Add your first offer" prompt
- **Single offer:** Map shows single pin, no ranking comparison
- **City not geocoded:** Sidebar shows offer, map omits pin, badge: "Location unknown"
- **Enrichment unavailable:** Pins show adjusted value without signals, degraded badge
- **All-zero weights:** Prevented — fallback to equal weights on submit
- **Stale report:** Existing banner behavior preserved, map/cards update immediately

## Verification

```bash
npm run build    # Must pass after each phase
npm run lint     # Clean
npx vitest run   # All tests pass
```

## Spec Self-Review

- No placeholders or TBDs
- No internal contradictions: map patterns from landing, math extends current formula
- Scope is focused: 5 phases, each independently shippable
- Requirements are unambiguous: exact categories, exact files, exact formula
