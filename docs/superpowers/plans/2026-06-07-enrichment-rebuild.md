# Enrichment Rebuild Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace all hard-coded enrichment seeds with real external data (cron ingest + runtime providers), implement Google Maps commute, and align reports with marketing claims — single release wave.

**Architecture:** Ingest adapters under `lib/enrichment/sources/` write normalized payloads to `enrichment_cache` via Trigger cron; `ProductionEnrichmentProvider` becomes cache-first with live fallback; commute computed in `lib/commute/` using Maps when addresses exist. Teaser reads cache only.

**Spec:** [`docs/superpowers/specs/2026-06-07-enrichment-rebuild-design.md`](../specs/2026-06-07-enrichment-rebuild-design.md)

**Tech stack:** Next.js, Supabase, Trigger.dev, Google Maps (Geocoding + Distance Matrix), API Ninjas, Apify, Finnhub, free gov APIs (BLS, Census, FBI, EPA, CMS, NCES, KFF).

---

## File map (planned)

| Area | Create | Modify | Delete |
|------|--------|--------|--------|
| Source adapters | `lib/enrichment/sources/*.ts` | — | — |
| Cron ingest | `lib/enrichment/ingest/*.ts` | `lib/enrichment/tier1-refresh.ts` → rename/split | `lib/enrichment/seeds/*` |
| Runtime | — | `lib/enrichment/production-provider.ts` | — |
| Commute | `lib/commute/compute-commute.ts`, `lib/maps/google-maps.ts` | `lib/math/adjusted-value.ts`, offer schema, workspace UI | — |
| Env | — | `lib/env.ts`, `.env.example` | Remove unused stubs |
| Trigger | — | `trigger/refresh-enrichment-cache.ts` | — |
| Teaser | — | `lib/enrichment/teaser-enrichment.ts` | Remove seed fallbacks |
| Docs | — | `docs/implementation/ENRICHMENT_DATA.md`, `docs/SETUP_GUIDE.md` | — |
| Tests | `tests/unit/enrichment/sources/*.test.ts`, `tests/unit/commute/*.test.ts` | Existing enrichment tests | Seed tests |

---

### Task 1: Remove dead scaffolding and document cost budget

**Files:**
- Create: `lib/enrichment/cost-budget.ts`
- Modify: `lib/env.ts` (wire `GOOGLE_MAPS_API_KEY` as required when commute addresses used)
- Delete: references to `lib/enrichment/seeds/` from imports (temporary — keep files until Task 4)

- [ ] **Step 1: Write failing test** for `createReportCostBudget()` — tracks spend estimates, returns `canSpend(estimate)`.

```typescript
// tests/unit/enrichment/cost-budget.test.ts
it("blocks optional spend when over cap", () => {
  const budget = createReportCostBudget({ maxCents: 100 });
  budget.record("maps", 60);
  budget.record("apify", 50);
  expect(budget.canSpend("finnhub", 10)).toBe(false);
});
```

- [ ] **Step 2: Run test** — expect FAIL.

```bash
npm test -- tests/unit/enrichment/cost-budget.test.ts
```

- [ ] **Step 3: Implement** `lib/enrichment/cost-budget.ts`.

