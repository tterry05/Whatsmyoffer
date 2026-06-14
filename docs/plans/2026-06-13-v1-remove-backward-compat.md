# V1 Remove Backward Compatibility — External Implementation Prompt

> **For you (human):** Copy everything below the `---` line into a **fresh** DeepSeek session.  
> **Saved by Cursor (planning model):** `docs/plans/2026-06-13-v1-remove-backward-compat.md`  
> **Implementation model:** DeepSeek  
> **Phase:** Two phases — complete **Phase A** fully before starting **Phase B** (fresh session or same session after A passes).

---

# IMPLEMENTATION PROMPT — START COPY HERE

You are implementing **V1 cleanup: remove all backward-compatibility, legacy, and temporary fallback code** in the **What's My Offer** codebase.

## Model & session rules

- **Implementation model:** DeepSeek
- **Work from:** repository root (`Whatsmyoffer/`)
- **Execute ONE task at a time.** Finish verification for the current task before starting the next.
- **After each task:** Report status (`DONE` | `DONE_WITH_CONCERNS` | `BLOCKED`) with files changed and command output.
- **Do NOT skip steps.** Do NOT batch tasks. Do NOT refactor unrelated code.
- **If blocked:** Stop and describe what you need. Do not guess.

## Tools

| Intent | Typical tool |
|--------|----------------|
| Read files | `read_file` / file read |
| Create files | `write_file` / create |
| Edit files | `search_replace` / `edit` / patch |
| Run commands | `terminal` / `bash` / `run_command` |
| Search code | `grep` / codebase search |

## Rules to apply at session start

1. **Red → green → refactor** for every behavior-changing task.
2. Run `npx vitest run <path>` after each task; run full gate only at phase end.
3. **Pre-launch policy:** No backward compatibility. Break schemas freely. `supabase db reset` is acceptable.
4. **Do not modify files outside the task file map** unless `DONE_WITH_CONCERNS` with justification.

## Goal

Delete every code path that exists only to support old formats, legacy math, dual storage, or incremental migration — and align the app with **V1-only** behavior: enrichment-backed tax/COL, column-first offer storage, no deprecated wrappers.

## Architecture (locked — do not redesign)

| Area | V1 rule |
|------|---------|
| **Tax drag** | Only `location.totalEffectiveTaxRate` from API Ninjas cache/enrichment. If absent → `tax: 0`. **Delete** CA/NY/IL bracket math entirely. |
| **COL** | Only `location.colIndex` from enrichment. If absent → `costOfLiving: 0` (already true). |
| **Source citations** | Remove `legacy-state-brackets` and `derived-wmo`. Use `api-ninjas-tax`, `api-ninjas-col`, `user-input`, or `cache-miss` (degraded). |
| **Offer storage** | Typed Postgres columns + `field_meta` (review metadata). **Drop** `field_values` JSONB column and all bridges. |
| **Ranking math** | Read benefit/commute/geo from typed columns on `OfferRankingInput`, not `fieldValues` shim. |
| **Deprecated APIs** | Delete `runFullEnrichment` wrapper and `scrapeCompanyHealth`; update callers. |

### Explicitly KEEP (not backward compat)

- **Enrichment provider chains** (e.g. Apify → BLS OEWS → Census ACS for salary; BLS+Census for local economy) — these are V1 product behavior per `ENRICHMENT_DATA.md`.
- **`derived-col-index-fallback`** / **`derived-col-index`** provider ids when COL exists but BLS/Census labor data is missing — V1 degraded enrichment, not legacy compat.
- **`bulk-reference-data.ts`** static state tables for healthcare/QoL tier-1 ingest — rename provider `commonwealth-fund-seed` → `commonwealth-fund-reference` only (optional in Phase B Task 8).
- **`field_meta` + `field-values.ts`** — review metadata for parsed fields; NOT the deprecated `field_values` column.
- **React `fallback=` props**, `safe-redirect` fallback path, `site.ts` URL fallback — unrelated patterns.
- **`schemaVersion` on snapshots** (report=2, teaser=3) — current format version, not old-format support.

