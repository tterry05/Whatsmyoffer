# Report Source Citations — External Implementation Prompt

> **For you (human):** Copy everything below the `---` line into a **fresh** session with your **implementation model** (DeepSeek).  
> **Saved by Cursor (planning model):** `docs/plans/2026-06-13-report-source-citations.md`  
> **Design spec:** `docs/superpowers/specs/2026-06-13-report-source-citations-design.md`  
> **Implementation model:** deepseek  
> **Phase:** single

---

# IMPLEMENTATION PROMPT — START COPY HERE

You are implementing **report source citations** in the **What's My Offer** codebase. Users must see **where every claim comes from** in full reports, and **source names (not numbers)** in the free teaser to build trust without giving away paid dollar depth.

## Model & session rules

- **Implementation model:** DeepSeek
- **Work from:** repository root
- **Execute ONE task at a time.** Finish verification for the current task before starting the next.
- **After each task:** Report status (`DONE` | `DONE_WITH_CONCERNS` | `BLOCKED`) with files changed and command output.
- **Do NOT skip steps.** Do NOT batch tasks. Do NOT refactor unrelated code.
- **If blocked:** Stop and describe what you need. Do not guess.
- **Do not modify files outside the file map** unless you report `DONE_WITH_CONCERNS` with justification.

## Tools

| Intent | Typical tool |
|--------|----------------|
| Read files | `read_file` / file read |
| Create files | `write_file` / create |
| Edit files | `search_replace` / `edit` / patch |
| Run commands | `terminal` / `bash` / `run_command` |
| Search code | `grep` / codebase search |

## Rules to apply at session start

1. **Red → green → commit** for every behavior-change task.
2. Run verification commands and paste output before claiming pass.
3. **Teaser paywall:** Never expose `numericValue`, dollar amounts, or enrichment percentages in `TeaserSnapshotPublic`. Sources yes; numbers no.
4. **Pre-launch:** No backward-compat migrations — bump schema versions freely.
5. Match existing Tailwind brand classes (`brand-gold`, `brand-muted`, `brand-teal`, `surface`).

## Goal

Every quantitative claim in full reports shows a named source with vintage/confidence. Teaser shows source labels per signal category and aggregate source count — without numeric enrichment values or adjusted-value dollars.

## Architecture (locked — do not redesign)

- `lib/sources/source-catalog.ts` maps provider ids → human labels + URLs.
- `lib/reports/build-sourced-claims.ts` builds `SourcedClaim[]` from enrichment + adjusted-value breakdown (pure functions).
- `buildFullReportSnapshot` adds `schemaVersion: 2`, `sourcedClaims`, `sourcesAppendix`, `methodology`.
- `buildPublicTeaserSnapshot` bumps to `schemaVersion: 3` with per-chip `source` refs, no numbers.
- UI components render citations; old snapshots without `sourcedClaims` still work.

## Tech stack

TypeScript, Next.js 16 App Router, React 19, Vitest, Tailwind CSS 4.

## Embedded repo context

### Product rules (teaser vs full)

| Teaser SHOWS | Teaser HIDES |
|--------------|--------------|
| Source name per category | Exact adjusted value $ |
| ready/pending/degraded status | Breakdown dollar lines |
| Source count aggregate | Tax %, COL index, QoL scores |
| Rank order + rank labels | Risk $ detail, narrative |

### Existing types to extend

`lib/reports/build-snapshot.ts` already has:

```typescript
export interface PerOfferSnapshot {
  adjustedValue: number;
  adjustedValueBreakdown: Record<string, unknown>;
  signals: string[];
  riskFlags: string[];
  nextSteps: string[];
  hiddenValue: string[];
}

export interface FullReportSnapshot {
  schemaVersion: 1; // bump to 2
  // ... rankings, perOffer, crossOffer, narrative
  enrichment: {
    byOfferId: Record<string, Array<{
      category: string;
      provider: string;
      degraded: boolean;
      payload: Record<string, unknown>;
    }>>;
    summary: Array<{ category: string; provider: string; degraded: boolean }>;
  };
}
```

`lib/teaser/teaser-payload.ts` — `TeaserSnapshotPublic` is `schemaVersion: 2`; bump to **3**.

