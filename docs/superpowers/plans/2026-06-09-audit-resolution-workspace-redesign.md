# Audit Resolution & Workspace Redesign — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Resolve all audit findings and redesign workspace into a map-first spatial dashboard with priority-weighted adjusted value math. Incorporates 21 reviewer findings (6 blockers, 8 major, 7 minor) from fresh-context subagent review.

**Architecture:** Five sequential phases. Phase 0 creates a client-bounded icon wrapper (preserving `export const metadata` on SEO pages). Phase 1 extracts `getRankTheme` to shared lib, creates map/sidebar/slider components using existing patterns (UsOfferMap projection, getPinCoordinates, dynamic import). Phase 2 adds weighted math with 5→8 category migration. Phase 3 fixes gaps (password, reorder action, loading, types, StaleBanner test). Phase 4 upgrades enrichment providers with API details.

**Tech Stack:** Next.js 16, React 19, Tailwind CSS 4, Supabase, Trigger.dev v3, Gemini API, Stripe, lucide-react, react-simple-maps (us-atlas)

**Key corrections from review:**
- SSR fix uses icon wrapper (NOT `"use client"` on pages — would break `export const metadata`)
- Map uses `useMapContext().projection` pattern from UsOfferMap + `getPinCoordinates(location)` from city-coordinates
- `getRankTheme` extracted to `lib/rank-theme.ts` (currently private in InteractivePersonaMap)
- `StaleBanner` at `components/workspace/StaleBanner.tsx` with signature `{ onRerun?: () => void }`
- `trigger/run-full-enrichment.ts` already uses `batch.triggerByTaskAndWait` — verification only, no refactor
- `OfferForm` extracted from WorkspaceDashboard inline form (no pre-existing OfferFormModal)
- `reorderOfferAction` created from scratch (no existing Server Action)
- Auth cleanup preserves `getUser()` for `user.id`/`user.email`, removes only redirect logic
- Migration path for 5 old keys → 8 new categories

---

### Phase 0: Fix SSR Blocker (lucide-react)

### Task 0.0: Extract getRankTheme to shared lib

**Files:**
- Create: `lib/rank-theme.ts`
- Modify: `components/InteractivePersonaMap.tsx`

- [ ] **Step 1: Create lib/rank-theme.ts**

Extract the private `getRankTheme` function from `components/InteractivePersonaMap.tsx` (line 100, no `export` keyword). Copy the function body exactly, add `export`, and include the `RankTheme` interface:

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
  if (rankIndex === 0) return {
    badge: "border-brand-teal/25 bg-brand-teal/10 text-brand-teal",
    glow: "text-brand-teal",
    rankText: "#1 best adjusted value",
    icon: "text-brand-teal",
    fill: "#14b8a6",
    stroke: "#0d9488",
    text: "#ffffff",
  };
  if (rankIndex === 1) return {
    badge: "border-brand-gold/25 bg-brand-gold/10 text-brand-gold",
    glow: "text-brand-gold",
    rankText: "#2 strong contender",
    icon: "text-brand-gold",
    fill: "#d9af4d",
    stroke: "#b8942e",
    text: "#0a0a1e",
  };
  if (rankIndex === 2) return {
    badge: "border-white/12 bg-white/6 text-white/72",
    glow: "text-white/70",
    rankText: "#3 competitive option",
    icon: "text-brand-text",
    fill: "#64748b",
    stroke: "#475569",
    text: "#ffffff",
  };
  return {
    badge: "border-brand-rose/25 bg-brand-rose/10 text-brand-rose",
    glow: "text-brand-rose",
    rankText: `#${rankIndex + 1} trailing option`,
    icon: "text-brand-rose",
    fill: "#f43f5e",
    stroke: "#e11d48",
    text: "#ffffff",
  };
}
```

- [ ] **Step 2: Update InteractivePersonaMap to import from lib/rank-theme**

Replace the private `function getRankTheme` in `components/InteractivePersonaMap.tsx` with `import { getRankTheme } from "@/lib/rank-theme"`. Remove the private function definition. Verify `npm run build` passes.

- [ ] **Step 3: Commit**

```bash
git add lib/rank-theme.ts components/InteractivePersonaMap.tsx
git commit -F - <<'EOF'
refactor: extract getRankTheme to shared lib/rank-theme.ts

Moves private getRankTheme from InteractivePersonaMap to shared lib
so workspace components can import rank-based badge/glow/icon themes.

Co-authored-by: CommandCodeBot <noreply@commandcode.ai>
EOF
```

### Task 0.1: Create client-bounded icon wrapper and fix SSR crash

**Files:**
- Create: `components/seo/SeoIcons.tsx`
- Modify: `app/terms/page.tsx`
- Modify: `app/privacy/page.tsx`
- Modify: `app/compare/page.tsx`
- Modify: `app/compare/[slug]/page.tsx`
- Modify: `app/guides/page.tsx`
- Modify: `app/guides/[slug]/page.tsx`
- Modify: `components/seo/ContentHeader.tsx`

- [ ] **Step 1: Create the client icon wrapper**

Create `components/seo/SeoIcons.tsx`:

```tsx
"use client";

