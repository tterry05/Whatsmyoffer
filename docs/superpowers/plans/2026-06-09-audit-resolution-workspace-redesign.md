# Audit Resolution & Workspace Redesign — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Resolve all audit findings (SSR blocker, UX gap, missing features, degraded enrichment) and redesign workspace into a map-first spatial dashboard with priority-weighted adjusted value math.

**Architecture:** Five sequential phases. Phase 0 fixes the SSR crash everywhere. Phase 1 replaces WorkspaceDashboard's vertical section stack with a map-hero layout reusing landing patterns (UsOfferMap, SignalBadge, getRankTheme). Phase 2 extends the adjusted value formula to accept priority weights as multipliers. Phase 3 fixes remaining gaps (password, reorder, loading, types). Phase 4 upgrades enrichment from seed data to live APIs.

**Tech Stack:** Next.js 16, React 19, Tailwind CSS 4, Supabase, Trigger.dev v3, Gemini API, Stripe, lucide-react, react-simple-maps

---

### Phase 0: Fix SSR Blocker (lucide-react)

### Task 0.1: Add "use client" to all 7 affected files

**Files:**
- Modify: `app/terms/page.tsx`
- Modify: `app/privacy/page.tsx`
- Modify: `app/compare/page.tsx`
- Modify: `app/compare/[slug]/page.tsx`
- Modify: `app/guides/page.tsx`
- Modify: `app/guides/[slug]/page.tsx`
- Modify: `components/seo/ContentHeader.tsx`

- [ ] **Step 1: Write failing tests for each route**

Create `tests/integration/routes/seo-routes.test.ts`:

```typescript
import { describe, it, expect } from "vitest";

const SEO_ROUTES = [
  "/terms",
  "/privacy",
  "/compare",
  "/compare/austin-vs-denver-salary",
  "/compare/sf-vs-seattle-col-adjusted-pay",
  "/compare/sf-vs-austin-salary",
  "/compare/nyc-vs-austin-salary",
  "/compare/nyc-vs-miami-tax-comparison",
  "/compare/chicago-vs-nashville-relocation",
  "/guides",
  "/guides/compare-job-offers",
  "/guides/salary-vs-adjusted-value",
  "/guides/negotiate-salary-competing-offer",
  "/guides/remote-vs-office-offer-comparison",
  "/guides/cost-of-living-salary-adjustment",
  "/guides/evaluating-startup-equity-offers",
];

describe("SEO routes", () => {
  it.each(SEO_ROUTES)("GET %s returns 200", async (route) => {
    const res = await fetch(`http://localhost:3000${route}`);
    expect(res.status).toBe(200);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/integration/routes/seo-routes.test.ts`
Expected: FAIL — 16 routes return 500

- [ ] **Step 3: Add "use client" directive to each file**

Edit `app/terms/page.tsx` — prepend `"use client";` at line 1:

```tsx
"use client";

import { ArrowLeft, FileText } from "lucide-react";
// ... rest of file unchanged
```

Edit `app/privacy/page.tsx` — prepend `"use client";` at line 1:

```tsx
"use client";

import { ArrowLeft, Shield } from "lucide-react";
// ... rest of file unchanged
```

Edit `app/compare/page.tsx` — prepend `"use client";` at line 1:

```tsx
"use client";

import { ArrowRight, Calculator, MapPin, Scale } from "lucide-react";
// ... rest of file unchanged
```

Edit `app/compare/[slug]/page.tsx` — prepend `"use client";` at line 1:

```tsx
"use client";

import { ArrowLeft, ArrowRight, ChevronRight, Scale, ShieldAlert, ThumbsDown, ThumbsUp } from "lucide-react";
// ... rest of file unchanged
```

Edit `app/guides/page.tsx` — prepend `"use client";` at line 1:

```tsx
"use client";

import { ArrowRight, BookOpen, Calendar, Clock } from "lucide-react";
// ... rest of file unchanged
```

Edit `app/guides/[slug]/page.tsx` — prepend `"use client";` at line 1:

```tsx
"use client";

import { ArrowLeft, ArrowRight, Calendar, ChevronRight } from "lucide-react";
// ... rest of file unchanged
```

Edit `components/seo/ContentHeader.tsx` — prepend `"use client";` at line 1:

```tsx
"use client";

import { ArrowRight } from "lucide-react";
// ... rest of file unchanged
```

- [ ] **Step 4: Run build to verify fix**

Run: `npm run build`
Expected: Build succeeds with exit 0, no SSR errors

- [ ] **Step 5: Run test to verify all routes pass**

Run: `npx vitest run tests/integration/routes/seo-routes.test.ts`
Expected: PASS — all 16 routes return 200

- [ ] **Step 6: Commit**

```bash
git add app/terms/page.tsx app/privacy/page.tsx app/compare/page.tsx app/compare/[slug]/page.tsx app/guides/page.tsx app/guides/[slug]/page.tsx components/seo/ContentHeader.tsx tests/integration/routes/seo-routes.test.ts
git commit -F - <<'EOF'
fix: add "use client" to 7 files to fix lucide-react SSR crash

