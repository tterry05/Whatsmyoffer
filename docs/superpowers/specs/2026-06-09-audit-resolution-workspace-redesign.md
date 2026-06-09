# Audit Resolution & Workspace Redesign — Design Spec

**Date:** 2026-06-09
**Status:** Approved (revised after fresh-context review)
**Input:** 3 audit reports (QA acceptance, UX roadmap, PRD gap analysis)
**Review findings incorporated:** 21 issues (6 blockers, 8 major, 7 minor)

## Executive Summary

Resolve all audit findings and redesign the workspace from a vertical section stack into a **map-first spatial dashboard** with priority-weighted adjusted value math.

**What the audits got wrong (verified against source code):**
- `proxy.ts` is correct Next.js 16 convention — not dead code. Confirmed via `.next/dev/server/middleware.js` referencing `[project]/proxy.ts [middleware]`.
- DB pricing defaults ($15/1500 cents, 10 reports) were already fixed via migrations `20260606230000` and `20260606240000`.
- `trigger/run-full-enrichment.ts` already uses `batch.triggerByTaskAndWait` — no fan-out refactor needed.
- `StaleBanner` lives at `components/workspace/StaleBanner.tsx` (not `components/report/`), signature is `{ onRerun?: () => void }` (no `isStale` prop).
- `getRankTheme` is a private function in `InteractivePersonaMap.tsx` — must be extracted to shared lib.
- `lib/city-coordinates.ts` exports `getPinCoordinates(location, remoteIndex)` not `getCityCoordinates(city, state)`.
- `UsOfferMap` uses `useMapContext().projection` for coordinate projection — raw coordinates won't work.
- `OfferFormModal` does not exist — the offer form is inline in WorkspaceDashboard.tsx.

**What remains (open gaps from all 3 audits):**
- 16 SEO/content routes return 500 (lucide-react SSR — but note metadata constraint)
- Workspace is admin-panel flat vs landing's premium UX
- Settings missing password change form
- No offer reorder UI (needs both Server Action + UI)
- Priorities are binary checkboxes (5 old keys), not weighted sliders (8 new categories)
- No teaser loading indicator
- No map visualization in workspace
- 6 enrichment categories running on seed data fallbacks
- Offer form exposes ~16% of specified fields

## Architecture

**5 sequential phases, one commit each.** Execution via subagent-driven-development (fresh subagent per task with spec + code quality review).

| Phase | Name | Key files | Primary challenge |
|-------|------|-----------|-------------------|
| 0 | Fix lucide-react SSR | 8 files (6 pages + ContentHeader + new wrapper) | Metadata constraint — pages export `pageMetadata()` |
| 1 | Map-first workspace redesign | WorkspaceDashboard + 5 new components + rank-theme lib | Coordinate projection, geocoding fallback, component extraction |
| 2 | Priority-weighted adjusted value | Math engine, priority schema, sliders UI, migration | 5→8 category migration for existing data |
| 3 | Gap fixes | Settings, types, WorkspaceDashboard, reorder action | Password action signature mismatch, auth cleanup safety |
| 4 | Enrichment live upgrades | production-provider.ts, new providers | API auth, rate limits, response parsing |

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind CSS 4, Supabase, Trigger.dev v3, Gemini API, Stripe, react-simple-maps (us-atlas for topography), lucide-react (icon wrapper pattern)

## Phase 0 — Fix SSR Blocker

**Problem:** `lucide-react` uses `createContext()`. 6 pages + `ContentHeader` import icons in Server Components without a client boundary. **Constraint:** These pages export `pageMetadata({...})` — Client Components cannot export `metadata`.

**Fix: Create a thin client-bounded icon wrapper component.** Each page imports the wrapper instead of lucide-react directly. The wrapper is `"use client"` and re-exports icons. Pages remain Server Components and keep their `export const metadata`.

**New file:** `components/seo/SeoIcons.tsx` — `"use client"` wrapper re-exporting all icons used by SEO pages (ArrowLeft, ArrowRight, FileText, Shield, Calculator, MapPin, Scale, ChevronRight, ShieldAlert, ThumbsDown, ThumbsUp, BookOpen, Calendar, Clock).