`lib/enrichment/teaser-enrichment.ts` — highlights already have `source: string` (provider id) but public teaser strips it.

`components/report/FullReportViewer.tsx` — does NOT render breakdown or enrichment today.

### DO NOT MODIFY

- `app/(marketing)/`
- `components/InteractivePersonaMap.tsx`
- `lib/math/adjusted-value.ts` (math logic unchanged)

### File map for this feature

| Action | Path |
|--------|------|
| Create | `lib/sources/types.ts` |
| Create | `lib/sources/source-catalog.ts` |
| Create | `lib/reports/build-sourced-claims.ts` |
| Create | `components/report/SourceBadge.tsx` |
| Create | `components/report/SourcedBreakdownTable.tsx` |
| Create | `components/report/SourcesAppendix.tsx` |
| Create | `tests/unit/sources/source-catalog.test.ts` |
| Create | `tests/unit/reports/build-sourced-claims.test.ts` |
| Create | `tests/unit/teaser/teaser-source-policy.test.ts` |
| Modify | `lib/reports/build-snapshot.ts` |
| Modify | `lib/teaser/teaser-payload.ts` |
| Modify | `lib/ai/report-narrative.ts` |
| Modify | `trigger/offer-tasks.ts` |
| Modify | `components/report/FullReportViewer.tsx` |
| Modify | `components/workspace/WorkspaceDashboard.tsx` |
| Modify | `tests/unit/reports/build-snapshot.test.ts` |
| Modify | `tests/unit/teaser/teaser-payload.test.ts` |

---

## Task 1: Source types + catalog

**Files:**
- Create: `lib/sources/types.ts`
- Create: `lib/sources/source-catalog.ts`
- Create: `tests/unit/sources/source-catalog.test.ts`

**Context:** Central mapping from internal provider ids to user-facing labels. Import ids from `lib/enrichment/source-registry.ts`.

- [ ] **Step 1: Write the failing test**

```typescript
// tests/unit/sources/source-catalog.test.ts
import { describe, expect, it } from "vitest";
import { ENRICHMENT_SOURCE_REGISTRY } from "@/lib/enrichment/source-registry";
import { resolveSourceRef } from "@/lib/sources/source-catalog";

describe("source-catalog", () => {
  it("resolves every enrichment registry id", () => {
    for (const entry of ENRICHMENT_SOURCE_REGISTRY) {
      const ref = resolveSourceRef(entry.id);
      expect(ref.id).toBe(entry.id);
      expect(ref.label.length).toBeGreaterThan(3);
      expect(ref.confidence).toBe("verified");
    }
  });

  it("resolves legacy tax fallback", () => {
    const ref = resolveSourceRef("legacy-state-brackets");
    expect(ref.label).toMatch(/legacy/i);
    expect(ref.confidence).toBe("degraded");
  });

  it("falls back for unknown provider strings", () => {
    const ref = resolveSourceRef("unknown-provider-xyz");
    expect(ref.label).toBe("unknown-provider-xyz");
    expect(ref.confidence).toBe("degraded");
  });
});
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
npx vitest run tests/unit/sources/source-catalog.test.ts
```

Expected: FAIL — module not found

- [ ] **Step 3: Write minimal implementation**

Create `lib/sources/types.ts`:

```typescript
export type SourceConfidence = "verified" | "degraded" | "pending" | "user-provided";

export interface DataSourceRef {
  id: string;
  label: string;
  url?: string;
  datasetVintage?: string;
  fetchedAt?: string;
  confidence: SourceConfidence;
}

export interface SourcedClaim {
  id: string;
  label: string;
  displayValue?: string;
  numericValue?: number | null;
  section:
    | "adjusted_value"
    | "compensation"
    | "tax"
    | "cost_of_living"
    | "benefits"
    | "commute"
    | "signal"
    | "risk"
    | "benchmark";
  source: DataSourceRef;
  methodologyNote?: string;
  degraded?: boolean;
}
```

Create `lib/sources/source-catalog.ts` with `CATALOG` entries for all registry ids plus `user-input`, `legacy-state-brackets`, `derived-wmo`, and:

```typescript
import type { DataSourceRef, SourceConfidence } from "@/lib/sources/types";

export function resolveSourceRef(
  providerId: string,
  overrides?: Partial<Pick<DataSourceRef, "datasetVintage" | "fetchedAt" | "confidence">>
): DataSourceRef {
  const base = CATALOG[providerId];
  if (base) {
    return { ...base, ...overrides };
  }
  return {
    id: providerId,
    label: providerId,
    confidence: overrides?.confidence ?? "degraded",
    ...overrides,
  };
}
```

Include URLs from design spec for api-ninjas-tax, bls-oews, fbi-crime, etc.

- [ ] **Step 4: Run test — expect PASS**

```bash
npx vitest run tests/unit/sources/source-catalog.test.ts
```

- [ ] **Step 5: Commit**

```bash
git add lib/sources/types.ts lib/sources/source-catalog.ts tests/unit/sources/source-catalog.test.ts
git commit -m "feat(sources): add source catalog and types"
```

**STOP.** Report Task 1 status before Task 2.

---

## Task 2: Build sourced claims

**Files:**
- Create: `lib/reports/build-sourced-claims.ts`
- Create: `tests/unit/reports/build-sourced-claims.test.ts`

**Context:** Pure builders connecting enrichment providers to breakdown line items.

- [ ] **Step 1: Write the failing test**

```typescript
// tests/unit/reports/build-sourced-claims.test.ts
import { describe, expect, it } from "vitest";
import { buildAdjustedValueClaims, toTeaserPublicClaims } from "@/lib/reports/build-sourced-claims";
import type { EnrichmentResult } from "@/lib/enrichment/providers";
import { calculateAdjustedValue } from "@/lib/math/adjusted-value";

const enrichment = new Map<string, EnrichmentResult>([
  {
    category: "tax",
    provider: "api-ninjas-tax",
    degraded: false,
    payload: { totalEffectiveRate: 0.089 },
  },
  {
    category: "cost_of_living",
    provider: "api-ninjas-col",
    degraded: false,
    payload: { colIndex: 112 },
  },
].map((r) => [r.category, r] as const));

describe("build-sourced-claims", () => {
  it("cites api-ninjas-tax on tax line when enrichment present", () => {
    const breakdown = calculateAdjustedValue({
      compensation: { baseSalary: 150_000 },
      location: { state: "CA", colIndex: 112, totalEffectiveTaxRate: 0.089 },
    });
    const claims = buildAdjustedValueClaims(
      { baseSalary: 150_000, state: "CA" },
      breakdown,
      enrichment
    );
    const taxClaim = claims.find((c) => c.id === "breakdown.tax");
    expect(taxClaim?.source.id).toBe("api-ninjas-tax");
    expect(taxClaim?.displayValue).toMatch(/\$/);
  });

  it("cites legacy brackets when no enrichment tax rate", () => {
    const breakdown = calculateAdjustedValue({
      compensation: { baseSalary: 150_000 },
      location: { state: "CA" },
    });
    const claims = buildAdjustedValueClaims(
      { baseSalary: 150_000, state: "CA" },
      breakdown,
      new Map()
    );
    expect(claims.find((c) => c.id === "breakdown.tax")?.source.id).toBe("legacy-state-brackets");
  });

  it("strips numeric fields for teaser", () => {
    const claims = buildAdjustedValueClaims(
      { baseSalary: 150_000, state: "CA" },
      calculateAdjustedValue({
        compensation: { baseSalary: 150_000 },
        location: { state: "CA", totalEffectiveTaxRate: 0.05 },
      }),
      enrichment
    );
    const teaser = toTeaserPublicClaims(claims);
    expect(teaser.every((c) => c.numericValue === undefined)).toBe(true);
    expect(teaser.every((c) => c.displayValue === undefined)).toBe(true);
    expect(JSON.stringify(teaser)).not.toMatch(/\$[\d,]+/);
  });
});
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
npx vitest run tests/unit/reports/build-sourced-claims.test.ts
```

- [ ] **Step 3: Implement `lib/reports/build-sourced-claims.ts`**

Implement at minimum:

- `buildAdjustedValueClaims(offer, breakdown, enrichmentMap)` — ids: `breakdown.gross`, `breakdown.tax`, `breakdown.col`, `breakdown.benefits`, `breakdown.commute`, `breakdown.adjusted`
- `buildSignalClaims(offer, enrichmentMap)` — mirror logic from `buildSignals()` in build-snapshot.ts
- `buildRiskClaims(offer, enrichmentMap)` — mirror `buildRiskFlags()` where applicable
- `buildAllSourcedClaims(offer, breakdown, enrichmentMap)` — concat
- `buildSourcesAppendix(claimsByOfferId: Record<string, SourcedClaim[]>)` — dedupe by source id
- `toTeaserPublicClaims(claims)` — omit `displayValue`, `numericValue`; filter out dollar-heavy risk claims

Use `resolveSourceRef` with `datasetVintage` from enrichment payload `sourceVersion` when present.

Methodology notes (static strings):

- Tax: "Effective rate applied to gross package; purchasing-power estimate, not total tax liability."
- COL: "Relative to national index baseline of 100."
- Benefits: "Estimated from market benchmark when offer-specific values absent."

- [ ] **Step 4: Run test — expect PASS**

```bash
npx vitest run tests/unit/reports/build-sourced-claims.test.ts
```

- [ ] **Step 5: Commit**

```bash
git add lib/reports/build-sourced-claims.ts tests/unit/reports/build-sourced-claims.test.ts
git commit -m "feat(reports): build sourced claims from enrichment and breakdown"
```

**STOP.** Report Task 2 status before Task 3.

---

## Task 3: Wire full report snapshot (schema v2)

**Files:**
- Modify: `lib/reports/build-snapshot.ts`
- Modify: `tests/unit/reports/build-snapshot.test.ts`

- [ ] **Step 1: Extend failing test**

Add to `tests/unit/reports/build-snapshot.test.ts`:

```typescript
expect(snapshot.schemaVersion).toBe(2);
expect(snapshot.perOffer["offer-b"].sourcedClaims?.length).toBeGreaterThan(0);
expect(snapshot.sourcesAppendix?.length).toBeGreaterThan(0);
expect(snapshot.methodology?.disclaimer).toMatch(/not tax/i);
```

Update existing `schemaVersion` assertion from `1` to `2`.

- [ ] **Step 2: Run test — expect FAIL**

```bash
npx vitest run tests/unit/reports/build-snapshot.test.ts
```

- [ ] **Step 3: Modify `build-snapshot.ts`**

1. Change `FullReportSnapshot.schemaVersion` to `2`.
2. Extend `PerOfferSnapshot` with `sourcedClaims: SourcedClaim[]`.
3. Add top-level `sourcesAppendix` and `methodology: { adjustedValueFormula: string; disclaimer: string }`.
4. In `buildFullReportSnapshot` loop, call `buildAllSourcedClaims` after `resolveAdjustedValue`.
5. Build appendix from all per-offer claims.
6. Set methodology disclaimer: "What's My Offer provides educational decision support, not tax, legal, or financial advice. Figures are modeled estimates."

Keep existing `signals`, `hiddenValue`, `enrichment` fields unchanged.

- [ ] **Step 4: Run test — expect PASS**

```bash
npx vitest run tests/unit/reports/build-snapshot.test.ts
```

- [ ] **Step 5: Commit**

```bash
git add lib/reports/build-snapshot.ts tests/unit/reports/build-snapshot.test.ts
git commit -m "feat(reports): attach sourced claims to full report snapshot v2"
```

**STOP.** Report Task 3 status before Task 4.

---

## Task 4: Teaser snapshot schema v3 with sources (no numbers)

**Files:**
- Modify: `lib/teaser/teaser-payload.ts`
- Modify: `lib/enrichment/teaser-enrichment.ts` (use `resolveSourceRef` for highlight source)
- Modify: `tests/unit/teaser/teaser-payload.test.ts`
- Create: `tests/unit/teaser/teaser-source-policy.test.ts`

- [ ] **Step 1: Write failing tests**

Update `teaser-payload.test.ts`:

```typescript
expect(snapshot.schemaVersion).toBe(3);
expect(snapshot.sourceCount).toBeGreaterThan(0);
expect(snapshot.sourcesSummary.length).toBeGreaterThan(0);
expect(snapshot.offers[0]?.signalChips[0]?.source?.label).toBeTruthy();
```

Create `teaser-source-policy.test.ts`:

```typescript
import { describe, expect, it } from "vitest";
import { buildPublicTeaserSnapshot } from "@/lib/teaser/teaser-payload";
import { resolveSourceRef } from "@/lib/sources/source-catalog";

describe("teaser source policy", () => {
  it("never includes dollar or percent values in public JSON", () => {
    const snapshot = buildPublicTeaserSnapshot({
      rankings: [{ offerId: "a", companyName: "Acme", adjustedValue: 200_000 }],
      enrichmentByOffer: [{
        offerId: "a",
        highlights: [{
          category: "tax",
          label: "State tax drag",
          value: "8.9% effective",
          source: resolveSourceRef("api-ninjas-tax"),
        }],
      }],
    });
    const json = JSON.stringify(snapshot);
    expect(json).not.toMatch(/\$[\d,]+/);
    expect(json).not.toMatch(/8\.9%/);
    expect(snapshot.offers[0]?.signalChips[0]?.source?.id).toBe("api-ninjas-tax");
  });
});
```

Update `TeaserEnrichmentHighlight` in teaser-enrichment to use `DataSourceRef` or keep string and resolve in payload builder.

- [ ] **Step 2: Run tests — expect FAIL**

```bash
npx vitest run tests/unit/teaser/
```

- [ ] **Step 3: Implement teaser v3**

In `teaser-payload.ts`:

1. `schemaVersion: 3`
2. `TeaserSignalChip` adds optional `source?: DataSourceRef`
3. Add `sourceCount`, `sourcesSummary`, `methodologyDisclaimer`
4. In `buildPublicTeaserSnapshot`, map highlights to chips with `source` from highlight, `status` from value presence — **do not put `value` on chip**
5. Dedupe sources into `sourcesSummary`
6. Set `methodologyDisclaimer`: "Tax drag and cost-of-living figures are modeled purchasing-power estimates from verified public and licensed data sources — not personal tax advice."

Update highlight type in `getTeaserEnrichmentHighlights` to set `source: resolveSourceRef(taxCached.provider, { datasetVintage: taxCached.sourceVersion ?? undefined })`.

- [ ] **Step 4: Run tests — expect PASS**

```bash
npx vitest run tests/unit/teaser/
```

- [ ] **Step 5: Commit**

```bash
git add lib/teaser/teaser-payload.ts lib/enrichment/teaser-enrichment.ts tests/unit/teaser/
git commit -m "feat(teaser): schema v3 source citations without numeric values"
```

**STOP.** Report Task 4 status before Task 5.

---

## Task 5: Report UI components

**Files:**
- Create: `components/report/SourceBadge.tsx`
- Create: `components/report/SourcedBreakdownTable.tsx`
- Create: `components/report/SourcesAppendix.tsx`
- Modify: `components/report/FullReportViewer.tsx`

- [ ] **Step 1: Implement components**

`SourceBadge` — shows `source.label`, link if `url`, muted style if `confidence !== "verified"`.

`SourcedBreakdownTable` — props: `claims: SourcedClaim[]` filtered to `section` in tax/col/benefits/commute/compensation; columns Component | Amount | Source.

`SourcesAppendix` — props: `appendix` from snapshot; list with external links.

- [ ] **Step 2: Update FullReportViewer**

After adjusted value per offer, if `detail.sourcedClaims?.length`, render `SourcedBreakdownTable`.

At bottom (before back link), if `snapshot.sourcesAppendix`, render `SourcesAppendix` + methodology disclaimer.

Graceful fallback: if no `sourcedClaims`, keep current bullets-only UI.

- [ ] **Step 3: Verify build**

```bash
npm run build
```

Expected: compiles without type errors

- [ ] **Step 4: Commit**

```bash
git add components/report/
git commit -m "feat(ui): sourced breakdown and appendix in full report viewer"
```

**STOP.** Report Task 5 status before Task 6.

---

## Task 6: Teaser UI in workspace