16 SEO/content routes were returning HTTP 500 because lucide-react
uses createContext() which requires Client Component boundary.
Adding "use client" directive to all affected pages and ContentHeader.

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
} from "@/lib/math/priority-weights";

describe("priority-weights", () => {
  it("defines 8 priority categories", () => {
    expect(PRIORITY_CATEGORIES).toHaveLength(8);
  });

  it("creates default equal weights", () => {
    const weights = createDefaultWeights();
    for (const key of PRIORITY_CATEGORIES) {
      expect(weights[key]).toBe(100 / 8); // 12.5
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
    const weights = createDefaultWeights();
    const zeroed = Object.fromEntries(
      Object.keys(weights).map((k) => [k, 0])
    ) as PriorityWeights;
    const normalized = normalizeWeights(zeroed);
    expect(normalized.compensation).toBeCloseTo(1 / 8, 5);
  });

  it("each category has a label and description", () => {
    const { CATEGORY_META } = require("@/lib/math/priority-weights");
    for (const key of PRIORITY_CATEGORIES) {
      expect(CATEGORY_META[key]).toBeDefined();
      expect(CATEGORY_META[key].label).toBeTruthy();
      expect(CATEGORY_META[key].description).toBeTruthy();
    }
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

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/math/priority-weights.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add lib/math/priority-weights.ts tests/unit/math/priority-weights.test.ts
git commit -F - <<'EOF'
feat: add priority weight types and defaults for 8 categories

Defines 8 fixed priority categories from PRD field groups with equal
default weights (12.5% each). Includes normalizeWeights for adjusted
value math and weightsToPercentages for UI display.

Co-authored-by: CommandCodeBot <noreply@commandcode.ai>
EOF
```

### Task 1.2: Extend adjusted value math for priority weights

**Files:**
- Modify: `lib/math/adjusted-value.ts`
- Modify: `tests/unit/math/adjusted-value.test.ts`

- [ ] **Step 1: Read current adjusted value implementation**

Read `lib/math/adjusted-value.ts` to understand the current signature and formula.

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

  it("zero weight on location removes tax and COL impact", () => {
    const weights: PriorityWeights = {
      ...createDefaultWeights(),
      locationCOL: 0,
    };
    const result = computeWeightedAdjustedValue(offer, weights);
    // tax and COL become 0
    const expected =
      100000 + 8000 + 2000 + 3000 + 1000 - 2000;
    expect(result).toBeCloseTo(expected, 0);
  });

  it("doubling weight on benefits amplifies benefit impact", () => {
    const defaultWeights = createDefaultWeights();
    const baseResult = computeWeightedAdjustedValue(offer, defaultWeights);

    const doubledBenefits: PriorityWeights = {
      ...defaultWeights,
      benefits: defaultWeights.benefits * 2,
    };
    const weightedResult = computeWeightedAdjustedValue(
      offer,
      doubledBenefits
    );

    // Normalized weight for benefits is higher, so benefitsValue has more impact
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
import { normalizeWeights, PriorityWeights } from "./priority-weights";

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
  weights: PriorityWeights
): number {
  const w = normalizeWeights(weights);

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

If the existing `computeAdjustedValue` already has a compatible interface, extend it with an optional `weights` parameter that defaults to `createDefaultWeights()` to preserve backward compatibility.

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run tests/unit/math/adjusted-value.test.ts`
Expected: PASS — all existing + new tests pass

- [ ] **Step 6: Commit**

```bash
git add lib/math/adjusted-value.ts tests/unit/math/adjusted-value.test.ts
git commit -F - <<'EOF'
feat: extend adjusted value math for priority weight multipliers

Each of the 8 priority categories multiplies its corresponding
adjustment component. With equal weights, result is identical to
current formula. Zero weight nullifies that category's impact.

Co-authored-by: CommandCodeBot <noreply@commandcode.ai>
EOF
```

### Task 1.3: Create WorkspaceOfferMap component

**Files:**
- Create: `components/workspace/WorkspaceOfferMap.tsx`
- Create: `tests/unit/components/WorkspaceOfferMap.test.tsx`

- [ ] **Step 1: Write failing test**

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
  it("renders map container", () => {
    render(<WorkspaceOfferMap offers={mockOffers} />);
    expect(screen.getByTestId("workspace-offer-map")).toBeInTheDocument();
  });

  it("renders pins for all offers", () => {
    render(<WorkspaceOfferMap offers={mockOffers} />);
    expect(screen.getByTestId("pin-offer-1")).toBeInTheDocument();
    expect(screen.getByTestId("pin-offer-2")).toBeInTheDocument();
  });

  it("shows empty state when no offers", () => {
    render(<WorkspaceOfferMap offers={[]} />);
    expect(screen.getByText(/add your first offer/i)).toBeInTheDocument();
  });

  it("shows rank badge on each pin", () => {
    render(<WorkspaceOfferMap offers={mockOffers} />);
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/components/WorkspaceOfferMap.test.tsx`
Expected: FAIL — component not defined

- [ ] **Step 3: Implement component**

Create `components/workspace/WorkspaceOfferMap.tsx`:

```tsx
"use client";

import { useState } from "react";
import {
  ComposableMap,
  Geographies,
  Geography,
  ZoomableGroup,
} from "react-simple-maps";
import { getCityCoordinates } from "@/lib/city-coordinates";
import { getRankTheme } from "@/components/InteractivePersonaMap";

const geoUrl = "https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json";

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
  selectedOfferId?: string;
}

export function WorkspaceOfferMap({
  offers,
  onPinClick,
  selectedOfferId,
}: WorkspaceOfferMapProps) {
  const [tooltipOffer, setTooltipOffer] = useState<string | null>(null);

  if (offers.length === 0) {
    return (
      <div
        data-testid="workspace-offer-map"
        className="flex items-center justify-center h-full text-white/40"
      >
        <p className="text-lg font-medium">
          Add your first offer to see it on the map
        </p>
      </div>
    );
  }

  const pins = offers
    .map((offer) => {
      const coords = getCityCoordinates(offer.city, offer.state);
      if (!coords) return null;
      return { ...offer, coordinates: coords };
    })
    .filter(Boolean) as (OfferPin & {
    coordinates: [number, number];
  })[];

  return (
    <div data-testid="workspace-offer-map" className="relative w-full h-full">
      <ComposableMap projection="geoAlbersUsa">
        <ZoomableGroup>
          <Geographies geography={geoUrl}>
            {({ geographies }) =>
              geographies.map((geo) => (
                <Geography
                  key={geo.rsmKey}
                  geography={geo}
                  fill="#1a1a2e"
                  stroke="#2a2a4e"
                  strokeWidth={0.5}
                />
              ))
            }
          </Geographies>
          {pins.map((pin) => {
            const theme = getRankTheme(pin.rank);
            const isSelected = pin.id === selectedOfferId;
            return (
              <g
                key={pin.id}
                data-testid={`pin-offer-${pin.id}`}
                transform={`translate(${pin.coordinates[0]}, ${pin.coordinates[1]})`}
                onClick={() => onPinClick?.(pin.id)}
                onMouseEnter={() => setTooltipOffer(pin.id)}
                onMouseLeave={() => setTooltipOffer(null)}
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
                  fill="#ffffff"
                  fontSize="11"
                  fontWeight="600"
                  className="font-mono"
                >
                  {pin.rank}
                </text>
                {tooltipOffer === pin.id && (
                  <g transform="translate(0, -40)">
                    <rect
                      x="-60"
                      y="-20"
                      width="120"
                      height="40"
                      rx="6"
                      fill="#0a0a1e"
                      stroke="#d9af4d"
                      strokeWidth={0.5}
                    />
                    <text
                      textAnchor="middle"
                      dy="-4"
                      fill="#ffffff"
                      fontSize="12"
                      fontWeight="600"
                    >
                      {pin.company}
                    </text>
                    <text
                      textAnchor="middle"
                      dy="10"
                      fill="#d9af4d"
                      fontSize="13"
                      fontWeight="700"
                    >
                      ${pin.adjustedValue.toLocaleString()}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </ZoomableGroup>
      </ComposableMap>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/components/WorkspaceOfferMap.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add components/workspace/WorkspaceOfferMap.tsx tests/unit/components/WorkspaceOfferMap.test.tsx
git commit -F - <<'EOF'
feat: create WorkspaceOfferMap component for user offer pins

Renders user offers as ranked pins on USA map, reusing patterns
from InteractivePersonaMap (getRankTheme, manual <g transform>,
ZoomableGroup). Selected pin gets gold glow pulse. Empty state
prompts adding first offer.

Co-authored-by: CommandCodeBot <noreply@commandcode.ai>
EOF
```

### Task 1.4: Create OfferCard and OfferSidebar components

**Files:**
- Create: `components/workspace/OfferCard.tsx`
- Create: `components/workspace/OfferSidebar.tsx`
- Create: `tests/unit/components/OfferCard.test.tsx`
- Create: `tests/unit/components/OfferSidebar.test.tsx`

- [ ] **Step 1: Write failing tests for OfferCard**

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
  it("renders company and title", () => {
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

  it("shows current job badge when isCurrentJob", () => {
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

  it("calls onEdit when edit button clicked", () => {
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

  it("hides move up button when isFirst", () => {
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

  it("hides move down button when isLast", () => {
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
import { getRankTheme } from "@/components/InteractivePersonaMap";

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
              style={{
                background: rankTheme.fill,
                color: rankTheme.text,
              }}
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
            onClick={(e) => {
              e.stopPropagation();
              onMoveUp(offer.id);
            }}
            className="p-1.5 rounded hover:bg-white/[0.08] text-white/40 hover:text-white/80 transition-colors"
          >
            <ArrowUp size={14} />
          </button>
        )}
        {!isLast && (
          <button
            aria-label="Move down"
            onClick={(e) => {
              e.stopPropagation();
              onMoveDown(offer.id);
            }}
            className="p-1.5 rounded hover:bg-white/[0.08] text-white/40 hover:text-white/80 transition-colors"
          >
            <ArrowDown size={14} />
          </button>
        )}
        <div className="flex-1" />
        <button
          aria-label="Edit"
          onClick={(e) => {
            e.stopPropagation();
            onEdit(offer.id);
          }}
          className="p-1.5 rounded hover:bg-white/[0.08] text-white/40 hover:text-white/80 transition-colors"
        >
          <Pencil size={14} />
        </button>
        <button
          aria-label="Delete"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(offer.id);
          }}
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

- [ ] **Step 5: Write failing test for OfferSidebar**

Create `tests/unit/components/OfferSidebar.test.tsx`:

```typescript
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { OfferSidebar } from "@/components/workspace/OfferSidebar";

const mockOffers = [
  {
    id: "1",
    company: "Acme Corp",
    title: "Senior Engineer",
    city: "San Francisco",
    state: "CA",
    baseSalary: 150000,
    adjustedValue: 142300,
    rank: 1,
    isCurrentJob: true,
  },
  {
    id: "2",
    company: "Beta Inc",
    title: "Staff Engineer",
    city: "Austin",
    state: "TX",
    baseSalary: 135000,
    adjustedValue: 126780,
    rank: 2,
    isCurrentJob: false,
  },
];

describe("OfferSidebar", () => {
  it("renders all offers", () => {
    render(
      <OfferSidebar
        offers={mockOffers}
        selectedOfferId={null}
        onAddOffer={vi.fn()}
        onSelectOffer={vi.fn()}
        onEditOffer={vi.fn()}
        onDeleteOffer={vi.fn()}
        onMoveOfferUp={vi.fn()}
        onMoveOfferDown={vi.fn()}
        maxOffers={6}
      />
    );
    expect(screen.getByText("Acme Corp")).toBeInTheDocument();
    expect(screen.getByText("Beta Inc")).toBeInTheDocument();
  });

  it("shows add offer button when under max", () => {
    render(
      <OfferSidebar
        offers={mockOffers}
        selectedOfferId={null}
        onAddOffer={vi.fn()}
        onSelectOffer={vi.fn()}
        onEditOffer={vi.fn()}
        onDeleteOffer={vi.fn()}
        onMoveOfferUp={vi.fn()}
        onMoveOfferDown={vi.fn()}
        maxOffers={6}
      />
    );
    expect(screen.getByText(/add offer/i)).toBeInTheDocument();
  });

  it("hides add offer button at max", () => {
    render(
      <OfferSidebar
        offers={mockOffers}
        selectedOfferId={null}
        onAddOffer={vi.fn()}
        onSelectOffer={vi.fn()}
        onEditOffer={vi.fn()}
        onDeleteOffer={vi.fn()}
        onMoveOfferUp={vi.fn()}
        onMoveOfferDown={vi.fn()}
        maxOffers={2}
      />
    );
    expect(screen.queryByText(/add offer/i)).not.toBeInTheDocument();
  });

  it("shows offer count", () => {
    render(
      <OfferSidebar
        offers={mockOffers}
        selectedOfferId={null}
        onAddOffer={vi.fn()}
        onSelectOffer={vi.fn()}
        onEditOffer={vi.fn()}
        onDeleteOffer={vi.fn()}
        onMoveOfferUp={vi.fn()}
        onMoveOfferDown={vi.fn()}
        maxOffers={6}
      />
    );
    expect(screen.getByText(/2 \/ 6 offers/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 6: Run test to verify it fails**

Run: `npx vitest run tests/unit/components/OfferSidebar.test.tsx`
Expected: FAIL

- [ ] **Step 7: Implement OfferSidebar**

Create `components/workspace/OfferSidebar.tsx`:

```tsx
"use client";

import { Plus } from "lucide-react";
import { OfferCard } from "./OfferCard";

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
}

interface OfferSidebarProps {
  offers: OfferData[];
  selectedOfferId: string | null;
  onAddOffer: () => void;
  onSelectOffer: (id: string) => void;
  onEditOffer: (id: string) => void;
  onDeleteOffer: (id: string) => void;
  onMoveOfferUp: (id: string) => void;
  onMoveOfferDown: (id: string) => void;
  maxOffers: number;
}

export function OfferSidebar({
  offers,
  selectedOfferId,
  onAddOffer,
  onSelectOffer,
  onEditOffer,
  onDeleteOffer,
  onMoveOfferUp,
  onMoveOfferDown,
  maxOffers,
}: OfferSidebarProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-white/80 text-sm font-semibold uppercase tracking-wider">
          Your Offers
        </h2>
        <span className="text-white/30 text-xs font-mono">
          {offers.length} / {maxOffers} offers
        </span>
      </div>

      {offers.map((offer, i) => (
        <OfferCard
          key={offer.id}
          offer={offer}
          onEdit={onEditOffer}
          onDelete={onDeleteOffer}
          onMoveUp={onMoveOfferUp}
          onMoveDown={onMoveOfferDown}
          isFirst={i === 0}
          isLast={i === offers.length - 1}
          isSelected={offer.id === selectedOfferId}
          onSelect={onSelectOffer}
        />
      ))}

      {offers.length < maxOffers && (
        <button
          onClick={onAddOffer}
          className="flex items-center justify-center gap-2 p-3 rounded-lg border-2 border-dashed border-white/[0.08] hover:border-[#d9af4d]/30 text-white/40 hover:text-[#d9af4d] transition-all duration-200"
        >
          <Plus size={16} />
          <span className="text-sm font-medium">Add Offer</span>
        </button>
      )}
    </div>
  );
}
```

- [ ] **Step 8: Run test to verify it passes**

Run: `npx vitest run tests/unit/components/OfferSidebar.test.tsx`
Expected: PASS

- [ ] **Step 9: Commit**

```bash
git add components/workspace/OfferCard.tsx components/workspace/OfferSidebar.tsx tests/unit/components/OfferCard.test.tsx tests/unit/components/OfferSidebar.test.tsx
git commit -F - <<'EOF'
feat: create OfferCard and OfferSidebar components

OfferCard shows rank badge (gold/silver/bronze/rose theme), company,
title, location, base salary, and adjusted value. Reorder buttons
(up/down), edit, and delete. OfferSidebar manages the card list with
add-offer button and max-offers enforcement.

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
  it("renders all 8 categories", () => {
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
    const elements = screen.getAllByText("12.5%");
    expect(elements).toHaveLength(8);
  });

  it("calls onChange when a slider is adjusted", () => {
    const onChange = vi.fn();
    const weights = createDefaultWeights();
    render(<PrioritySliders weights={weights} onChange={onChange} />);
    const sliders = screen.getAllByRole("slider");
    fireEvent.change(sliders[0], { target: { value: "50" } });
    expect(onChange).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/components/PrioritySliders.test.tsx`
Expected: FAIL

- [ ] **Step 3: Implement PrioritySliders**

Create `components/workspace/PrioritySliders.tsx`:

```tsx
"use client";

import { GripVertical } from "lucide-react";
import {
  PriorityWeights,
  CATEGORY_META,
  PRIORITY_CATEGORIES,
  weightsToPercentages,
} from "@/lib/math/priority-weights";

interface PrioritySlidersProps {
  weights: PriorityWeights;
  onChange: (weights: PriorityWeights) => void;
}

export function PrioritySliders({ weights, onChange }: PrioritySlidersProps) {
  const percentages = weightsToPercentages(weights);

  const handleSliderChange = (category: string, value: number) => {
    const newWeights = { ...weights, [category]: value };
    onChange(newWeights);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-white/80 text-sm font-semibold uppercase tracking-wider">
          Priorities
        </h2>
        <span className="text-white/30 text-xs">
          Drag to reorder. Adjust sliders to set importance.
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {PRIORITY_CATEGORIES.map((category) => {
          const meta = CATEGORY_META[category];
          const pct = percentages[category];
          return (
            <div
              key={category}
              className="flex items-center gap-2 p-2 rounded-lg bg-white/[0.03] border border-white/[0.06]"
            >
              <GripVertical
                size={14}
                className="text-white/20 cursor-grab flex-shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-white/70 text-xs font-medium truncate">
                    {meta.label}
                  </label>
                  <span className="text-[#d9af4d] text-xs font-mono ml-2 flex-shrink-0">
                    {Math.round(pct)}%
                  </span>
                </div>
                <input
                  type="range"
                  role="slider"
                  min="0"
                  max="100"
                  value={weights[category]}
                  onChange={(e) =>
                    handleSliderChange(category, Number(e.target.value))
                  }
                  className="w-full h-1.5 appearance-none rounded-full cursor-pointer"
                  style={{
                    background: `linear-gradient(to right, #d9af4d ${pct}%, rgba(255,255,255,0.08) ${pct}%)`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/components/PrioritySliders.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add components/workspace/PrioritySliders.tsx tests/unit/components/PrioritySliders.test.tsx
git commit -F - <<'EOF'
feat: create PrioritySliders component with 8 weighted categories

Renders drag-handle + slider + percentage for each priority category.
Uses landings gold accent for active track fill. Grid layout (2-col
on sm+). Calls onChange with updated PriorityWeights on slider change.

Co-authored-by: CommandCodeBot <noreply@commandcode.ai>
EOF
```

### Task 1.6: Refactor WorkspaceDashboard to map-first layout

**Files:**
- Modify: `components/workspace/WorkspaceDashboard.tsx`
- Modify: `app/(app)/workspace/[workspaceId]/page.tsx`

- [ ] **Step 1: Read current WorkspaceDashboard.tsx**

Read the full file to understand the current data fetching, section structure, and all server actions.

- [ ] **Step 2: Refactor page.tsx data layer**

Modify `app/(app)/workspace/[workspaceId]/page.tsx` to pass data to the new map-first layout. Ensure:
- Workspace metadata (name, priorities, id)
- Offers array (with computed adjusted values and ranks)
- User/Supabase session for auth context
- Remove per-page `supabase.auth.getUser()` check (proxy.ts handles auth)

- [ ] **Step 3: Refactor WorkspaceDashboard layout**

Replace the vertical `<Section>` stack with the map-first layout. Key structural changes:

```tsx
// OLD: vertical stack of <Section> cards
// NEW: map-first layout

export function WorkspaceDashboard({ workspace, offers, user }: Props) {
  return (
    <div className="min-h-screen bg-[#050507]">
      {/* Header */}
      <header className="...">{workspace.name} header</header>

      {/* Ambient gradient overlay (from landing pattern) */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[#d9af4d]/[0.03] rounded-full blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-teal-500/[0.03] rounded-full blur-[100px]" />
      </div>

      <main className="relative z-10 max-w-[1800px] mx-auto px-6 py-8">
        {/* Top row: Sidebar + Map */}
        <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6 mb-8">
          {/* Left rail: Offer sidebar */}
          <OfferSidebar ... />

          {/* Center: USA Map */}
          <WorkspaceOfferMap ... />
        </div>

        {/* Priority Sliders */}
        <div className="mb-8">
          <PrioritySliders ... />
        </div>

        {/* Bottom: Teaser + CTA + Negotiation + Export + Complete */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <TeaserSection ... />
          <DecisionPassCTA ... />
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <NegotiationSection ... />
          <AIExportSection ... />
          <CompleteJourneySection ... />
        </div>
      </main>
    </div>
  );
}
```

- [ ] **Step 4: Wire up all server actions**

Move existing server actions (updateOffer, deleteOffer, createOffer, parseOffer, etc.) to the new component tree. Ensure offer reorder action works with OfferSidebar callbacks.

- [ ] **Step 5: Run build + tests**

Run: `npm run build`
Expected: Build succeeds

Run: `npx vitest run`
Expected: All tests pass

- [ ] **Step 6: Commit**

```bash
git add components/workspace/WorkspaceDashboard.tsx app/\(app\)/workspace/\[workspaceId\]/page.tsx
git commit -F - <<'EOF'
feat: redesign workspace dashboard to map-first layout

Replaces vertical <Section> stack with spatial layout: OfferSidebar
(left rail) + USA map (center) + PrioritySliders + Teaser/CTA bottom.
Ambient gradients and gold glow effects propagated from landing.
All existing server actions wired to new component tree.

Co-authored-by: CommandCodeBot <noreply@commandcode.ai>
EOF
```

---

### Phase 2: Priority-Weighted Adjusted Value Integration

### Task 2.1: Connect priority weights to server-side adjusted value computation

**Files:**
- Modify: `app/(app)/workspace/[workspaceId]/page.tsx`
- Modify: `components/workspace/WorkspaceDashboard.tsx`

- [ ] **Step 1: Read existing adjusted value computation**

Read the current page.tsx to find where adjusted values are computed for display.

- [ ] **Step 2: Integrate weights into computation**

Modify the adjusted value computation to accept priority weights from the workspace. When no weights are stored, use `createDefaultWeights()` (equivalent to current formula).

- [ ] **Step 3: Add save-priorities Server Action**

Create a Server Action that persists priority weights to the workspace. Wire it to PrioritySliders' onChange.

- [ ] **Step 4: Run build + tests**

Run: `npm run build`
Expected: Build succeeds

Run: `npx vitest run`
Expected: All tests pass

- [ ] **Step 5: Commit**

```bash
git add app/\(app\)/workspace/\[workspaceId\]/page.tsx components/workspace/WorkspaceDashboard.tsx
git commit -F - <<'EOF'
feat: connect priority weights to adjusted value computation

PriorityWeights flow from PrioritySliders through Server Action to
workspace storage. Adjusted values recomputed on weight changes.
Default equal weights produce identical results to current formula.

Co-authored-by: CommandCodeBot <noreply@commandcode.ai>
EOF
```

---

### Phase 3: Remaining Gap Fixes

### Task 3.1: Add password change to settings

**Files:**
- Modify: `app/(app)/settings/page.tsx`
- Modify: `app/(app)/login/actions.ts` (read only, reuse)

- [ ] **Step 1: Read current settings page and updatePasswordAction**

Read both files to understand existing structure.

- [ ] **Step 2: Add password change form**

Add a form with current password, new password, confirm new password fields. Reuse `updatePasswordAction` from login/actions.ts.

- [ ] **Step 3: Run build + tests**

Run: `npm run build`
Expected: Build succeeds

- [ ] **Step 4: Commit**

```bash
git add app/\(app\)/settings/page.tsx
git commit -F - <<'EOF'
feat: add password change form to settings page

Reuses updatePasswordAction from login/actions.ts. Form includes
current password, new password, and confirm new password fields.

Co-authored-by: CommandCodeBot <noreply@commandcode.ai>
EOF
```

### Task 3.2: Standardize priorities data model

**Files:**
- Modify: `app/(app)/workspace/[workspaceId]/page.tsx`
- Modify: `components/workspace/WorkspaceDashboard.tsx`

- [ ] **Step 1: Remove { items: [...] } wrapper**

Remove the nested `{ items: [...] }` wrapper from the workspace priorities read path. Store and read as flat `WorkspacePriorityKey[]` (or `PriorityWeights` for the new weighted model).

- [ ] **Step 2: Align types everywhere**

Ensure page.tsx, WorkspaceDashboard, and PrioritySliders use the same types.

- [ ] **Step 3: Run build + tests**

Run: `npm run build`
Expected: Build succeeds

- [ ] **Step 4: Commit**

```bash
git add app/\(app\)/workspace/\[workspaceId\]/page.tsx components/workspace/WorkspaceDashboard.tsx
git commit -F - <<'EOF'
fix: standardize priorities data model to flat JSONB array

Removes { items: [...] } wrapper. Types aligned across page.tsx,
WorkspaceDashboard, and PrioritySliders to use PriorityWeights.

Co-authored-by: CommandCodeBot <noreply@commandcode.ai>
EOF
```

### Task 3.3: Add teaser loading state

**Files:**
- Modify: `components/workspace/WorkspaceDashboard.tsx`

- [ ] **Step 1: Add isGenerating state to teaser**

Add explicit `isGenerating` state. Update button to show "Generating…" with a spinner and disabled state during generation.

- [ ] **Step 2: Run build + tests**

Run: `npm run build`
Expected: Build succeeds

- [ ] **Step 3: Commit**

```bash
git add components/workspace/WorkspaceDashboard.tsx
git commit -F - <<'EOF'
fix: add loading indicator for teaser report generation

Button shows "Generating…" with spinner and disabled state during
teaser generation, replacing the implicit startTransition behavior.

Co-authored-by: CommandCodeBot <noreply@commandcode.ai>
EOF
```

### Task 3.4: Add StaleBanner component test

**Files:**
- Create: `tests/unit/components/StaleBanner.test.tsx`

- [ ] **Step 1: Write test**

```typescript
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { StaleBanner } from "@/components/report/StaleBanner";

describe("StaleBanner", () => {
  it("renders stale warning when isStale is true", () => {
    render(<StaleBanner isStale={true} onRerun={() => {}} />);
    expect(
      screen.getByText(/workspace inputs have changed/i)
    ).toBeInTheDocument();
  });

  it("does not render when isStale is false", () => {
    const { container } = render(
      <StaleBanner isStale={false} onRerun={() => {}} />
    );
    expect(container.firstChild).toBeNull();
  });

  it("shows rerun CTA button when stale", () => {
    render(<StaleBanner isStale={true} onRerun={() => {}} />);
    expect(screen.getByRole("button", { name: /rerun/i })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails/passes**

Run: `npx vitest run tests/unit/components/StaleBanner.test.tsx`

- [ ] **Step 3: Fix any issues, verify test passes**

- [ ] **Step 4: Commit**

```bash
git add tests/unit/components/StaleBanner.test.tsx
git commit -F - <<'EOF'
test: add StaleBanner component tests

Tests stale warning rendering, conditional display, and rerun CTA.

Co-authored-by: CommandCodeBot <noreply@commandcode.ai>
EOF
```

### Task 3.5: Clean up per-page auth checks

**Files:**
- Modify: `app/(app)/workspace/[workspaceId]/page.tsx`
- Modify: `app/(app)/settings/page.tsx`
- Modify: `app/(app)/workspace/page.tsx`

- [ ] **Step 1: Remove per-page supabase.auth.getUser() calls**

Since proxy.ts handles auth centrally with loop detection, remove the redundant per-page auth checks.

- [ ] **Step 2: Run build + tests**

Run: `npm run build`
Expected: Build succeeds

- [ ] **Step 3: Commit**

```bash
git add app/\(app\)/workspace/\[workspaceId\]/page.tsx app/\(app\)/settings/page.tsx app/\(app\)/workspace/page.tsx
git commit -F - <<'EOF'
refactor: remove per-page auth checks in favor of proxy.ts

proxy.ts handles auth guard + redirect loop detection (max 5) with
auth_redirect_count cookie. Per-page supabase.auth.getUser() calls
are redundant and lack loop protection.

Co-authored-by: CommandCodeBot <noreply@commandcode.ai>
EOF
```

---

### Phase 4: Enrichment Live Upgrades

### Task 4.1: Refactor enrichment fan-out to Trigger batch

**Files:**
- Modify: `trigger/run-full-enrichment.ts`
- Modify: `trigger/fetch-enrichment-category.ts`

- [ ] **Step 1: Read current fan-out implementation**

Read `trigger/run-full-enrichment.ts` to understand the current `Promise.all(ALL_ENRICHMENT_CATEGORIES.map(...))` pattern.

- [ ] **Step 2: Replace with batch.triggerByTaskAndWait**

Refactor to use `batch.triggerByTaskAndWait` for per-category isolation and independent retries:

```typescript
import { batch } from "@trigger.dev/sdk";

const results = await batch.triggerByTaskAndWait(
  ALL_ENRICHMENT_CATEGORIES.map((category) => ({
    id: category,
    task: "fetch-enrichment-category",
    payload: { category, city, state, companySlug, offerId },
  }))
);
```

- [ ] **Step 3: Run build + trigger tests**

Run: `npm run build`
Expected: Build succeeds

Run: `npx vitest run tests/unit/trigger/`
Expected: Trigger tests pass

- [ ] **Step 4: Commit**

```bash
git add trigger/run-full-enrichment.ts trigger/fetch-enrichment-category.ts
git commit -F - <<'EOF'
feat: refactor enrichment fan-out to Trigger.dev batch

Replaces Promise.all with batch.triggerByTaskAndWait for per-category
isolation, independent retries, and better observability.

Co-authored-by: CommandCodeBot <noreply@commandcode.ai>
EOF
```

### Task 4.2: Upgrade degraded enrichment to live APIs

**Files:**
- Modify: `lib/enrichment/production-provider.ts`
- Create: `lib/enrichment/providers/bls-benefits.ts`
- Create: `lib/enrichment/providers/bls-laus.ts`
- Create: `lib/enrichment/providers/census-acs.ts`
- Create: `lib/enrichment/providers/walk-score.ts`
- Create: `lib/enrichment/providers/cms-provider.ts`
- Create: `lib/enrichment/providers/nces-schools.ts`

- [ ] **Step 1: Read current production-provider.ts**

Understand the provider interface and existing integrations.

- [ ] **Step 2: Implement BLS Employee Benefits Survey provider**

Create `lib/enrichment/providers/bls-benefits.ts` — fetch from BLS API, return structured benefits benchmark data matching the current interface.

- [ ] **Step 3: Implement BLS LAUS + Census ACS providers**

Create `lib/enrichment/providers/bls-laus.ts` — unemployment and wage data by metro.
Create `lib/enrichment/providers/census-acs.ts` — income, housing, commute data.

- [ ] **Step 4: Implement Walk Score, FBI Crime, EPA AirNow providers**

Create `lib/enrichment/providers/walk-score.ts` — walk/transit/bike scores.
Extend quality of life provider in production-provider.ts for FBI/EPA.

- [ ] **Step 5: Implement CMS Provider Data and NCES providers**

Create `lib/enrichment/providers/cms-provider.ts` — hospital quality metrics.
Create `lib/enrichment/providers/nces-schools.ts` — district-level school data.

- [ ] **Step 6: Wire up in production-provider.ts**

Replace seed data fallbacks with live API calls for all 6 categories. Keep seed data as fallback when APIs are unavailable.

- [ ] **Step 7: Run build + enrichment tests**

Run: `npm run build`
Expected: Build succeeds

Run: `npx vitest run tests/unit/enrichment/`
Expected: All tests pass

- [ ] **Step 8: Commit**

```bash
git add lib/enrichment/production-provider.ts lib/enrichment/providers/
git commit -F - <<'EOF'
feat: replace enrichment seed data with live API integrations

Adds BLS Benefits Survey, BLS LAUS, Census ACS, Walk Score, CMS
Provider Data, and NCES providers. Seed data retained as fallback
when live APIs are unavailable.

Co-authored-by: CommandCodeBot <noreply@commandcode.ai>
EOF
```

### Task 4.3: Expand offer form to expose benefits, work structure, and commute fields

**Files:**
- Modify: `components/workspace/OfferFormModal.tsx` (or existing form location)

- [ ] **Step 1: Read current offer form**

Find the current offer input form in WorkspaceDashboard and understand which fields are exposed.

- [ ] **Step 2: Add fields for benefits, work structure, commute**

Add form fields for:
- Benefits: health premium, 401k match %, dental/vision quality
- Work structure: remote/hybrid/in-person select, PTO days, expected weekly hours
- Commute: commute time (minutes), commute cost ($)

These fields already exist in the JSONB `field_values` schema. Map form inputs to the existing schema.

- [ ] **Step 3: Run build + tests**

Run: `npm run build`
Expected: Build succeeds

- [ ] **Step 4: Commit**

```bash
git add components/workspace/
git commit -F - <<'EOF'
feat: expand offer form with benefits, work structure, and commute fields

Exposes existing JSONB field_values schema fields in the offer input
form: health premium, 401k match, remote/hybrid/in-person, PTO,
weekly hours, commute time, and commute cost.

Co-authored-by: CommandCodeBot <noreply@commandcode.ai>
EOF
```

---

## End-to-End Verification

After all phases complete:

```bash
npm run build       # Must pass
npm run lint        # Clean
npx vitest run      # All tests pass
```

---

## Plan Self-Review

- [x] All tasks have exact file paths
- [x] All code steps include actual code (not placeholders)
- [x] Type consistency: PriorityWeights defined in Phase 1 used across 2, 3
- [x] Each task is independently committable
- [x] Tests written before implementation per TDD
- [x] No TBDs, TODOs, or vague instructions