**Modified files:** 6 page files replace `import { X } from "lucide-react"` with `import { X } from "@/components/seo/SeoIcons"`. `ContentHeader.tsx` adds `"use client"` (doesn't export metadata, safe).

**Verification:** `npm run build` must pass. All 16 routes return 200. `export const metadata` still works (verify with React DevTools or view page source for `<title>`).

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
│  │  Compensation ████████░░ 25%    Benefits ████ 12% │   │
│  │  Location     ████████░░ 25%    ...               │   │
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
WorkspaceDashboard (RSC wrapper — data fetch, auth, adjusted value computation)
├── WorkspaceMapView (client — map + sidebar + priorities)
│   ├── OfferSidebar (client — cards, reorder, add/edit/delete)
│   │   ├── OfferCard (client — rank badge, amounts, actions)
│   │   └── OfferForm (client — extracted from WorkspaceDashboard inline form)
│   ├── WorkspaceOfferMap (client — UsOfferMap adapted for user offers)
│   │   └── MapPinDetail (client — breakdown on pin click, reuses SignalBadge)
│   └── PrioritySliders (client — sliders w/ weights, no drag until Phase 2+)
├── TeaserSection (client — table + paywall pitch)
│   └── DecisionPassCTA (client — Stripe Checkout trigger)
├── NegotiationSection (client)
├── AIExportSection (client)
└── CompleteJourneySection (client)
```

### Map implementation (critical — follows UsOfferMap patterns exactly)

**Do NOT** build a standalone ComposableMap. Reuse the existing `UsOfferMap` component with adapted pin data. Or, if building separately:

1. Import dynamically: `const WorkspaceOfferMap = dynamic(() => import("./WorkspaceOfferMap"), { ssr: false, loading: () => <MapSkeleton /> })`
2. Use `useMapContext().projection` to project `[lng, lat]` → SVG `[x, y]` (same as UsOfferMap's `projectCoordinates`)
3. Use `getPinCoordinates(location: string, remoteIndex?: number)` from `lib/city-coordinates.ts` with format `"${city}, ${state}"`
4. For cities not in `CITY_COORDINATES`: call a forward-geocoding API (OpenStreetMap Nominatim — free, no key) and cache the result. If geocoding fails, omit the pin and render a "Location unknown" badge on the offer card.
5. Distinguish empty-state cases: "no offers" (CTA to add) vs "offers exist but can't be mapped" (informational message).

### Design system propagation from landing

- Ink background: `bg-[#050507]`
- Gold accents: `text-[#d9af4d]`, glow: `shadow-[0_0_16px_rgba(217,175,77,0.12)]`
- Surfaces: `bg-white/[0.03]` with `backdrop-blur-sm`
- Typography: Fraunces (hero numbers), Inter (body), JetBrains Mono (data)
- Ambient radial gradients around map container
- SignalBadge with tone detection from landing (already exported)
- **getRankTheme extracted to `lib/rank-theme.ts`** (currently private in InteractivePersonaMap.tsx)

### New shared library file

Extract `getRankTheme` from `components/InteractivePersonaMap.tsx` into `lib/rank-theme.ts`:

```typescript
export interface RankTheme {
  badge: string;
  glow: string;
  icon: string;
  rankText: string;
  fill: string;
  stroke: string;
  text: string;
}

export function getRankTheme(rankIndex: number): RankTheme {
  if (rankIndex === 0) return { badge: "...", glow: "text-brand-teal", icon: "text-brand-teal", rankText: "#1 best adjusted value", fill: "#...", stroke: "#...", text: "#..." };
  if (rankIndex === 1) return { badge: "...", glow: "text-brand-gold", icon: "text-brand-gold", rankText: "#2 strong contender", fill: "#...", stroke: "#...", text: "#..." };
  if (rankIndex === 2) return { badge: "...", glow: "text-white/70", icon: "text-brand-text", rankText: "#3 competitive option", fill: "#...", stroke: "#...", text: "#..." };
  return { badge: "...", glow: "text-brand-rose", icon: "text-brand-rose", rankText: `#${rankIndex + 1} trailing option`, fill: "#...", stroke: "#...", text: "#..." };
}
```

The InteractivePersonaMap should import from `lib/rank-theme` instead of its private function.

## Phase 2 — Priority-Weighted Adjusted Value

### 8 Fixed Categories (from PRD §5 field groups)

| # | Key | Label | Drives |
|---|-----|-------|--------|
| 1 | compensation | Compensation | Base salary, bonus, equity, signing, commission, raise cadence |
| 2 | benefits | Benefits | Health premium, 401k match, dental/vision, HSA/FSA, life/disability |
| 3 | workStructure | Work Structure | PTO, remote/hybrid/in-person, hours, flexibility, sabbatical |
| 4 | locationCOL | Location & COL | Tax drag, COL delta, housing, food, transport indexes |
| 5 | commute | Commute | Commute time/cost, commuter benefits |
| 6 | roleGrowth | Role & Growth | Title, level, trajectory, team size, brand, company stage |
| 7 | healthcareFamily | Healthcare & Family | Healthcare access, schools, parental leave, childcare |
| 8 | qualityOfLife | Quality of Life | Crime, air quality, walkability, culture, job security |

### Migration from old 5-key model

Old model: `WorkspacePriorityKey[]` with keys `["compensation", "location", "growth", "family", "worklife"]` stored as JSONB.

New model: `PriorityWeights` (Record of 8 keys → number, stored as flat JSONB).

Migration read path:
- If priorities are old checkbox-style array → map to new weights: matched keys get `100/5` (20% each), unmapped new keys (workStructure, commute, roleGrowth, healthcareFamily, qualityOfLife) get 0 → normalize to sum 100.
- If priorities are already `PriorityWeights` shape → use directly.
- If priorities are null → use `createDefaultWeights()`.

Migration write: Server Action saves in new `PriorityWeights` format. No backward read needed after migration — all reads go through the compatibility layer.

### Math

Each category weight (0-100 → normalized to 0-1). Default: equal (12.5% each).

```text
adjusted = grossPackage 
         + (tax * w_locationCOL)
         + (COL * w_locationCOL)
         + (benefits * w_benefits)
         + (flexCommute * w_commute)
         + (roleGrowthAdjustment * w_roleGrowth)
         + (healthcareFamilyAdjustment * w_healthcareFamily)
         + (qolAdjustment * w_qualityOfLife)
```

**Computation location:** Page data layer (`app/(app)/workspace/[workspaceId]/page.tsx`) calls `computeWeightedAdjustedValue(offer, workspaceWeights ?? createDefaultWeights())` for each offer before passing to components. Components receive pre-computed `adjustedValue` as a prop.

## Phase 3 — Gap Fixes

- **Password change:** Add form to settings reusing `updatePasswordAction`. **Note:** `updatePasswordAction(password: string)` only accepts new password — extend to verify current password via `supabase.auth.signInWithPassword()` before calling `updateUser()`, or document the tradeoff that Supabase session auth already proves identity.
- **Offer reorder:** Create `reorderOfferAction(workspaceId, offerId, direction: 'up'|'down')` Server Action that atomically swaps `offer_order` with adjacent offer. Add to `app/(app)/workspace/actions.ts`. Wire Up/Down arrows on OfferCard.
- **Priorities standardization:** Remove `{ items: [...] }` wrapper. Migrate from old 5-key array to new 8-category `PriorityWeights` format. See Phase 2 migration strategy.
- **Teaser loading:** `isGenerating` state, "Generating…" button text + spinner, disabled during generation.
- **StaleBanner test:** Add component test matching actual API: `StaleBanner` at `components/workspace/StaleBanner.tsx`, signature `{ onRerun?: () => void }`, always renders (parent controls visibility).
- **Auth cleanup:** Keep `supabase.auth.getUser()` calls in page data layers for `user.id` / `user.email` (needed for DB queries and display). Remove only the redirect logic (`redirect("/login?next=...")`) since proxy.ts handles it centrally with loop detection.

## Phase 4 — Enrichment Live Upgrades

| Category | Current | Target | API details |
|----------|---------|--------|-------------|
| Benefits benchmark | KFF 2024 seed | BLS Employee Benefits Survey | `api.bls.gov/publicAPI/v2/timeseries/data/` — API key required |
| Local economy | Derived COL fallback | BLS LAUS + Census ACS | `api.bls.gov` + `api.census.gov/data/2024/acs/acs5` — API key for BLS, free for Census |
| Quality of life | State seed data | Walk Score + FBI Crime + EPA AirNow | Walk Score: `api.walkscore.com/score?format=json&address=` — API key. FBI: `api.usa.gov/crime/fbi/cde/` — API key. EPA: `airnowapi.org` — API key |
| Healthcare access | Commonwealth Fund seeds | CMS Provider Data | `data.cms.gov/provider-data/api/1/` — free, no key |
| Schools/family | NCES state proxy seeds | NCES district-level API | `api.ed.gov/data` — free, no key |

**Fan-out already correct:** `trigger/run-full-enrichment.ts` already uses `batch.triggerByTaskAndWait`. No refactor needed — verification only.

**Form expansion:** Extract inline offer form from WorkspaceDashboard.tsx into `components/workspace/OfferForm.tsx`. Add fields for benefits (health premium, 401k match %), work structure (remote/hybrid/in-person select, PTO days, weekly hours), and commute (time, cost). These already exist in the JSONB `field_values` schema.

## Edge Cases

- **Empty workspace (no offers):** Map shows centered US + "Add your first offer to see it on the map"
- **Offers exist but none geocoded:** Map shows centered US + "Unable to place offers on map — add city and state" (distinct from empty state)
- **Single offer:** Map shows single pin, teaser shows informational message instead of ranking
- **City not in CITY_COORDINATES:** Call Nominatim geocoding API. On failure, offer appears in sidebar with "Location unknown — enter city, state" badge, omitted from map
- **All geocoding failed:** Show map with message "Add city and state to your offers to see them on the map"
- **Enrichment unavailable:** Pins show adjusted value without enrichment signals, degraded badge
- **All-zero weights:** Prevented — fallback to equal weights on submit
- **Stale report:** Existing StaleBanner behavior preserved, map/cards update immediately
- **Map loading:** `next/dynamic` with `ssr: false` and skeleton placeholder (react-simple-maps is heavy)

## Verification

```bash
npm run build    # Must pass after each phase
npm run lint     # Clean
npx vitest run   # All tests pass
```