**Files:**
- Modify: `components/workspace/WorkspaceDashboard.tsx`

- [ ] **Step 1: Update teaser chip rendering**

Change signal chip from:

```tsx
{chip.label}: {chip.status === "ready" ? "✓" : "…"}
```

To show source:

```tsx
<span className="...">
  {chip.label} · {chip.source?.label ?? "Source pending"}
  {chip.status === "ready" ? " ✓" : " …"}
</span>
```

Below chips, add:

```tsx
{teaserPublic.sourceCount > 0 ? (
  <p className="text-xs text-brand-muted">
    {teaserPublic.sourceCount} verified data sources consulted.
  </p>
) : null}
{teaserPublic.methodologyDisclaimer ? (
  <p className="text-xs text-brand-muted/80">{teaserPublic.methodologyDisclaimer}</p>
) : null}
```

Optional: render `sourcesSummary` as compact linked list (labels only).

- [ ] **Step 2: Verify build**

```bash
npm run build
```

- [ ] **Step 3: Commit**

```bash
git add components/workspace/WorkspaceDashboard.tsx
git commit -m "feat(ui): show source citations in workspace teaser preview"
```

**STOP.** Report Task 6 status before Task 7.

---

## Task 7: Narrative sources appendix (structured, not LLM)

**Files:**
- Modify: `lib/ai/report-narrative.ts`
- Modify: `trigger/offer-tasks.ts` (only if append happens there instead)

- [ ] **Step 1: Add helper in `report-narrative.ts`**

```typescript
export function appendSourcesSection(
  narrative: string,
  appendix: Array<{ label: string; url?: string; categories: string[] }>
): string {
  if (!appendix.length) return narrative;
  const lines = appendix.map(
    (s) => `- ${s.label}${s.url ? ` (${s.url})` : ""}: ${s.categories.join(", ")}`
  );
  return `${narrative.trim()}\n\n## Data sources\n${lines.join("\n")}`;
}
```

- [ ] **Step 2: Wire in report generation**

In `trigger/offer-tasks.ts` where `generateReportNarrative` is called and snapshot is built, after narrative returns:

```typescript
narrative = appendSourcesSection(narrative, snapshot.sourcesAppendix.map(...));
```

Or pass appendix into `generateReportNarrative` and append before return.

- [ ] **Step 3: Add unit test**

```typescript
// tests/unit/ai/report-narrative.test.ts (create if missing)
import { appendSourcesSection } from "@/lib/ai/report-narrative";
import { describe, expect, it } from "vitest";

it("appends structured sources section", () => {
  const result = appendSourcesSection("Summary.", [
    { label: "API Ninjas Tax", url: "https://api-ninjas.com", categories: ["tax"] },
  ]);
  expect(result).toContain("## Data sources");
  expect(result).toContain("API Ninjas Tax");
});
```

- [ ] **Step 4: Run test**

```bash
npx vitest run tests/unit/ai/report-narrative.test.ts
```

- [ ] **Step 5: Commit**

```bash
git add lib/ai/report-narrative.ts trigger/offer-tasks.ts tests/unit/ai/report-narrative.test.ts
git commit -m "feat(reports): append structured sources section to narrative"
```

**STOP.** Report Task 7 status before final verification.

---

## Final verification (after Task 7)

```bash
npx vitest run
npm run lint
npm run build
```

Report full summary. Do not claim success without running these.

## Definition of done

- [ ] Full report shows sourced breakdown table + sources appendix for new snapshots
- [ ] Teaser shows source labels and source count; public JSON has no $ or % enrichment values
- [ ] `schemaVersion` 2 full / 3 teaser in new snapshots
- [ ] Old snapshots without `sourcedClaims` still render
- [ ] No changes under `app/(marketing)/`
- [ ] All tests pass, lint clean, build succeeds

## Review checklist (for human / planning model)

1. Open generated teaser `report_snapshot.public` — confirm no numeric enrichment values.
2. Generate full report — tax line shows API Ninjas when enriched.
3. Legacy tax fallback shows `legacy-state-brackets` source.
4. `SourcesAppendix` dedupes providers across offers.
5. Narrative ends with `## Data sources` bullets matching appendix.

# END COPY