### DO NOT MODIFY

- `app/(marketing)/` and demo map marketing surfaces
- `lib/content/guides.ts`, `lib/content/comparisons.ts` (content copy only)
- `.agents/skills/**`
- Stripe webhook logic unless a test breaks

### Key files (current state)

| File | Role |
|------|------|
| `lib/math/adjusted-value.ts` | Has CA/NY/IL bracket fallback lines 48–180 — **delete** |
| `lib/reports/build-sourced-claims.ts` | Cites `legacy-state-brackets` / `derived-wmo` — **rewrite** |
| `lib/sources/source-catalog.ts` | Catalog entries for legacy ids — **remove** |
| `lib/offers/offer-db-select.ts` | `offerColumnsToFieldValues` bridge — **delete** |
| `lib/workspace/offer-rankings.ts` | Reads `fieldValues` shim — **use columns** |
| `app/(app)/workspace/actions.ts` | Writes empty `field_values` on insert/update — **remove** |
| `trigger/offer-tasks.ts` | `@deprecated runFullEnrichment` — **delete** |
| `lib/enrichment/scrapers/apify.ts` | `@deprecated scrapeCompanyHealth` — **delete** |
| `lib/offers/field-schema.ts` | Zod for deprecated `field_values` shape — **delete** |
| `supabase/migrations/20260606181500_initial_schema.sql` | Defines `field_values` column — update blueprint + new migration |

## Verification commands

```bash
npx vitest run tests/unit/math/adjusted-value.test.ts
npx vitest run tests/unit/reports/build-sourced-claims.test.ts
npx vitest run tests/unit/sources/source-catalog.test.ts
npx vitest run tests/unit/workspace/offer-rankings.test.ts
npx vitest run tests/unit/trigger/offer-tasks.test.ts
npx vitest run tests/integration/workspace/actions.test.ts
npm run lint
npm run build
```

---

# PHASE A — Math & source citations

Checkpoint: legacy tax math gone; citations use enrichment / user-input / cache-miss only; Phase A tests pass.

---

## Task 1: Remove legacy state tax brackets from adjusted-value math

**Files:**
- Modify: `lib/math/adjusted-value.ts`
- Modify: `tests/unit/math/adjusted-value.test.ts`

**Context:** V1 requires API Ninjas effective rate only. Bracket constants and progressive tax helpers exist solely for offline/legacy fallback.

- [ ] **Step 1: Write the failing test**

Replace the test `"calculates tax drag relative to 0% baseline correctly"` with:

```typescript
  it("uses enrichment effective rate when provided", () => {
    const result = calculateAdjustedValue({
      compensation: { baseSalary: 150_000 },
      location: { state: "TX", totalEffectiveTaxRate: 0.05 },
    });
    expect(result.tax).toBe(-7500);
  });

  it("returns zero tax drag when enrichment rate is absent", () => {
    for (const state of ["WA", "TX", "CA", "NY", "IL"]) {
      const result = calculateAdjustedValue({
        compensation: { baseSalary: 150_000 },
        location: { state },
      });
      expect(result.tax).toBe(0);
    }

    const nyc = calculateAdjustedValue({
      compensation: { baseSalary: 150_000 },
      location: { city: "New York", state: "NY" },
    });
    expect(nyc.tax).toBe(0);
  });
```

Remove any test that asserts CA progressive or NY local bracket amounts.

- [ ] **Step 2: Run test — expect FAIL**

```bash
npx vitest run tests/unit/math/adjusted-value.test.ts
```

Expected: FAIL — CA/NY/IL cases still return non-zero tax without enrichment rate.

- [ ] **Step 3: Implement**

In `lib/math/adjusted-value.ts`:

1. Delete `CA_BRACKETS`, `NY_BRACKETS`, and `calculateProgressiveTax`.
2. Delete the comment on line 14 referencing legacy brackets.
3. After the `totalEffectiveTaxRate` block (lines 146–161), replace the legacy fallback block (lines 163–180) with:

```typescript
  const tax = 0;
  const adjustedValue = grossPackage + tax + costOfLiving + benefits + flexCommute || 0;

  return {
    grossPackage,
    tax,
    costOfLiving,
    benefits,
    flexCommute,
    adjustedValue,
  };
```

4. Update the `LocationInput` JSDoc to: `/** API Ninjas / enrichment cache effective rate (0–1). Required for non-zero tax drag. */`

- [ ] **Step 4: Run test — expect PASS**

```bash
npx vitest run tests/unit/math/adjusted-value.test.ts
```

- [ ] **Step 5: Commit**

```bash
git add lib/math/adjusted-value.ts tests/unit/math/adjusted-value.test.ts
git commit -m "refactor(math): remove legacy state tax bracket fallback"
```

**STOP.** Report Task 1 status before Task 2.

---

## Task 2: Remove legacy source catalog entries

**Files:**
- Modify: `lib/sources/source-catalog.ts`
- Modify: `tests/unit/sources/source-catalog.test.ts`

**Context:** `legacy-state-brackets` and `derived-wmo` must not exist in V1.

- [ ] **Step 1: Write the failing test**

In `tests/unit/sources/source-catalog.test.ts`, **delete** the test `"resolves legacy tax fallback"`.

Add:

```typescript
  it("does not expose legacy backward-compat source ids", () => {
    expect(() => resolveSourceRef("legacy-state-brackets")).not.toThrow();
    const legacy = resolveSourceRef("legacy-state-brackets");
    const derived = resolveSourceRef("derived-wmo");
    // After cleanup these should NOT be first-class catalog entries with legacy labels
    expect(legacy.label).not.toMatch(/legacy/i);
    expect(derived.id).not.toBe("derived-wmo");
  });
```