export {
  ArrowLeft,
  ArrowRight,
  FileText,
  Shield,
  Calculator,
  MapPin,
  Scale,
  ChevronRight,
  ShieldAlert,
  ThumbsDown,
  ThumbsUp,
  BookOpen,
  Calendar,
  Clock,
} from "lucide-react";
```

This is a `"use client"` re-export wrapper. Pages import from here instead of directly from `lucide-react`. Pages remain Server Components and keep `export const metadata`.

- [ ] **Step 2: Update all 6 page files**

For each file (`app/terms/page.tsx`, `app/privacy/page.tsx`, `app/compare/page.tsx`, `app/compare/[slug]/page.tsx`, `app/guides/page.tsx`, `app/guides/[slug]/page.tsx`):

Replace `import { X, Y } from "lucide-react"` with `import { X, Y } from "@/components/seo/SeoIcons"`.

Example for `app/terms/page.tsx`:
```diff
- import { ArrowLeft, FileText } from "lucide-react";
+ import { ArrowLeft, FileText } from "@/components/seo/SeoIcons";
```

Do NOT add `"use client"` to these pages. They must remain Server Components to keep `export const metadata` working.

- [ ] **Step 3: Add "use client" to ContentHeader.tsx**

Edit `components/seo/ContentHeader.tsx` — prepend at line 1:
```tsx
"use client";
```

ContentHeader does not export metadata, so this is safe. (Alternatively, update it to import from `@/components/seo/SeoIcons` instead.)

- [ ] **Step 4: Run build to verify**

Run: `npm run build`
Expected: Build succeeds, all 16 routes return 200. Check page source for `<title>` tags to confirm metadata still works.

- [ ] **Step 5: Commit**

```bash
git add components/seo/SeoIcons.tsx app/terms/page.tsx app/privacy/page.tsx app/compare/page.tsx app/compare/\[slug\]/page.tsx app/guides/page.tsx app/guides/\[slug\]/page.tsx components/seo/ContentHeader.tsx
git commit -F - <<'EOF'
fix: fix lucide-react SSR crash with client icon wrapper

Creates SeoIcons.tsx "use client" re-export wrapper for all lucide
icons used by SEO pages. Pages import from wrapper instead of
lucide-react directly, remaining Server Components with working
export const metadata. Adds "use client" to ContentHeader.tsx.

Co-authored-by: CommandCodeBot <noreply@commandcode.ai>
EOF
```

---

### Phase 1: Map-First Workspace Redesign

### Task 1.1: Create PriorityWeights type and defaults

**Files:**
- Create: `lib/math/priority-weights.ts`
- Create: `tests/unit/math/priority-weights.test.ts`

- [ ] **Step 1: Write failing test**

Create `tests/unit/math/priority-weights.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import {
  PRIORITY_CATEGORIES,
  createDefaultWeights,
  normalizeWeights,
  PriorityWeights,
  CATEGORY_META,
} from "@/lib/math/priority-weights";