- [ ] **Step 4: Run test** — expect PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/enrichment/cost-budget.ts tests/unit/enrichment/cost-budget.test.ts
git commit -m "feat: add per-report enrichment API cost budget"
```

---

### Task 2: Google Maps client (Geocoding + Distance Matrix)

**Files:**
- Create: `lib/maps/google-maps.ts`
- Create: `tests/unit/maps/google-maps.test.ts`
- Modify: `lib/env.ts`, `.env.example`, `docs/SETUP_GUIDE.md`

- [ ] **Step 1: Write failing tests** — mock `fetch`; assert geocode + distance matrix URL construction and response parsing.

- [ ] **Step 2: Run test** — FAIL.

- [ ] **Step 3: Implement** `geocodeAddress()`, `getCommuteMatrix(origin, destination, mode)`.

- [ ] **Step 4: Run test** — PASS.

- [ ] **Step 5: Document** `GOOGLE_MAPS_API_KEY` in setup guide §5 (required for commute with addresses).

- [ ] **Step 6: Commit**

```bash
git commit -m "feat: add Google Maps geocoding and distance matrix client"
```

---

### Task 3: Commute computation + offer fields

**Files:**
- Create: `lib/commute/compute-commute.ts`
- Modify: `lib/offers/field-schema.ts`, `lib/offers/field-values.ts`
- Modify: `app/(app)/workspace/actions.ts` (persist new fields)
- Modify: workspace offer form UI (find offer editor component)
- Modify: `lib/reports/build-snapshot.ts` (include commute provenance)
- Test: `tests/unit/commute/compute-commute.test.ts`

**New fields:** `expectedHoursPerWeek`, `officeDaysPerWeek`, `commuteMode`, `roundTripCommuteMinutes`, `plannedHomeCity`, `plannedHomeState`, `homeAddress`, `officeAddress`.

**Commute time value (locked):** total weekly hours = `expectedHoursPerWeek` + (`roundTripHours` × `officeDaysPerWeek`).  
`annualTimeValue = grossAnnual × (annualCommuteHours / annualJobHours)` where hours use `workingWeeksPerYear = 48`.  
Surface `nominalHourlyRate` vs `effectiveHourlyRate` in report snapshot. See spec § Commute.

- [ ] **Step 1: Extend field schema** with Zod types + tests in `tests/unit/offers/field-schema.test.ts`.

- [ ] **Step 2: Implement `computeCommuteAdjustment()`** — branches: remote → 0; resolve round-trip minutes (Maps or estimate); compute `annualTimeValue` via total-work-week formula; compute `annualCost` from distance/mode; return rates for snapshot.

- [ ] **Step 2b: Unit test example** — 35 hr week, 2 hr round-trip × 5 days, $175k gross → `totalWeeklyHours = 45`, `annualTimeValue ≈ gross × 10/35`.

- [ ] **Step 3: Wire into report pipeline** — before `calculateAdjustedValue`, pass `annualCost` + `annualTimeValue` from `computeCommuteAdjustment`.

- [ ] **Step 4: Add workspace UI** — commute section: mode, days/week, estimate minutes, optional address fields with helper text.

- [ ] **Step 5: Run tests** — `npm test -- tests/unit/commute tests/unit/offers`

- [ ] **Step 6: Commit**

```bash
git commit -m "feat: commute fields and Maps-backed commute computation"
```

---

### Task 4: Government / bulk ingest adapters (replace seeds)

**Files:**
- Create:
  - `lib/enrichment/sources/fbi-crime.ts`
  - `lib/enrichment/sources/epa-airnow.ts`
  - `lib/enrichment/sources/bls-laus.ts`
  - `lib/enrichment/sources/census-acs.ts`
  - `lib/enrichment/sources/cms-healthcare.ts`
  - `lib/enrichment/sources/commonwealth-health.ts`
  - `lib/enrichment/sources/nces-schools.ts`
  - `lib/enrichment/sources/kff-benefits.ts`
  - `lib/enrichment/sources/bls-oews.ts`
- Create: `lib/enrichment/ingest/tier1-government.ts` (orchestrates all ingests)
- Modify: `lib/enrichment/tier1-refresh.ts` — call ingest module, **remove** seed imports
- Delete: `lib/enrichment/seeds/state-reference-data.ts`, `lib/enrichment/seeds/benefits-benchmark.ts`

**Each adapter pattern:**

```typescript
export async function fetchFbiCrimeForCounty(input: { state: string; county?: string }): Promise<CrimePayload>
export function normalizeFbiCrimeResponse(raw: unknown): CrimePayload // unit-tested with fixture JSON
```

- [ ] **Step 1: Add fixture JSON** under `tests/fixtures/enrichment/` (recorded API responses, redacted).

- [ ] **Step 2: TDD each adapter** — parser tests first, then live fetch behind `ingest*` functions used only in Trigger.

- [ ] **Step 3: Implement `ingestQualityOfLife(city, state)`** — FBI + AirNow → composite (no Walk Score); write `enrichment_cache` key `quality_of_life:{city}:{state}`.

- [ ] **Step 4: Implement `ingestHealthcareAccess(state)`** — CMS + Commonwealth → cache.

- [ ] **Step 5: Implement `ingestSchoolsFamily(city, state, districtId?)`** — NCES; store district when resolvable from city.

- [ ] **Step 6: Implement `ingestBenefitsBenchmark()`** — national + firm-size buckets from KFF/BLS downloads.

- [ ] **Step 7: Implement `ingestLocalEconomy(city, state)`** — BLS LAUS + ACS median income.

- [ ] **Step 8: Implement `ingestSalaryReference(metro, socCode)`** — BLS OEWS percentiles for fallback when Levels empty.

- [ ] **Step 9: Rewrite `refreshTier1EnrichmentCache`** to call ingest functions for all distinct offer locations.

- [ ] **Step 10: Delete seed files**; fix all imports; run `npm test`.

- [ ] **Step 11: Commit**

```bash
git commit -m "feat: replace enrichment seeds with government API ingest"
```

**API registration checklist (operator — document in SETUP_GUIDE):**

| API | Key required | Notes |
|-----|--------------|-------|
| FBI Crime | Optional API key (higher limits) | data.gov |
| EPA AirNow | Email registration → API key | Free |
| BLS | Registration → API key | Free |
| Census ACS | API key | Free |
| CMS | No key for public datasets | Bulk CSV |
| NCES | ELSI API key | Free |
| KFF / Commonwealth | No key | CSV download |

---

### Task 5: Production provider rewrite

**Files:**
- Modify: `lib/enrichment/production-provider.ts`
- Modify: `lib/enrichment/teaser-enrichment.ts` — **cache only**, no `buildQualityOfLifeComposite` seed fallback

- [ ] **Step 1: Update each `fetch*` method** to read cache; on miss call live adapter (not seed).

- [ ] **Step 2: `fetchQualityOfLife`** — cache from FBI+AirNow ingest; runtime refresh AirNow if TTL expired.

- [ ] **Step 3: `fetchHealthcareAccess` / `fetchSchoolsFamily` / `fetchBenefitsBenchmark` / `fetchLocalEconomy`** — cache-only (hard-fail if cron never ran and no national fallback).

- [ ] **Step 4: `fetchSalaryBenchmark`** — Levels Apify first; fallback to BLS OEWS cache percentiles.

- [ ] **Step 5: Keep API Ninjas** for `tax` and `cost_of_living` on cache miss.

- [ ] **Step 6: Remove all `state-seed` provider strings** — replace with real provider names.

- [ ] **Step 7: Integration test** — `tests/integration/enrichment/production-provider.test.ts` with mocked fetch + seeded cache rows.

- [ ] **Step 8: Commit**

```bash
git commit -m "feat: wire production enrichment provider to real data sources"
```

---

### Task 6: Trigger cron expansion

**Files:**
- Modify: `trigger/refresh-enrichment-cache.ts`
- Modify: `docs/SETUP_GUIDE.md` §7 — new env vars for gov APIs

- [ ] **Step 1: Add env vars** — `BLS_API_KEY`, `CENSUS_API_KEY`, `EPA_AIRNOW_API_KEY`, `FBI_CRIME_API_KEY` (optional), `NCES_API_KEY` to `lib/env.ts` + `.env.example`.

- [ ] **Step 2: Cron task** — call expanded `refreshTier1EnrichmentCache`; log row counts per category.

- [ ] **Step 3: Add manual “Run once” note** — required before first teaser/full report in new env.

- [ ] **Step 4: Commit**

```bash
git commit -m "feat: expand enrichment cache refresh cron for government sources"
```

---

### Task 7: Report + teaser integration

**Files:**
- Modify: `trigger/run-full-enrichment.ts`, `trigger/generate-full-report.ts`
- Modify: `lib/reports/build-snapshot.ts` — surface provider names, commute source (`maps` | `estimate` | `manual`)

- [ ] **Step 1: Pass commute result into snapshot** enrichment metadata.

- [ ] **Step 2: Teaser** — if cache miss, return empty highlights with `status: pending_refresh` (not fake numbers).

- [ ] **Step 3: E2E test** — `tests/integration/reports/report-runs.test.ts` assert snapshot providers ≠ `state-seed`.

- [ ] **Step 4: Commit**

```bash
git commit -m "feat: align report snapshot and teaser with live enrichment providers"
```

---

### Task 8: Docs + marketing truth pass

**Files:**
- Modify: `docs/implementation/ENRICHMENT_DATA.md` — replace §11 with spec registry
- Modify: `docs/SETUP_GUIDE.md` §5 enrichment keys
- Modify: `README.md`, `components/InteractivePersonaMap.tsx` footer if claims are wrong

- [ ] **Step 1: Audit homepage/landing bullets** against implemented providers.

- [ ] **Step 2: Update ENRICHMENT_DATA.md** to match code.

- [ ] **Step 3: Commit**

```bash
git commit -m "docs: align enrichment documentation with implemented data sources"
```

---

### Task 9: Verification gate (required before merge)

- [ ] `npm test`
- [ ] `npx tsc --noEmit`
- [ ] `npm run lint`
- [ ] `npm run build`
- [ ] Manual: run `refresh-enrichment-cache` in Trigger.dev → confirm `enrichment_cache` rows with providers `fbi-crime`, `epa-airnow`, `kff`, etc.
- [ ] Manual: full report with addresses → Maps commute in snapshot
- [ ] Manual: teaser with cold cache → shows pending, not fabricated scores

---

## Operator setup order (for implementing agent to document)

1. Register free API keys (BLS, Census, EPA AirNow, NCES).
2. Enable Google Maps Geocoding + Distance Matrix; set `GOOGLE_MAPS_API_KEY` in `.env.local` + Trigger.dev env.
3. `npm run trigger:deploy` after code merge.
4. Run `refresh-enrichment-cache` once manually.
5. Create test workspace with offers in 2+ cities; generate full report.

---

## Risk notes for implementer

- **NCES district resolution** from city name alone is ambiguous — store `schoolDistrictId` when user provides ZIP or address (geocode → school district lookup).
- **FBI API** is county-based — geocode city → county FIPS via Census geocoder (free) before FBI call.
- **Licensing:** Store normalized scores in cache, not raw CMS/FBI dumps if redistribution is restricted; keep `source` + `source_version` on every row.
- **Do not reintroduce TypeScript seed tables** — if an API fails, degrade with `status: unknown`, not fake numbers.