(Adjust assertion after implementation: unknown ids fall through to generic degraded ref — that's OK.)

- [ ] **Step 2: Run test — expect FAIL**

```bash
npx vitest run tests/unit/sources/source-catalog.test.ts
```

Expected: FAIL on new test (legacy label still matches `/legacy/i`).

- [ ] **Step 3: Implement**

In `lib/sources/source-catalog.ts`, delete entire catalog entries:
- `"legacy-state-brackets"` (lines 145–149)
- `"derived-wmo"` (lines 150–154)

Keep `"cache-miss"` entry.

- [ ] **Step 4: Run test — expect PASS**

```bash
npx vitest run tests/unit/sources/source-catalog.test.ts
```

- [ ] **Step 5: Commit**

```bash
git add lib/sources/source-catalog.ts tests/unit/sources/source-catalog.test.ts
git commit -m "refactor(sources): drop legacy-state-brackets and derived-wmo catalog entries"
```

**STOP.** Report Task 2 status before Task 3.

---

## Task 3: V1 source citations in build-sourced-claims

**Files:**
- Modify: `lib/reports/build-sourced-claims.ts`
- Modify: `tests/unit/reports/build-sourced-claims.test.ts`

**Context:** When enrichment is missing, cite `cache-miss` (degraded), not legacy brackets or derived-wmo. User-composed values use `user-input`.

- [ ] **Step 1: Write the failing test**

Replace test `"cites legacy brackets when no enrichment tax rate"` with:

```typescript
  it("cites cache-miss when enrichment tax is absent", () => {
    const breakdown = calculateAdjustedValue({
      compensation: { baseSalary: 150_000 },
      location: { state: "CA" },
    });
    const claims = buildAdjustedValueClaims(
      { baseSalary: 150_000, state: "CA" },
      breakdown,
      new Map()
    );
    const taxClaim = claims.find((c) => c.id === "breakdown.tax");
    expect(taxClaim?.source.id).toBe("cache-miss");
    expect(taxClaim?.degraded).toBe(true);
    expect(breakdown.tax).toBe(0);
  });
```

Add:

```typescript
  it("cites user-input for adjusted value composite line", () => {
    const breakdown = calculateAdjustedValue({
      compensation: { baseSalary: 100_000 },
      location: { totalEffectiveTaxRate: 0.08, colIndex: 100 },
    });
    const claims = buildAdjustedValueClaims(
      { baseSalary: 100_000, state: "CA" },
      breakdown,
      enrichment
    );
    expect(claims.find((c) => c.id === "breakdown.adjusted")?.source.id).toBe("user-input");
  });
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
npx vitest run tests/unit/reports/build-sourced-claims.test.ts
```

Expected: FAIL — tax claim still `legacy-state-brackets`.

- [ ] **Step 3: Implement**

In `lib/reports/build-sourced-claims.ts`:

1. In `buildAdjustedValueClaims`, replace the final `else` branch for tax (lines 77–93) with:

```typescript
  } else {
    claims.push({
      id: "breakdown.tax",
      label: "Tax drag (unavailable)",
      displayValue: formatCurrency(breakdown.tax),
      numericValue: breakdown.tax,
      section: "tax",
      source: resolveSourceRef("cache-miss"),
      methodologyNote:
        "Tax rate unavailable from enrichment cache; tax drag treated as zero until cache is primed.",
      degraded: true,
    });
  }
```

2. Replace every `resolveSourceRef("derived-wmo")` in this file with the appropriate V1 id:
   - `breakdown.col` / `breakdown.benefits` missing enrichment → `cache-miss`, `degraded: true`
   - `breakdown.adjusted` → `user-input` (formula applied to user + enrichment inputs)
   - `risk.missing-salary`, `risk.incomplete-location` → `user-input`, `degraded: true`
   - `buildEnrichmentAppendixClaims` tax fallback (lines ~397–407): use `taxResult?.provider ?? "cache-miss"`, never CA/NY/IL branch

3. Delete any `["CA", "NY", "IL"].includes(...)` source selection logic.

- [ ] **Step 4: Run test — expect PASS**

```bash
npx vitest run tests/unit/reports/build-sourced-claims.test.ts
```

- [ ] **Step 5: Commit**

```bash
git add lib/reports/build-sourced-claims.ts tests/unit/reports/build-sourced-claims.test.ts
git commit -m "refactor(reports): V1 source citations without legacy tax fallback"
```

**STOP.** Report Task 3 status before Task 4.

---

## Task 4: Update CONVENTIONS.md tax section

**Files:**
- Modify: `docs/implementation/CONVENTIONS.md`

- [ ] **Step 1: Edit**

Replace the bullet under Enrichment (line ~111):

```markdown
- **Tax drag:** `location.totalEffectiveTaxRate` from API Ninjas cache/enrichment is **required** for non-zero tax drag. No legacy state brackets. Workspace rankings read cache via `resolve-offer-math-context.ts`; run `refresh-enrichment-cache` before first use.
```

- [ ] **Step 2: Verify no broken references**

```bash
npx vitest run tests/unit/math/adjusted-value.test.ts tests/unit/reports/build-sourced-claims.test.ts tests/unit/sources/source-catalog.test.ts
```

Expected: all PASS.

- [ ] **Step 3: Commit**

```bash
git add docs/implementation/CONVENTIONS.md
git commit -m "docs: state V1 tax requires enrichment cache, no legacy brackets"
```

### Phase A final verification

```bash
npx vitest run tests/unit/math tests/unit/reports/build-sourced-claims.test.ts tests/unit/sources/source-catalog.test.ts
npm run lint
```

Report summary. **Do not start Phase B until Phase A passes.**

---

# PHASE B — Data model & deprecated API removal

**Prerequisite:** Phase A complete — legacy tax math and citation ids removed.

---

## Task 5: Column-first offer rankings (remove fieldValues shim)

**Files:**
- Modify: `lib/workspace/offer-rankings.ts`
- Modify: `tests/unit/workspace/offer-rankings.test.ts`
- Modify: `components/workspace/WorkspaceDashboard.tsx` (only ranking/map coordinate call sites)

**Context:** `offerColumnsToFieldValues` exists only to feed the old `field_values` shape. V1 reads typed columns directly.

- [ ] **Step 1: Write the failing test**

In `tests/unit/workspace/offer-rankings.test.ts`, replace `fieldValues: { schemaVersion: 1, fields: {} }` with typed fields:

```typescript
    employer401kMatchPct: 6,
    employer401kMaxMatchAnnual: 5000,
    healthPremiumAnnual: 2400,
    ptoDays: 15,
    commuteAnnualCost: 1200,
    commuteAnnualTimeValue: 3000,
    geoLat: 47.6062,
    geoLng: -122.3321,
```

Add test:

```typescript
  it("reads benefit and commute values from typed columns not fieldValues", () => {
    const value = computeOfferWeightedValue({
      id: "o1",
      companyName: "Co",
      title: null,
      city: "Seattle",
      state: "WA",
      baseSalary: 100_000,
      targetBonusPct: null,
      targetBonusValue: null,
      signingBonus: null,
      equityAnnualizedValue: null,
      isCurrentJob: false,
      offerOrder: 1,
      employer401kMatchPct: 6,
      employer401kMaxMatchAnnual: 5000,
      ptoDays: 10,
      commuteAnnualCost: 1000,
      commuteAnnualTimeValue: 500,
      mathContext: { totalEffectiveTaxRate: 0.07, colIndex: 110 },
    });
    expect(value).toBeGreaterThan(0);
  });
```

Update `OfferRankingInput` in the test file to match new interface (remove `fieldValues`).

- [ ] **Step 2: Run test — expect FAIL**

```bash
npx vitest run tests/unit/workspace/offer-rankings.test.ts
```

- [ ] **Step 3: Implement**

In `lib/workspace/offer-rankings.ts`:

1. Extend `OfferRankingInput`:

```typescript
export interface OfferRankingInput {
  id: string;
  companyName: string;
  title: string | null;
  city: string | null;
  state: string | null;
  baseSalary: number | null;
  targetBonusPct: number | null;
  targetBonusValue: number | null;
  signingBonus: number | null;
  equityAnnualizedValue: number | null;
  isCurrentJob: boolean;
  offerOrder: number;
  employer401kMatchPct?: number | null;
  employer401kMaxMatchAnnual?: number | null;
  healthPremiumAnnual?: number | null;
  ptoDays?: number | null;
  commuteAnnualCost?: number | null;
  commuteAnnualTimeValue?: number | null;
  geoLat?: number | null;
  geoLng?: number | null;
  mathContext?: OfferMathContext;
}
```

2. Delete `readFieldNumber` and `fieldValues` usage.

3. Update `getGeocodingStatus` / `getOfferCoordinates` to accept optional `geoLat`/`geoLng` params (or read from a slim `{ geoLat?, geoLng? }` object) instead of `fieldValues`.

4. In `computeOfferWeightedValue`, pass columns directly:

```typescript
    location: {
      city: offer.city,
      state: offer.state,
      colIndex: offer.mathContext?.colIndex,
      totalEffectiveTaxRate: offer.mathContext?.totalEffectiveTaxRate,
    },
    benefits: {
      employer401kMatchPct: offer.employer401kMatchPct,
      employer401kMaxMatchVal: offer.employer401kMaxMatchAnnual,
      healthcarePremiumDeltaAnnual: offer.healthPremiumAnnual,
      ptoDays: offer.ptoDays,
    },
    commute: {
      annualCost: offer.commuteAnnualCost,
      annualTimeValue: offer.commuteAnnualTimeValue,
    },
```

In `WorkspaceDashboard.tsx`:
- Remove `offerColumnsToFieldValues` import.
- Pass typed fields in `rankingInputs` from `o` (client row).
- Pass `row.geoLat`, `row.geoLng` to `getOfferCoordinates`.

- [ ] **Step 4: Run test — expect PASS**

```bash
npx vitest run tests/unit/workspace/offer-rankings.test.ts
```

- [ ] **Step 5: Commit**

```bash
git add lib/workspace/offer-rankings.ts tests/unit/workspace/offer-rankings.test.ts components/workspace/WorkspaceDashboard.tsx
git commit -m "refactor(workspace): column-first offer rankings without fieldValues bridge"
```

**STOP.** Report Task 5 status before Task 6.

---

## Task 6: Drop field_values column and delete bridge module

**Files:**
- Create: `supabase/migrations/20260613140000_drop_field_values.sql`
- Modify: `docs/implementation/schema/supabase-schema-migration.sql`
- Modify: `lib/offers/offer-db-select.ts`
- Modify: `app/(app)/workspace/actions.ts`
- Modify: `tests/integration/workspace/actions.test.ts`
- Delete: `lib/offers/field-schema.ts`
- Delete: `tests/unit/offers/field-schema.test.ts`

- [ ] **Step 1: Write the failing integration assertion**

In `tests/integration/workspace/actions.test.ts`, replace:

```typescript
    expect(offer.field_values).toBeDefined();
```

with:

```typescript
    expect(offer.field_meta).toBeDefined();
    expect(offer.base_salary).toBeDefined();
```

Remove `field_values?` from local test types.

- [ ] **Step 2: Run test — expect FAIL** (if integration env available) or proceed to migration.

- [ ] **Step 3: Implement**

**Migration** `supabase/migrations/20260613140000_drop_field_values.sql`:

```sql
-- V1: column-first storage only; field_meta holds review metadata.
drop index if exists public.offers_field_values_gin_idx;
alter table public.offers drop column if exists field_values;
```

**Blueprint** `docs/implementation/schema/supabase-schema-migration.sql`:
- Remove `field_values` column definition, comment, and GIN index (mirror migration).

**`lib/offers/offer-db-select.ts`**:
- Delete `offerColumnsToFieldValues` function and its comment (lines 115–136).

**`app/(app)/workspace/actions.ts`**:
- Remove all `field_values: { schemaVersion: 1, fields: {} }` from insert/update.
- In `updateOfferAction`, replace `existingOffer.field_values` merge with `existingOffer.field_meta`:

```typescript
    const existingMeta = (existingOffer.field_meta as { fields?: Record<string, OfferField> })?.fields ?? {};
    const mergedFields = { ...existingMeta, ...fields };
```

- Remove any other `field_values` reads/writes in this file (grep the file).

- [ ] **Step 4: Apply migration locally**

```bash
npx supabase db reset
```

Expected: completes without error.

- [ ] **Step 5: Run tests**

```bash
npx vitest run tests/integration/workspace/actions.test.ts tests/unit/workspace/offer-rankings.test.ts
```

- [ ] **Step 6: Commit**

```bash
git add supabase/migrations/20260613140000_drop_field_values.sql docs/implementation/schema/supabase-schema-migration.sql lib/offers/offer-db-select.ts app/(app)/workspace/actions.ts tests/integration/workspace/actions.test.ts
git rm lib/offers/field-schema.ts tests/unit/offers/field-schema.test.ts
git commit -m "refactor(db): drop deprecated offers.field_values column"
```

**STOP.** Report Task 6 status before Task 7.

---

## Task 7: Remove deprecated trigger and apify wrappers

**Files:**
- Modify: `trigger/offer-tasks.ts`
- Modify: `tests/unit/trigger/offer-tasks.test.ts`
- Modify: `lib/enrichment/scrapers/apify.ts`

- [ ] **Step 1: Update test to use runFullEnrichmentForOffers**

In `tests/unit/trigger/offer-tasks.test.ts`:

```typescript
import {
  generateFullReportSnapshot,
  buildNegotiationPrompt,
  runFullEnrichmentForOffers,
  executeFullReportJob,
} from "@/trigger/offer-tasks";
```

Replace `runFullEnrichment({...})` call with:

```typescript
    const result = await runFullEnrichmentForOffers({
      offers: [
        {
          id: "single-offer",
          companyName: "Acme Corp",
          city: "Austin",
          state: "TX",
        },
      ],
      enrichmentProvider: new StubEnrichmentProvider(),
    });
    expect(result.enrichmentByOfferId["single-offer"].length).toBeGreaterThan(0);
    expect(result.degraded).toBe(true);
```

- [ ] **Step 2: Run test — expect FAIL** if wrapper removed before test update.

- [ ] **Step 3: Implement**

Delete from `trigger/offer-tasks.ts` the entire `runFullEnrichment` function (lines 84–111 including `@deprecated` comment).

Delete from `lib/enrichment/scrapers/apify.ts` the entire `scrapeCompanyHealth` export (lines 337–end of function). Grep confirms no callers outside this file.

- [ ] **Step 4: Run test — expect PASS**

```bash
npx vitest run tests/unit/trigger/offer-tasks.test.ts
```

- [ ] **Step 5: Commit**

```bash
git add trigger/offer-tasks.ts tests/unit/trigger/offer-tasks.test.ts lib/enrichment/scrapers/apify.ts
git commit -m "chore: remove deprecated enrichment wrapper functions"
```

**STOP.** Report Task 7 status before Task 8.

---

## Task 8: Rename misleading seed provider ids (optional cleanup)

**Files:**
- Modify: `lib/enrichment/tier1-refresh.ts`
- Modify: `tests/unit/enrichment/state-reference.test.ts` (rename describe only)

- [ ] **Step 1: Implement**

In `tier1-refresh.ts` line 204, change:

```typescript
provider: "commonwealth-fund-seed",
```

to:

```typescript
provider: "commonwealth-fund-reference",
```

Add catalog entry in `lib/sources/source-catalog.ts` if missing:

```typescript
  "commonwealth-fund-reference": {
    id: "commonwealth-fund-reference",
    label: "Commonwealth Fund reference data",
    url: "https://www.commonwealthfund.org/",
    defaultConfidence: "verified",
  },
```

Rename test describe from `"state reference seed data"` to `"state reference bulk data"`.

- [ ] **Step 2: Verify**

```bash
npx vitest run tests/unit/enrichment/state-reference.test.ts
```

- [ ] **Step 3: Commit**

```bash
git add lib/enrichment/tier1-refresh.ts lib/sources/source-catalog.ts tests/unit/enrichment/state-reference.test.ts
git commit -m "chore(enrichment): rename commonwealth-fund-seed provider id"
```

**STOP.** Report Task 8 status before final verification.

---

## Final verification (after Phase B Task 8)

```bash
npx vitest run
npm run lint
npm run build
```

```bash
npx supabase db reset
```

## Definition of done

- [ ] No `legacy-state-brackets`, `derived-wmo`, or CA/NY/IL bracket code in `lib/`
- [ ] No `field_values` column, writes, reads, or `offerColumnsToFieldValues`
- [ ] No `@deprecated` wrappers in `trigger/offer-tasks.ts` or `apify.ts`
- [ ] `docs/implementation/CONVENTIONS.md` documents V1 tax policy
- [ ] All vitest suites pass; `npm run build` succeeds
- [ ] Grep sanity check returns zero hits in `lib/` and `app/`:

```bash
rg -i "legacy-state-brackets|derived-wmo|field_values|offerColumnsToFieldValues|legacy bracket|@deprecated" lib app trigger components --glob "*.{ts,tsx}"
```

Expected: no matches (except comments you intentionally removed).

# END COPY
