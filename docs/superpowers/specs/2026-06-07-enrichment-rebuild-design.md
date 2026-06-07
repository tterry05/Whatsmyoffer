# Enrichment Rebuild — Design Spec

**Status:** Approved for planning (user scoping 2026-06-07)  
**Goal:** Replace hard-coded `lib/enrichment/seeds/*` with real external data ingested via Trigger cron jobs and runtime providers, align product with marketing claims, and wire Google Maps for commute when addresses are available.

---

## Why Google Maps was in the repo but unused

`GOOGLE_MAPS_API_KEY` was added as **scaffolding** from the original architecture (`docs/implementation/ENRICHMENT_DATA.md` §11 lists Geocoding + Distance Matrix for commute). The env getter in `lib/env.ts` was never connected to implementation. Commute today uses **manual** `annualCost` / `annualTimeValue` on offers (`lib/math/adjusted-value.ts`) — no geocoding, no distance matrix.

**Action:** Implement Maps-backed commute; remove “planned” comments; require key for full commute accuracy when addresses are supplied.

---

## User decisions (locked)

| Topic | Decision |
|-------|----------|
| Budget | Aggressive long-term; **v1 only free-tier or usage-based** sources. Per paid report, API spend must stay **far below** the $15 Decision Pass (target **≤ $0.50** enrichment API per full report, hard degrade above **$1.00**). |
| Walk Score | **Excluded permanently** |
| Commute UX | Collect **planned living location** + **estimated commute**; **optional** home + office addresses for Maps-backed calculation when provided |
| API Ninjas | **Keep** for live tax + city COL at report time (cache-first). Do not block v1 on BLS CPI CSV migration for COL. Add **free gov APIs** for categories currently faked by seeds. |
| Phasing | **Single wave** — all categories + Maps commute before release |
| Teaser | **Cache-only** — cron must pre-warm; no live API on teaser path |

---

## Current gap (honest)

| Category | Marketing / ENRICHMENT_DATA intent | Code today |
|----------|-----------------------------------|------------|
| `tax` | Live tax drag | ✅ API Ninjas (good) |
| `cost_of_living` | BLS / metro indices | ✅ API Ninjas (acceptable v1) |
| `salary_benchmark` | BLS OEWS + Levels | ✅ Apify Levels only |
| `benefits_benchmark` | KFF + BLS EBS | ❌ Hard-coded `KFF_2024_BENEFITS_BENCHMARK` |
| `local_economy` | BLS LAUS + Census ACS | ❌ Derived from COL index / static fallback |
| `company_health` | Glassdoor + Blind + Layoffs | ✅ Apify |
| `news_macro` | Finnhub | ✅ Finnhub (optional key) |
| `quality_of_life` | FBI + EPA AirNow | ❌ State-level hard-coded composite |
| `healthcare_access` | CMS + Commonwealth Fund | ❌ Hard-coded state scores |
| `schools_family` | NCES district data | ❌ State-level school index proxy |
| Commute | Google Maps | ❌ Manual dollar fields only |

**Delete** `lib/enrichment/seeds/state-reference-data.ts` and `lib/enrichment/seeds/benefits-benchmark.ts` after replacements land. No new hard-coded “50-state tables” in TypeScript.

---

## Target architecture

```text
External APIs (free / usage-based)
        ↓
Ingest adapters (lib/enrichment/sources/*)
        ↓
enrichment_cache (Postgres, service role only)
        ↓
ProductionEnrichmentProvider (cache-first, runtime fill on miss)
        ↓
run-full-enrichment → report snapshot (immutable)
```

**Two execution paths:**

1. **Cron (`refresh-enrichment-cache`)** — Bulk/free sources: BLS OEWS reference, BLS LAUS, Census ACS, FBI crime, EPA AirNow, CMS/Commonwealth healthcare, NCES schools, KFF/BLS benefits downloads. Scope: all distinct `(city, state)` and `state` from `offers` table + national benchmarks.

2. **Runtime (paid report)** — Cache miss triggers live fetch: API Ninjas tax/COL, Apify company, Finnhub news, Google Maps commute (if addresses), salary BLS percentile lookup from cron cache.

**Teaser path:** `getTeaserEnrichmentHighlights` — **read cache only**; if cache empty, show “data pending refresh” not seed fallbacks.

---

## Per-category v1 providers (revised registry)