describe("priority-weights", () => {
  it("defines 8 priority categories", () => {
    expect(PRIORITY_CATEGORIES).toHaveLength(8);
  });

  it("creates default equal weights", () => {
    const weights = createDefaultWeights();
    for (const key of PRIORITY_CATEGORIES) {
      expect(weights[key]).toBe(100 / 8);
    }
  });

  it("normalizes weights to sum to 1", () => {
    const weights: PriorityWeights = {
      compensation: 40,
      benefits: 10,
      workStructure: 10,
      locationCOL: 20,
      commute: 5,
      roleGrowth: 5,
      healthcareFamily: 5,
      qualityOfLife: 5,
    };
    const normalized = normalizeWeights(weights);
    const sum = Object.values(normalized).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1, 5);
  });

  it("handles all-zero weights by falling back to defaults", () => {
    const zeroed = Object.fromEntries(
      PRIORITY_CATEGORIES.map((k) => [k, 0])
    ) as PriorityWeights;
    const normalized = normalizeWeights(zeroed);
    expect(normalized.compensation).toBeCloseTo(1 / 8, 5);
  });

  it("each category has a label and description", () => {
    for (const key of PRIORITY_CATEGORIES) {
      expect(CATEGORY_META[key]).toBeDefined();
      expect(CATEGORY_META[key].label).toBeTruthy();
      expect(CATEGORY_META[key].description).toBeTruthy();
    }
  });

  it("migrates old 5-key checkbox array to 8-category weights", () => {
    const oldKeys = ["compensation", "location"];
    const result = migrateOldPriorities(oldKeys);
    // migrateOldPriorities returns 0-100 scale (consistent with createDefaultWeights)
    expect(result.compensation).toBe(50);
    expect(result.locationCOL).toBe(50);
    expect(result.workStructure).toBe(0);
    expect(result.commute).toBe(0);
    // Verify normalizeWeights handles the output correctly
    const normalized = normalizeWeights(result);
    expect(normalized.compensation).toBeCloseTo(0.5, 2);
    expect(normalized.locationCOL).toBeCloseTo(0.5, 2);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/math/priority-weights.test.ts`
Expected: FAIL — module not found

- [ ] **Step 3: Write implementation**

Create `lib/math/priority-weights.ts`:

```typescript
export const PRIORITY_CATEGORIES = [
  "compensation",
  "benefits",
  "workStructure",
  "locationCOL",
  "commute",
  "roleGrowth",
  "healthcareFamily",
  "qualityOfLife",
] as const;

export type PriorityCategory = (typeof PRIORITY_CATEGORIES)[number];

export type PriorityWeights = Record<PriorityCategory, number>;

export const CATEGORY_META: Record<
  PriorityCategory,
  { label: string; description: string }
> = {
  compensation: {
    label: "Compensation",
    description:
      "Base salary, bonus, equity, signing bonus, commission, raise cadence",
  },
  benefits: {
    label: "Benefits",
    description:
      "Health premium, 401k match, dental/vision, HSA/FSA, life/disability",
  },
  workStructure: {
    label: "Work Structure",
    description:
      "PTO, remote/hybrid/in-person, expected hours, flexibility, sabbatical",
  },
  locationCOL: {
    label: "Location & COL",
    description:
      "Tax drag, cost of living delta, housing, food, transport indexes",
  },
  commute: {
    label: "Commute",
    description: "Commute time and cost, commuter benefits",
  },
  roleGrowth: {
    label: "Role & Growth",
    description:
      "Title, level, career trajectory, team size, brand/prestige, company stage",
  },
  healthcareFamily: {
    label: "Healthcare & Family",
    description:
      "Healthcare access, school quality, parental leave, childcare benefits",
  },
  qualityOfLife: {
    label: "Quality of Life",
    description:
      "Crime rate, air quality, walkability, culture, job security",
  },
};

// Maps old 5-key names to new 8-category keys
const OLD_TO_NEW_KEY_MAP: Record<string, PriorityCategory> = {
  compensation: "compensation",
  location: "locationCOL",
  growth: "roleGrowth",
  family: "healthcareFamily",
  worklife: "qualityOfLife",
};

export function migrateOldPriorities(oldKeys: string[]): PriorityWeights {
  const matchedCount = oldKeys.filter((k) => k in OLD_TO_NEW_KEY_MAP).length;
  const weightPerMatch = matchedCount > 0 ? 100 / matchedCount : 0;

  const weights = createDefaultWeights();
  // Reset all to 0 first
  for (const key of PRIORITY_CATEGORIES) {
    weights[key] = 0;
  }
  // Assign weights to matched keys
  for (const oldKey of oldKeys) {
    const newKey = OLD_TO_NEW_KEY_MAP[oldKey];
    if (newKey) {
      weights[newKey] = weightPerMatch;
    }
  }
  return weights;
}

export function createDefaultWeights(): PriorityWeights {
  const equal = 100 / PRIORITY_CATEGORIES.length;
  return Object.fromEntries(
    PRIORITY_CATEGORIES.map((k) => [k, equal])
  ) as PriorityWeights;
}

export function normalizeWeights(weights: PriorityWeights): PriorityWeights {
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  if (total === 0) {
    return createDefaultWeights();
  }
  return Object.fromEntries(
    PRIORITY_CATEGORIES.map((k) => [k, weights[k] / total])
  ) as PriorityWeights;
}

export function weightsToPercentages(
  weights: PriorityWeights
): PriorityWeights {
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  if (total === 0) {
    return createDefaultWeights();
  }
  return Object.fromEntries(
    PRIORITY_CATEGORIES.map((k) => [k, (weights[k] / total) * 100])
  ) as PriorityWeights;
}
```

- [ ] **Step 4: Fix test: replace require() with static import**

Update the migration test in `tests/unit/math/priority-weights.test.ts` to use a top-level import instead of `require()`:
```diff
-    const { migrateOldPriorities } = require("@/lib/math/priority-weights");
+    // migrateOldPriorities already imported at top of file
```

Add `migrateOldPriorities` to the top-level import.

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run tests/unit/math/priority-weights.test.ts`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add lib/math/priority-weights.ts tests/unit/math/priority-weights.test.ts
git commit -F - <<'EOF'
feat: add priority weight types with 5→8 category migration

Defines 8 fixed priority categories from PRD field groups. Includes
migrateOldPriorities for backward-compatible 5-key→8-category upgrade,
normalizeWeights for adjusted value math, and weightsToPercentages
for UI display. All-zero weights fall back to equal defaults.

Co-authored-by: CommandCodeBot <noreply@commandcode.ai>
EOF
```

### Task 1.2: Extend adjusted value math for priority weights

**Files:**
- Modify: `lib/math/adjusted-value.ts`
- Modify: `tests/unit/math/adjusted-value.test.ts`

- [ ] **Step 1: Read current adjusted value implementation**

Read `lib/math/adjusted-value.ts` to understand the current signature, formula, and exports.

- [ ] **Step 2: Write failing test for weighted adjusted value**

Add to `tests/unit/math/adjusted-value.test.ts`:

```typescript
import { createDefaultWeights, PriorityWeights } from "@/lib/math/priority-weights";
import { computeWeightedAdjustedValue } from "@/lib/math/adjusted-value";

describe("weighted adjusted value", () => {
  const offer = {
    grossPackage: 100000,
    taxDrag: -5000,
    colDelta: -10000,
    benefitsValue: 8000,
    flexCommuteValue: 2000,
    roleGrowthValue: 3000,
    healthcareFamilyValue: 1000,
    qolValue: -2000,
  };

  it("with equal weights equals unweighted adjusted value", () => {
    const equalWeights = createDefaultWeights();
    const weighted = computeWeightedAdjustedValue(offer, equalWeights);
    const unweighted =
      100000 - 5000 - 10000 + 8000 + 2000 + 3000 + 1000 - 2000;
    expect(weighted).toBeCloseTo(unweighted, 0);
  });

  it("zero weight on locationCOL removes tax and COL impact", () => {
    const weights: PriorityWeights = {
      ...createDefaultWeights(),
      locationCOL: 0,
    };
    const result = computeWeightedAdjustedValue(offer, weights);
    const expected = 100000 + 8000 + 2000 + 3000 + 1000 - 2000;
    expect(result).toBeCloseTo(expected, 0);
  });

  it("doubling benefits weight amplifies benefit impact", () => {
    const defaultWeights = createDefaultWeights();
    const baseResult = computeWeightedAdjustedValue(offer, defaultWeights);
    const doubledBenefits: PriorityWeights = {
      ...defaultWeights,
      benefits: defaultWeights.benefits * 2,
    };
    const weightedResult = computeWeightedAdjustedValue(offer, doubledBenefits);
    expect(weightedResult).toBeGreaterThan(baseResult);
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run tests/unit/math/adjusted-value.test.ts`
Expected: FAIL — `computeWeightedAdjustedValue` not defined

- [ ] **Step 4: Implement weighted adjusted value**

Add to `lib/math/adjusted-value.ts`:

```typescript
import { normalizeWeights, PriorityWeights, createDefaultWeights } from "./priority-weights";

export interface WeightedOfferInput {
  grossPackage: number;
  taxDrag: number;
  colDelta: number;
  benefitsValue: number;
  flexCommuteValue: number;
  roleGrowthValue: number;
  healthcareFamilyValue: number;
  qolValue: number;
}

export function computeWeightedAdjustedValue(
  offer: WeightedOfferInput,
  weights?: PriorityWeights
): number {
  const w = normalizeWeights(weights ?? createDefaultWeights());

  const adjusted =
    offer.grossPackage +
    offer.taxDrag * w.locationCOL +
    offer.colDelta * w.locationCOL +
    offer.benefitsValue * w.benefits +
    offer.flexCommuteValue * w.commute +
    offer.roleGrowthValue * w.roleGrowth +
    offer.healthcareFamilyValue * w.healthcareFamily +
    offer.qolValue * w.qualityOfLife;

  return Math.round(adjusted);
}
```

If an existing `computeAdjustedValue` function exists, extend it with an optional `weights` parameter (defaulting to `createDefaultWeights()`) to preserve backward compatibility.

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run tests/unit/math/adjusted-value.test.ts`
Expected: PASS — all existing + new tests pass

- [ ] **Step 6: Commit**

```bash
git add lib/math/adjusted-value.ts tests/unit/math/adjusted-value.test.ts
git commit -F - <<'EOF'
feat: extend adjusted value math for priority weight multipliers

Each of the 8 priority categories multiplies its corresponding
adjustment component. With equal weights (default), result is
identical to current formula. Optional weights parameter preserves
backward compatibility. Zero weight nullifies category impact.

Co-authored-by: CommandCodeBot <noreply@commandcode.ai>
EOF
```

### Task 1.3: Create WorkspaceOfferMap component

**Files:**
- Create: `components/workspace/WorkspaceOfferMap.tsx`
- Create: `tests/unit/components/WorkspaceOfferMap.test.tsx`

- [ ] **Step 1: Read UsOfferMap for pattern reference**

Read `components/UsOfferMap.tsx` to understand:
- `projectCoordinates` function (uses `useMapContext().projection`)
- Pin entry structure
- Geography rendering pattern
- How coordinates are projected: `const [x, y] = projection([lng, lat])`

- [ ] **Step 2: Write failing test**

Create `tests/unit/components/WorkspaceOfferMap.test.tsx`:

```typescript
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { WorkspaceOfferMap } from "@/components/workspace/WorkspaceOfferMap";

const mockOffers = [
  {
    id: "1",
    city: "San Francisco",
    state: "CA",
    company: "Acme Corp",
    title: "Senior Engineer",
    adjustedValue: 142300,
    rank: 1,
  },
  {
    id: "2",
    city: "Austin",
    state: "TX",
    company: "Beta Inc",
    title: "Staff Engineer",
    adjustedValue: 126780,
    rank: 2,
  },
];

describe("WorkspaceOfferMap", () => {
  it("shows empty state when no offers", () => {
    render(<WorkspaceOfferMap offers={[]} />);
    expect(
      screen.getByText(/add your first offer/i)
    ).toBeInTheDocument();
  });

  it("shows different message when offers exist but none geocoded", () => {
    const unlocatable = [
      { ...mockOffers[0], city: "UnknownCity", state: "ZZ" },
    ];
    render(<WorkspaceOfferMap offers={unlocatable} />);
    expect(
      screen.getByText(/unable to place/i)
    ).toBeInTheDocument();
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run tests/unit/components/WorkspaceOfferMap.test.tsx`
Expected: FAIL

- [ ] **Step 4: Implement WorkspaceOfferMap**

Create `components/workspace/WorkspaceOfferMap.tsx`:

```tsx
"use client";

import dynamic from "next/dynamic";
import { useState, useCallback } from "react";
import { ComposableMap, Geographies, Geography, ZoomableGroup, useMapContext } from "react-simple-maps";
import { getPinCoordinates } from "@/lib/city-coordinates";
import { getRankTheme } from "@/lib/rank-theme";

const MapSkeleton = () => (
  <div className="flex h-full min-h-[420px] items-center justify-center rounded-[20px] border border-white/10 bg-[#071017] text-sm text-white/40">
    Loading map...
  </div>
);

interface OfferPin {
  id: string;
  city: string;
  state: string;
  company: string;
  title: string;
  adjustedValue: number;
  rank: number;
}

interface WorkspaceOfferMapProps {
  offers: OfferPin[];
  onPinClick?: (offerId: string) => void;
  selectedOfferId?: string | null;
}

function MapPins({
  pins,
  onPinClick,
  selectedOfferId,
}: {
  pins: (OfferPin & { coordinates: [number, number] })[];
  onPinClick?: (id: string) => void;
  selectedOfferId?: string | null;
}) {
  const { projection } = useMapContext();
  const [tooltipId, setTooltipId] = useState<string | null>(null);

  return (
    <>
      {pins.map((pin) => {
        const [x, y] = projection?.(pin.coordinates) ?? [0, 0];
        if (!projection) return null;
        const theme = getRankTheme(pin.rank);
        const isSelected = pin.id === selectedOfferId;
        return (
          <g
            key={pin.id}
            data-testid={`pin-offer-${pin.id}`}
            transform={`translate(${x}, ${y})`}
            onClick={() => onPinClick?.(pin.id)}
            onMouseEnter={() => setTooltipId(pin.id)}
            onMouseLeave={() => setTooltipId(null)}
            className="cursor-pointer"
          >
            <circle
              r={isSelected ? 8 : 6}
              fill={theme.fill}
              stroke={isSelected ? "#d9af4d" : theme.stroke}
              strokeWidth={isSelected ? 2 : 1}
              className="transition-all duration-200"
            />
            {isSelected && (
              <circle
                r={14}
                fill="none"
                stroke="#d9af4d"
                strokeWidth={1}
                opacity={0.3}
                className="animate-pulse"
              />
            )}
            <text
              textAnchor="middle"
              dy="-12"
              fill={theme.text}
              fontSize="11"
              fontWeight="600"
              className="font-mono"
            >
              {pin.rank}
            </text>
            {tooltipId === pin.id && (
              <g transform="translate(0, -40)">
                <rect
                  x="-60" y="-20" width="120" height="40" rx="6"
                  fill="#0a0a1e" stroke="#d9af4d" strokeWidth={0.5}
                />
                <text textAnchor="middle" dy="-4" fill="#ffffff" fontSize="12" fontWeight="600">
                  {pin.company}
                </text>
                <text textAnchor="middle" dy="10" fill="#d9af4d" fontSize="13" fontWeight="700">
                  ${pin.adjustedValue.toLocaleString()}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </>
  );
}

function WorkspaceOfferMapClient({ offers, onPinClick, selectedOfferId }: WorkspaceOfferMapProps) {
  // Build pin list with geocoded coordinates
  let remoteIndex = 0;
  const pins = offers
    .map((offer) => {
      const location = `${offer.city}, ${offer.state}`;
      if (offer.city.toLowerCase() === "remote") {
        const coords = getPinCoordinates("Remote", remoteIndex++);
        return { ...offer, coordinates: coords };
      }
      const coords = getPinCoordinates(location);
      // getPinCoordinates returns the "Remote" fallback [-108, 33.5] for unknown cities.
      // Detect this by checking if we got the Remote sentinel but the city isn't Remote.
      if (coords[0] === -108 && coords[1] === 33.5) {
        return null; // City not found — pin omitted, badge shown on OfferCard
      }
      return { ...offer, coordinates: coords };
    })
    .filter(Boolean) as (OfferPin & { coordinates: [number, number] })[];

  // Empty state: no offers at all
  if (offers.length === 0) {
    return (
      <div
        data-testid="workspace-offer-map"
        className="flex items-center justify-center h-full min-h-[420px] rounded-[20px] border border-white/10 bg-[#071017] text-white/40"
      >
        <p className="text-lg font-medium">
          Add your first offer to see it on the map
        </p>
      </div>
    );
  }

  // All offers exist but none geocoded
  if (pins.length === 0) {
    return (
      <div
        data-testid="workspace-offer-map"
        className="flex items-center justify-center h-full min-h-[420px] rounded-[20px] border border-white/10 bg-[#071017] text-white/40"
      >
        <p className="text-lg font-medium text-center">
          Unable to place offers on map
          <br />
          <span className="text-sm text-white/25">
            Add city and state to your offers
          </span>
        </p>
      </div>
    );
  }

  return (
    <div data-testid="workspace-offer-map" className="relative w-full h-full min-h-[420px]">
      <ComposableMap projection="geoAlbersUsa">
        <ZoomableGroup>
          <Geographies geography="https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json">
            {({ geographies }) =>
              geographies.map((geo) => (
                <Geography
                  key={geo.rsmKey}
                  geography={geo}
                  fill="#1a2a35"
                  stroke="#2d4454"
                  strokeWidth={0.5}
                />
              ))
            }
          </Geographies>
          <MapPins pins={pins} onPinClick={onPinClick} selectedOfferId={selectedOfferId} />
        </ZoomableGroup>
      </ComposableMap>
    </div>
  );
}

export function WorkspaceOfferMap(props: WorkspaceOfferMapProps) {
  return <WorkspaceOfferMapInner {...props} />;
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run tests/unit/components/WorkspaceOfferMap.test.tsx`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add components/workspace/WorkspaceOfferMap.tsx tests/unit/components/WorkspaceOfferMap.test.tsx
git commit -F - <<'EOF'
feat: create WorkspaceOfferMap using UsOfferMap projection pattern

Dynamic import (ssr:false) with skeleton loading. Uses useMapContext()
projection for coordinate mapping (same as UsOfferMap). Distinguishes
empty state vs all-unlocatable state. Falls back to getPinCoordinates
from city-coordinates.ts. Rank badges via getRankTheme from shared lib.

Co-authored-by: CommandCodeBot <noreply@commandcode.ai>
EOF
```

### Task 1.4: Create OfferCard and OfferSidebar components

**Files:**
- Create: `components/workspace/OfferCard.tsx`
- Create: `components/workspace/OfferSidebar.tsx`
- Create: `tests/unit/components/OfferCard.test.tsx`
- Create: `tests/unit/components/OfferSidebar.test.tsx`

- [ ] **Step 1: Write failing test for OfferCard**

Create `tests/unit/components/OfferCard.test.tsx`:

```typescript
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { OfferCard } from "@/components/workspace/OfferCard";

const mockOffer = {
  id: "offer-1",
  company: "Acme Corp",
  title: "Senior Engineer",
  city: "San Francisco",
  state: "CA",
  baseSalary: 150000,
  adjustedValue: 142300,
  rank: 1,
  isCurrentJob: true,
};

describe("OfferCard", () => {
  it("renders company, title, and location", () => {
    render(
      <OfferCard
        offer={mockOffer}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        isFirst={true}
        isLast={false}
      />
    );
    expect(screen.getByText("Acme Corp")).toBeInTheDocument();
    expect(screen.getByText("Senior Engineer")).toBeInTheDocument();
    expect(screen.getByText(/San Francisco, CA/)).toBeInTheDocument();
  });

  it("renders adjusted value with rank badge", () => {
    render(
      <OfferCard
        offer={mockOffer}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        isFirst={true}
        isLast={false}
      />
    );
    expect(screen.getByText("$142,300")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
  });

  it("shows current job badge", () => {
    render(
      <OfferCard
        offer={mockOffer}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        isFirst={true}
        isLast={false}
      />
    );
    expect(screen.getByText(/current job/i)).toBeInTheDocument();
  });

  it("hides move up when isFirst", () => {
    render(
      <OfferCard
        offer={mockOffer}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        isFirst={true}
        isLast={false}
      />
    );
    expect(screen.queryByLabelText(/move up/i)).not.toBeInTheDocument();
  });

  it("hides move down when isLast", () => {
    render(
      <OfferCard
        offer={mockOffer}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        isFirst={false}
        isLast={true}
      />
    );
    expect(screen.queryByLabelText(/move down/i)).not.toBeInTheDocument();
  });

  it("calls onEdit when edit clicked", () => {
    const onEdit = vi.fn();
    render(
      <OfferCard
        offer={mockOffer}
        onEdit={onEdit}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        isFirst={true}
        isLast={false}
      />
    );
    fireEvent.click(screen.getByLabelText(/edit/i));
    expect(onEdit).toHaveBeenCalledWith("offer-1");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/components/OfferCard.test.tsx`
Expected: FAIL

- [ ] **Step 3: Implement OfferCard**

Create `components/workspace/OfferCard.tsx`:

```tsx
"use client";

import { ArrowUp, ArrowDown, Pencil, Trash2 } from "lucide-react";
import { getRankTheme } from "@/lib/rank-theme";

interface OfferData {
  id: string;
  company: string;
  title: string;
  city: string;
  state: string;
  baseSalary: number;
  adjustedValue: number;
  rank: number;
  isCurrentJob: boolean;
  geocodingStatus?: "found" | "unknown";
}

interface OfferCardProps {
  offer: OfferData;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
  isFirst: boolean;
  isLast: boolean;
  isSelected?: boolean;
  onSelect?: (id: string) => void;
}

export function OfferCard({
  offer,
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
  isSelected,
  onSelect,
}: OfferCardProps) {
  const rankTheme = getRankTheme(offer.rank);

  return (
    <div
      data-testid={`offer-card-${offer.id}`}
      className={`relative rounded-lg p-4 cursor-pointer transition-all duration-200 ${
        isSelected
          ? "bg-white/[0.06] border border-[#d9af4d]/40 shadow-[0_0_16px_rgba(217,175,77,0.08)]"
          : "bg-white/[0.03] border border-white/[0.06] hover:border-white/[0.12]"
      }`}
      onClick={() => onSelect?.(offer.id)}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold font-mono"
              style={{ background: rankTheme.fill, color: rankTheme.text }}
            >
              {offer.rank}
            </span>
            <h3 className="text-white font-semibold text-sm truncate">
              {offer.company}
            </h3>
            {offer.isCurrentJob && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#d9af4d]/20 text-[#d9af4d] font-medium">
                Current job
              </span>
            )}
          </div>
          <p className="text-white/50 text-xs mt-1 truncate">{offer.title}</p>
          <p className="text-white/30 text-xs mt-0.5">
            {offer.city}, {offer.state}
            {offer.geocodingStatus === "unknown" && (
              <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 font-medium">
                Location unknown
              </span>
            )}
          </p>
        </div>
        <div className="text-right ml-3">
          <p className="text-[#d9af4d] font-bold text-lg font-mono">
            ${offer.adjustedValue.toLocaleString()}
          </p>
          <p className="text-white/30 text-xs">
            ${offer.baseSalary.toLocaleString()} base
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1 mt-3 pt-3 border-t border-white/[0.06]">
        {!isFirst && (
          <button
            aria-label="Move up"
            onClick={(e) => { e.stopPropagation(); onMoveUp(offer.id); }}
            className="p-1.5 rounded hover:bg-white/[0.08] text-white/40 hover:text-white/80 transition-colors"
          >
            <ArrowUp size={14} />
          </button>
        )}
        {!isLast && (
          <button
            aria-label="Move down"
            onClick={(e) => { e.stopPropagation(); onMoveDown(offer.id); }}
            className="p-1.5 rounded hover:bg-white/[0.08] text-white/40 hover:text-white/80 transition-colors"
          >
            <ArrowDown size={14} />
          </button>
        )}
        <div className="flex-1" />
        <button
          aria-label="Edit"
          onClick={(e) => { e.stopPropagation(); onEdit(offer.id); }}
          className="p-1.5 rounded hover:bg-white/[0.08] text-white/40 hover:text-white/80 transition-colors"
        >
          <Pencil size={14} />
        </button>
        <button
          aria-label="Delete"
          onClick={(e) => { e.stopPropagation(); onDelete(offer.id); }}
          className="p-1.5 rounded hover:bg-red-500/20 text-white/40 hover:text-red-400 transition-colors"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/components/OfferCard.test.tsx`
Expected: PASS

- [ ] **Step 5: Write + implement OfferSidebar following same TDD pattern**

Create `tests/unit/components/OfferSidebar.test.tsx` (tests for render, add button, max enforcement, offer count), then create `components/workspace/OfferSidebar.tsx`. Follow same red-green-refactor cycle.

- [ ] **Step 6: Commit**

```bash
git add components/workspace/OfferCard.tsx components/workspace/OfferSidebar.tsx tests/unit/components/OfferCard.test.tsx tests/unit/components/OfferSidebar.test.tsx
git commit -F - <<'EOF'
feat: create OfferCard and OfferSidebar components

OfferCard: rank badge (getRankTheme), company, title, location, base
salary, adjusted value, reorder/edit/delete actions, current job badge.
OfferSidebar: card list, add-offer button, max-offers enforcement.

Co-authored-by: CommandCodeBot <noreply@commandcode.ai>
EOF
```

### Task 1.5: Create PrioritySliders component

**Files:**
- Create: `components/workspace/PrioritySliders.tsx`
- Create: `tests/unit/components/PrioritySliders.test.tsx`

- [ ] **Step 1: Write failing test**

Create `tests/unit/components/PrioritySliders.test.tsx`:

```typescript
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { PrioritySliders } from "@/components/workspace/PrioritySliders";
import { createDefaultWeights } from "@/lib/math/priority-weights";

describe("PrioritySliders", () => {
  it("renders all 8 category labels", () => {
    const weights = createDefaultWeights();
    render(<PrioritySliders weights={weights} onChange={vi.fn()} />);
    expect(screen.getByText("Compensation")).toBeInTheDocument();
    expect(screen.getByText("Benefits")).toBeInTheDocument();
    expect(screen.getByText("Work Structure")).toBeInTheDocument();
    expect(screen.getByText("Location & COL")).toBeInTheDocument();
    expect(screen.getByText("Commute")).toBeInTheDocument();
    expect(screen.getByText("Role & Growth")).toBeInTheDocument();
    expect(screen.getByText("Healthcare & Family")).toBeInTheDocument();
    expect(screen.getByText("Quality of Life")).toBeInTheDocument();
  });

  it("renders weight percentages", () => {
    const weights = createDefaultWeights();
    render(<PrioritySliders weights={weights} onChange={vi.fn()} />);
    const elements = screen.getAllByText("13%");
    expect(elements).toHaveLength(8);
  });

  it("calls onChange when slider adjusted", () => {
    const onChange = vi.fn();
    const weights = createDefaultWeights();
    render(<PrioritySliders weights={weights} onChange={onChange} />);
    const sliders = screen.getAllByRole("slider");
    fireEvent.change(sliders[0], { target: { value: "50" } });
    expect(onChange).toHaveBeenCalled();
  });

  it("does not claim drag-to-reorder (not implemented yet)", () => {
    const weights = createDefaultWeights();
    render(<PrioritySliders weights={weights} onChange={vi.fn()} />);
    expect(screen.queryByText(/drag to reorder/i)).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run, fail, implement, pass**

Follow TDD cycle. The PrioritySliders component uses `GripVertical` icons for visual affordance but the helper text says "Adjust sliders to set importance for each category" (NOT "drag to reorder" — drag not implemented). Uses gold accent for slider track fill. 2-column grid on sm+. 

- [ ] **Step 3: Commit**

```bash
git add components/workspace/PrioritySliders.tsx tests/unit/components/PrioritySliders.test.tsx
git commit -F - <<'EOF'
feat: create PrioritySliders with 8 weighted categories

Slider + percentage for each priority category. Gold accent track fill.
2-col grid layout. Helper text says "Adjust sliders" (no drag yet).
Calls onChange with updated PriorityWeights.

Co-authored-by: CommandCodeBot <noreply@commandcode.ai>
EOF
```

### Task 1.6: Extract OfferForm and add reorderOfferAction

**Files:**
- Create: `components/workspace/OfferForm.tsx`
- Modify: `app/(app)/workspace/actions.ts`
- Create: `tests/unit/actions/reorder-offer.test.ts`

- [ ] **Step 1: Extract OfferForm from WorkspaceDashboard**

Read the inline offer form from `components/workspace/WorkspaceDashboard.tsx` (200+ lines of inline form JSX). Extract into `components/workspace/OfferForm.tsx` as a `"use client"` component. Preserve all existing functionality (parse button, field inputs, validation). The component accepts `onSave`, `onCancel`, and `initialData` props.

- [ ] **Step 2: Create reorderOfferAction**

Create `app/(app)/workspace/actions.ts` (or modify existing actions file):

```typescript
"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function reorderOfferAction(
  workspaceId: string,
  offerId: string,
  direction: "up" | "down"
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  // Fetch current offer
  const { data: offer, error: fetchErr } = await supabase
    .from("offers")
    .select("id, offer_order")
    .eq("id", offerId)
    .eq("workspace_id", workspaceId)
    .single();

  if (fetchErr || !offer) throw new Error("Offer not found");

  // Find adjacent offer to swap with
  const comparison = direction === "up" ? "lt" : "gt";
  const sortOrder = direction === "up" ? "desc" : "asc";

  const { data: adjacent, error: adjErr } = await supabase
    .from("offers")
    .select("id, offer_order")
    .eq("workspace_id", workspaceId)
    .filter("offer_order", comparison, offer.offer_order)
    .order("offer_order", { ascending: direction === "down" })
    .limit(1)
    .single();

  if (adjErr || !adjacent) return; // Already at boundary

  // Atomically swap offer_order values
  const { error: swapErr } = await supabase.rpc("swap_offer_order", {
    p_offer_a: offer.id,
    p_order_a: offer.offer_order,
    p_offer_b: adjacent.id,
    p_order_b: adjacent.offer_order,
  });

  if (swapErr) throw swapErr;

  revalidatePath(`/workspace/${workspaceId}`);
}
```

Create the RPC function in a new migration:

```sql
create or replace function public.swap_offer_order(
  p_offer_a uuid,
  p_order_a integer,
  p_offer_b uuid,
  p_order_b integer
) returns void
language plpgsql
as $$
begin
  update public.offers set offer_order = p_order_b where id = p_offer_a;
  update public.offers set offer_order = p_order_a where id = p_offer_b;
end;
$$;
```

- [ ] **Step 3: Write tests for reorderOfferAction**

Create `tests/unit/actions/reorder-offer.test.ts` with mocked Supabase client. Test: moves offer up (swaps with previous), moves offer down, no-op at boundary, rejects unauthorized.

- [ ] **Step 4: Run build + tests**

Run: `npm run build`
Expected: Build succeeds

Run: `npx vitest run tests/unit/actions/reorder-offer.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add components/workspace/OfferForm.tsx app/\(app\)/workspace/actions.ts tests/unit/actions/reorder-offer.test.ts
git commit -F - <<'EOF'
feat: extract OfferForm and add reorderOfferAction

OfferForm extracted from WorkspaceDashboard inline JSX (preserves
parse, validation, all fields). reorderOfferAction swaps offer_order
with adjacent offer via atomic SQL function. Includes swap_offer_order
RPC migration and unit tests.

Co-authored-by: CommandCodeBot <noreply@commandcode.ai>
EOF
```

### Task 1.7: Refactor WorkspaceDashboard to map-first layout

**Files:**
- Modify: `components/workspace/WorkspaceDashboard.tsx`
- Modify: `app/(app)/workspace/[workspaceId]/page.tsx`

- [ ] **Step 1: Read current files**

Read both files to understand data fetching, all server actions, and existing section structure.

- [ ] **Step 2: Update page.tsx data layer**

Modify `app/(app)/workspace/[workspaceId]/page.tsx`:
- Compute `adjustedValue` per offer using `computeWeightedAdjustedValue(offer, workspaceWeights ?? createDefaultWeights())` before passing to components
- Read priorities: if old array format, use `migrateOldPriorities()`; if new format, use directly; if null, use `createDefaultWeights()`
- Keep `supabase.auth.getUser()` for `user.id` (needed for DB queries via RLS) and `user.email` (for settings display)
- Remove redirect calls (proxy.ts handles centrally)

- [ ] **Step 3: Refactor WorkspaceDashboard layout**

Replace vertical `<Section>` stack with map-first grid layout. Wire all server actions to new component callbacks. Key structure:
```
<div className="min-h-screen bg-[#050507]">
  <div className="fixed inset-0 pointer-events-none">...ambient gradients...</div>
  <main className="relative z-10 max-w-[1800px] mx-auto px-6 py-8">
    <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6 mb-8">
      <OfferSidebar ... />
      <WorkspaceOfferMap ... />
    </div>
    <PrioritySliders ... />
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
      <TeaserSection ... />  <DecisionPassCTA ... />
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
      <NegotiationSection ... />  <AIExportSection ... />  <CompleteJourneySection ... />
    </div>
  </main>
</div>
```

- [ ] **Step 4: Run build + all tests**

Run: `npm run build`
Expected: Build succeeds

Run: `npx vitest run`
Expected: All tests pass

- [ ] **Step 5: Commit**

```bash
git add components/workspace/WorkspaceDashboard.tsx app/\(app\)/workspace/\[workspaceId\]/page.tsx
git commit -F - <<'EOF'
feat: redesign workspace dashboard to map-first layout

Replaces vertical <Section> stack with spatial layout: OfferSidebar
(left rail) + USA map (center) + PrioritySliders + Teaser/CTA bottom.
Adjusted values computed via computeWeightedAdjustedValue before
passing to components. Old priorities migrated via migrateOldPriorities.
Ambient gradients and gold glow effects from landing. Auth: keeps
getUser() for ID/email, removes redirects (proxy.ts handles centrally).

Co-authored-by: CommandCodeBot <noreply@commandcode.ai>
EOF
```

---

### Phase 2: Priority-Weighted Adjusted Value Integration

### Task 2.1: Connect priority weights to server-side computation

**Files:**
- Modify: `app/(app)/workspace/[workspaceId]/page.tsx`
- Create or modify: server action for saving priorities

- [ ] **Step 1: Verify adjusted value computation in page data layer**

Review the implementation from Task 1.7. Confirm `computeWeightedAdjustedValue` is called per offer with workspace weights.

- [ ] **Step 2: Create save-priorities Server Action**

Create a Server Action that persists `PriorityWeights` JSON to the workspace's `priorities` column (flat JSONB). Wire to PrioritySliders' `onChange` (debounced).

- [ ] **Step 3: Verify recomputation on weight change**

When weights change, adjusted values recompute in real-time. Map pins re-rank. Teaser table updates.

- [ ] **Step 4: Run build + tests, commit**

---

### Phase 3: Remaining Gap Fixes

### Task 3.1: Add password change to settings

**Files:**
- Modify: `app/(app)/settings/page.tsx`

**Note:** `updatePasswordAction(password: string)` only accepts new password. Extend to accept `{ currentPassword, newPassword }` and verify via `signInWithPassword` before updating. Or document that session auth is sufficient and keep single-field form.

- [ ] **Step 1: Read current settings page and updatePasswordAction**

- [ ] **Step 2: Add password change form with current + new + confirm fields**

- [ ] **Step 3: Run build, commit**

### Task 3.2: Standardize priorities + add migration

- [ ] **Step 1: Verify read path uses migrateOldPriorities** (from Task 1.7)

- [ ] **Step 2: Verify write path saves PriorityWeights format**

- [ ] **Step 3: Add DB migration comment for existing data**

Run a one-time SQL to convert existing checkbox arrays to weights format (or rely on application-layer migration on read). Commit migration SQL.

### Task 3.3: Add teaser loading state

- [ ] **Step 1: Add isGenerating state and "Generating…" button text**

Modify the teaser section to use explicit `isGenerating` state instead of implicit `startTransition`.

### Task 3.4: Add StaleBanner component test

**Files:**
- Create: `tests/unit/components/StaleBanner.test.tsx`

**Actual API:** `StaleBanner({ onRerun }: { onRerun?: () => void })` — always renders, parent controls visibility.

```typescript
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { StaleBanner } from "@/components/workspace/StaleBanner";

describe("StaleBanner", () => {
  it("renders stale warning text", () => {
    render(<StaleBanner />);
    expect(screen.getByText(/inputs changed since this report/i)).toBeInTheDocument();
  });

  it("renders rerun button when onRerun provided", () => {
    render(<StaleBanner onRerun={vi.fn()} />);
    expect(screen.getByRole("button", { name: /rerun full report/i })).toBeInTheDocument();
  });

  it("does not render rerun button when onRerun not provided", () => {
    render(<StaleBanner />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("calls onRerun when button clicked", () => {
    const onRerun = vi.fn();
    render(<StaleBanner onRerun={onRerun} />);
    fireEvent.click(screen.getByRole("button"));
    expect(onRerun).toHaveBeenCalled();
  });
});
```

### Task 3.5: Clean up auth redirect duplication

- [ ] **Step 1: Remove `redirect("/login?next=...")` from page files**

Keep `supabase.auth.getUser()` for `user.id` and `user.email`. Remove only the redirect calls. proxy.ts handles auth guard + loop detection.

---

### Phase 4: Enrichment Live Upgrades

### Task 4.1: Verify fan-out already uses batch.triggerByTaskAndWait

**Files:**
- Read: `trigger/run-full-enrichment.ts` (confirmed: already uses `batch.triggerByTaskAndWait` at line 81)

- [ ] **Step 1: Confirm no changes needed**

Run: `grep -n "batch.triggerByTaskAndWait" trigger/run-full-enrichment.ts`
Expected: match found. No code changes. Document in commit message.

- [ ] **Step 2: Commit** (verification-only commit, no code changes)

### Task 4.2: Upgrade degraded enrichment to live APIs

**API details from spec:**

| Provider | API URL | Auth | Rate limits |
|----------|---------|------|-------------|
| BLS Benefits | `api.bls.gov/publicAPI/v2/timeseries/data/` | API key | 500/day |
| BLS LAUS | `api.bls.gov/publicAPI/v2/timeseries/data/` | API key | 500/day |
| Census ACS | `api.census.gov/data/2024/acs/acs5` | Free, no key | 100/min |
| Walk Score | `api.walkscore.com/score?format=json&address=` | API key | 5000/day |
| CMS Provider | `data.cms.gov/provider-data/api/1/` | Free, no key | None documented |
| NCES | `api.ed.gov/data` | Free, no key | None documented |

**Priority order:** CMS Provider Data (free, no key) → Census ACS (free, no key) → NCES (free, no key) → BLS (key required) → Walk Score (key required).

- [ ] **Step 1: Create each provider file**

Follow existing provider interface pattern in `lib/enrichment/production-provider.ts`. Each provider: `fetch*(city, state) → EnrichmentPayload | null`. Seed data retained as degraded fallback on API failure.

- [ ] **Step 2: Wire in production-provider.ts, run build + tests, commit per provider or as one batch**

### Task 4.3: Expand offer form fields

- [ ] **Step 1: Add fields to OfferForm.tsx** (extracted in Task 1.6)

Add: health premium ($), 401k match (%), remote/hybrid/in-person select, PTO days, weekly hours, commute time (min), commute cost ($). Map to existing JSONB `field_values` schema.

---

## End-to-End Verification

```bash
npm run build       # Must pass after each phase
npm run lint        # Clean
npx vitest run      # All tests pass
```