| Category | Primary source(s) | Ingest | Runtime on miss | Est. cost |
|----------|-------------------|--------|-----------------|-----------|
| `tax` | API Ninjas Income Tax | Optional state reference rows from IRS SOI bulk (cron) | API Ninjas per `(state, income, filing)` | ~$0 |
| `cost_of_living` | API Ninjas city COL | — | API Ninjas per `(city, state)` | ~$0 |
| `salary_benchmark` | BLS OEWS (bulk) + Apify Levels | Monthly OEWS ingest by metro/SOC | Levels scrape if cache stale | Apify usage |
| `benefits_benchmark` | KFF Employer Survey + BLS National Compensation Survey (public tables) | Annual/quarterly cron | Read cache only | $0 |
| `local_economy` | BLS LAUS (unemployment) + Census ACS (median income) | Monthly cron by county/CBSA | Read cache; optional ACS on miss | $0 |
| `company_health` | Apify Glassdoor/Blind/Layoffs | Weekly `refresh-company-scrapes` | Apify on miss | Apify usage |
| `news_macro` | Finnhub | — | 24h cache; live on miss | Free tier |
| `quality_of_life` | FBI Crime Data API + EPA AirNow API | Monthly cron by city/county | AirNow refresh if >24h stale | $0 |
| `healthcare_access` | CMS Hospital Compare + Commonwealth Fund state scorecard (CSV download) | Quarterly cron | Read cache only | $0 |
| `schools_family` | NCES ELSI / district API (when family priority) | Annual cron by district | Read cache only | $0 |
| **Commute** (not enrichment category) | Google Geocoding + Distance Matrix | — | Per report when addresses present | ~$0.01–0.05/trip |

**Walk Score:** removed from QoL composite. QoL = weighted FBI safety + EPA AQI + healthcare access score from CMS/Commonwealth cache.

---

## Commute / Google Maps

**New offer fields** (workspace UI + `field-schema`):

| Field | Required | Purpose |
|-------|----------|---------|
| `expectedHoursPerWeek` | For office/hybrid | Job time only (e.g. 35) — **not** including commute |
| `officeDaysPerWeek` | For hybrid/office | Days commuting to office |
| `commuteMode` | enum: remote / transit / drive / hybrid | Skip Maps when remote |
| `roundTripCommuteMinutes` | Fallback | User estimate **round-trip** per office day (or one-way × 2) |
| `plannedHomeCity` / `plannedHomeState` | Recommended | Living location intent |
| `homeAddress` | Optional | Full address for geocode |
| `officeAddress` | Optional | Full address for geocode |

**Commute time value model (locked — user 2026-06-07):**

Treat commute as extra unpaid hours added to the work week, then spread salary across **total committed hours** to surface the true hourly rate.

```text
weeklyJobHours        = expectedHoursPerWeek          (e.g. 35)
weeklyCommuteHours    = roundTripHours × officeDaysPerWeek   (e.g. 2 × 5 = 10)
totalWeeklyHours      = weeklyJobHours + weeklyCommuteHours  (e.g. 45)

nominalHourlyRate     = grossAnnual / (weeklyJobHours × workingWeeksPerYear)
effectiveHourlyRate   = grossAnnual / (totalWeeklyHours × workingWeeksPerYear)

annualCommuteHours    = weeklyCommuteHours × workingWeeksPerYear
annualTimeValue       = nominalHourlyRate × annualCommuteHours
                      = grossAnnual × (annualCommuteHours / annualJobHours)
```

Example: $175k salary, 35 hr job week, 2 hr round-trip × 5 days → 45 hr total week → nominal ~$96/hr job time, effective ~$75/hr committed. **Annual commute time cost ≈ $50k** at the job’s nominal rate.

**Direct commute cash cost** (`annualCost`) is separate: IRS mileage, transit fares, parking (from Maps distance or user override).

**Report surfaces:** `nominalHourlyRate`, `effectiveHourlyRate`, `totalWeeklyHours`, `annualCommuteHours`, `annualTimeValue`, `annualCost`.

**Logic (`lib/commute/compute-commute.ts`):**

1. If `remote` → zero commute; effective rate = nominal rate.
2. Resolve `roundTripCommuteMinutes` from Maps (addresses) or user estimate.
3. Compute time value via formula above using offer `expectedHoursPerWeek` + gross package.
4. Compute `annualCost` from distance/mode when available.
5. Pass `annualCost` + `annualTimeValue` into `calculateAdjustedValue` as today’s `flexCommute` inputs.
6. If commute fields missing → degraded; narrative prompts user to complete.

Default `workingWeeksPerYear`: **48** (align with existing guide copy) unless user overrides later.

Cache key: `commute:{hash(home)}:{hash(office)}:{mode}` TTL 30 days.

---

## Cost guardrails

- `lib/enrichment/cost-budget.ts` — per-report counter; log `enrichment_api_spend_estimate`; degrade (not hard-fail) optional categories if budget exceeded.
- Maps: batch Distance Matrix; never geocode same address twice in one report (in-memory dedupe).
- Apify: reuse `refresh-company-scrapes` cache; runtime only on cache miss >7d.

---

## Marketing alignment

After implementation, update only if needed:

- `components/InteractivePersonaMap.tsx` footer claims
- `docs/landing.md` / homepage enrichment bullets
- `docs/implementation/ENRICHMENT_DATA.md` §11 — replace with this spec as source of truth

Do **not** claim data sources we do not call. Each report snapshot stores `provider` per category for auditability.

---

## Testing

- Unit: each ingest adapter with fixture JSON (no network in CI).
- Integration: mock fetch for FBI/AirNow/NCES/CMS parsers.
- Smoke: one full report E2E with mocked Maps + API Ninjas.
- Delete tests that assert seed composite values.

---

## Out of scope (v1)

- Walk Score
- GreatSchools paid API
- Numbeo commercial COL
- Crunchbase / funding APIs
- Real-time BLS API for COL (use API Ninjas + ACS/LAUS for local economy)
