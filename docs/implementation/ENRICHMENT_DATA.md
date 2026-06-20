# Enrichment Data — Sources, Storage, and Runtime Behavior

**Status:** **v1 provider registry locked** (§11). Architecture and access model locked: `enrichment_cache` is **backend-only** — users never read it; Trigger.dev and privileged server paths use the service role.

**Runtime reality (2026-06-14):** `lib/enrichment/production-provider.ts` + tier-1 cron. Registry: `lib/enrichment/source-registry.ts` (**29 sources**). API Ninjas: `lib/enrichment/sources/api-ninjas/` with **cache-first** reads (`fetchApiNinjasWithCache`).

| Category | Live provider(s) | Env var | Notes |
|----------|------------------|---------|-------|
| `tax` | API Ninjas income tax calculator (+ sales tax in housing bundle) | `API_NINJAS_KEY` | Per-offer `base_salary`; TTL 90d; includes FICA on premium |
| `cost_of_living` | API Ninjas property tax + sales tax + mortgage rate | `API_NINJAS_KEY` | `colIndex` from property-tax proxy; TTL 30d composite |
| `salary_benchmark` | Apify Levels.fyi → BLS OEWS → Census ACS proxy | `APIFY_TOKEN`, `BLS_API_KEY` | Levels preferred; honest fallback labels |
| `company_health` | Apify + SEC EDGAR + API Ninjas earnings & insider | `APIFY_TOKEN`, `API_NINJAS_KEY` | Public tickers get financials |
| `news_macro` | Finnhub + API Ninjas inflation & interest rates | `FINNHUB_API_KEY`, `API_NINJAS_KEY` | Macro bundle cached 7d |
| `benefits_benchmark` | BLS EBS + KFF (tier-1 ingest) | `BLS_API_KEY` | Hard-fail if BLS + cache miss |
| `local_economy` | API Ninjas housing + BLS LAUS + Census ACS | `API_NINJAS_KEY`, `BLS_API_KEY` | Census/CMS: no key |
| `quality_of_life` | FBI Crime + EPA AirNow + API Ninjas air fallback | `FBI_CRIME_API_KEY`, `EPA_AIRNOW_API_KEY`, `API_NINJAS_KEY` | Walk Score excluded |
| `healthcare_access` | CMS state count + API Ninjas hospitals (city) | `API_NINJAS_KEY` | Tier-1 state proxy + live city |
| `schools_family` | NCES state proxy (tier-1 ingest) | — | Not live per-district API |
| `commute` (offer fields) | Google Distance Matrix | `GOOGLE_MAPS_API_KEY` | When home + office addresses set |
| `geocoding` | Nominatim + API Ninjas zip/geocode | `API_NINJAS_KEY` | Zip lookup cached 365d |

### Deferred sources (not separate modules in v1)

| Source | Why deferred | Cost factor? |
|--------|--------------|--------------|
| **Zillow ZORI** / **Redfin** | Bulk CSV ingest pipeline not built; API Ninjas housing bundle covers property tax + mortgage pressure | **No** — data is free; engineering time |
| **BEA RPP** | Stronger metro `colIndex` than property-tax proxy; bulk ingest not built yet | **No** — free government data |
| **CareerOneStop** | Separate DOL credentials; BLS OEWS + Census used as salary fallback | **No** — free API |
| **WARN filings** | Layoffs.fyi via Apify already in `company_health` | **No** — duplicate signal |
| **Walk Score** | Permanently excluded per vision | N/A |
| **NCES/Commonwealth live** | Tier-1 writes state-level reference proxies | **No** — bulk ingest vs live API |

**Pay-per-use costs at launch:** API Ninjas premium (~100k req/mo), Apify (~$15–40/mo), Google Maps ($0–25/mo after free credit). Government keys (BLS, FBI, EPA) are free.

**API Ninjas budget policy:** Tier-1 cron does **not** bulk-call API Ninjas. Paid reports call live APIs on cache miss; `enrichment_cache` TTLs prevent repeat spend (tax 90d, housing 30d, insider 3d, mortgage 7d national).

**Related docs:**

| Doc | Role |
|-----|------|
| [`PRD.md`](PRD.md) §6 | Product scope for enrichment categories |
| [`TECHNICAL_DESIGN.md`](TECHNICAL_DESIGN.md) §9 | Provider categories and metadata rules |
| [`schema/supabase-schema-migration.sql`](schema/supabase-schema-migration.sql) | `enrichment_cache` table + seed rows |
| [`TRIGGER_TASKS.ts`](TRIGGER_TASKS.ts) | `fetch-enrichment-category`, `run-full-enrichment`, `refresh-enrichment-cache` |
| [`../data_sources_and_stack_brainstorm.md`](../data_sources_and_stack_brainstorm.md) | Research catalog of 69 external sources (pre-Supabase; still useful for vendor research) |
| [`../tech_stack_recommendation.md`](../tech_stack_recommendation.md) | Tier 1/2/3 data strategy (Firebase-era; tier logic still applies) |

---

## 1. What enrichment is (the product “magic”)

What's My Offer does not stop at comparing headline salaries. **Enrichment** is the layer that turns a user’s offer inputs into **location-, company-, and market-aware context** that feeds:

1. **Deterministic Adjusted Value math** — tax drag, COL delta, benefits value, commute/flex adjustments (see [`CONVENTIONS.md`](CONVENTIONS.md)).
2. **Benchmarking and risk signals** — “your offer vs market,” company health, layoff/news risk, QoL, schools, healthcare access.
3. **AI narrative synthesis** — paid report copy and negotiation drafts use enrichment as structured inputs (not invented facts).

```text
User offer fields (manual + parsed)
        +
Enrichment payloads (tax, COL, benchmarks, company, local, QoL, …)
        ↓
Deterministic math service (adjusted value per offer)
        ↓
Stack rank + risk flags + negotiation targets
        ↓
AI narrative (paid reports only; must not invent missing fields)
```

**Two consumption modes** (cost policy is locked):

| Mode | When | Enrichment depth | Quota |
|------|------|------------------|-------|
| **Teaser** | Before Decision Pass; free stack-rank preview | **Cheap cached / basic** — Server Action reads cache via **service role**, returns derived metrics only; no Tier 3 live APIs | Does not consume paid report quota |
| **Full report** | After payment + user clicks generate | **Full live enrichment** — all 10 categories fetched at report time (with cache as accelerator where allowed) | Consumes quota only on successful snapshot |

Failed full enrichment **does not** consume quota. **Hard-fail** categories abort the run; **degraded** categories continue with `unknown` fields in the snapshot (see §11).

---

## 2. The ten enrichment categories

These are fixed in schema, Trigger tasks, and product spec:

| Category | `enrichment_cache.category` | Primary user-facing value |
|----------|----------------------------|---------------------------|
| `tax` | Tax | Modeled take-home / tax drag vs current location and filing assumptions |
| `cost_of_living` | COL | Housing and basket indices; relocation purchasing-power delta |
| `salary_benchmark` | Salary | Role/level/market percentiles (BLS + verified comp where licensed) |
| `benefits_benchmark` | Benefits | Health premium, 401k match, PTO norms vs firm size / market |
| `company_health` | Company | Funding, public financials, headcount trends, stability proxies |
| `news_macro` | News/macro | Recent news sentiment, macro/industry headwinds |
| `local_economy` | Local economy | Unemployment, job market concentration, median income |
| `quality_of_life` | QoL | Crime, air quality, walk/transit, composite QoL indices |
| `healthcare_access` | Healthcare | Hospital quality, plan availability, state access scores |
| `schools_family` | Schools | District ratings / signals when user priorities include family |

Each provider result must record: **provider name**, **source_version**, **fetched_at**, **confidence**, and **payload** (only if licensed/safe to store).

---

## 3. Three data acquisition tiers

Enrichment uses a **hybrid strategy**: bulk seed + scheduled refresh for cheap/public data, plus **on-demand live calls** for user-specific or paid-report-only depth.

```mermaid
flowchart TB
    subgraph Tier1["Tier 1 — Seed + scheduled refresh"]
        GOV["Government / open data\n(BLS, Census, IRS, FBI, EPA, CMS, WARN)"]
        BULK["Bulk downloads\n(Zillow ZORI, Redfin, KFF, MEPS, NCES)"]
    end

    subgraph Tier2["Tier 2 — Apify scrapers (weekly + on cache miss)"]
        APIFY["Glassdoor + Blind + Levels.fyi + Layoffs.fyi"]
    end

    subgraph Tier3["Tier 3 — On-demand at report time"]
        GEO["Google Geocoding\n(address → lat/lng)"]
        MAPS["Google Distance Matrix\n(home ↔ office)"]
        WALK["Walk Score"]
        TAXAPI["Tax calculator API\n(per salary + filing status)"]
        LIVE["Live news / company lookup"]
    end

    subgraph Storage["Postgres: enrichment_cache"]
        CACHE[("cache_key + category + provider\n+ source_version + payload")]
    end

    subgraph Runtime["Trigger.dev"]
        CRON1["refresh-enrichment-cache\n(monthly — Tier 1)"]
        CRON2["refresh-company-scrapes\n(weekly — Tier 2)"]
        FANOUT["run-full-enrichment\n(per paid report)"]
    end

    Tier1 --> CRON1
    CRON1 --> CACHE
    Tier2 --> CRON2
    CRON2 --> CACHE

    CACHE --> FANOUT
    Tier3 --> FANOUT
    Tier1 --> FANOUT
    Tier2 --> FANOUT

    FANOUT --> SNAP["report_runs.enrichment_snapshot\n(immutable per report)"]
```

### Tier 1 — Free / open data (seed into DB, refresh on schedule)

**How:** Trigger.dev `refresh-enrichment-cache` downloads or calls free APIs, normalizes JSON, upserts into `enrichment_cache`. No per-user API cost.

**Blueprint schedule:** `0 8 1 * *` — 08:00 UTC on the 1st of each month ([`TRIGGER_TASKS.ts`](TRIGGER_TASKS.ts)). Individual datasets can refresh more often inside that job (e.g. daily WARN pull) or via additional cron tasks later.

| Data need | Recommended source | Access | Suggested refresh | Cache key pattern (example) |
|-----------|-------------------|--------|-------------------|----------------------------|
| Federal tax brackets, FICA | IRS published tables | Static file → JSON | Annual | `tax:US:federal:2026` |
| State income tax rates | Tax Foundation dataset | CSV → JSON | Annual | `tax:{state}:2026` |
| Metro wages by occupation | BLS OEWS API | REST (free key) | Annual | `salary:{soc}:{cbsa}:2025` |
| Occupation salary ranges | CareerOneStop (DOL) | REST (free key) | Annual | `salary:{onet}:{state}:2025` |
| Regional CPI / COL proxy | BLS CPI API | REST | Monthly | `col:{cbsa}:cpi:{YYYY-MM}` |
| Metro unemployment | BLS LAUS | REST | Monthly | `local_economy:{cbsa}:laus:{YYYY-MM}` |
| County wages / industry mix | BLS QCEW | REST / bulk | Quarterly | `local_economy:{county}:qcew:{YYYY-Q}` |
| Median income, demographics | US Census API | REST | Annual | `local_economy:{cbsa}:acs:2024` |
| Rent / housing index | Zillow ZORI CSV | Bulk download | Monthly | `col:{city}:{state}:zori:{YYYY-MM}` |
| Median rent / inventory | Redfin Data Center CSV | Bulk download | Monthly | `col:{metro}:redfin:{YYYY-MM}` |
| Crime rates | FBI Crime Data API | REST | Monthly cache | `quality_of_life:{agency}:crime:{YYYY-MM}` |
| Air quality | EPA AirNow / OpenAQ | REST | 24h TTL in cache | `quality_of_life:{lat},{lng}:aqi` |
| Hospital quality | CMS Provider Data | Bulk / API | Quarterly | `healthcare_access:{state}:cms:{YYYY-Q}` |
| State healthcare scores | Commonwealth Fund | Report → JSON | Annual | `healthcare_access:{state}:cmf:2025` |
| Employer health premiums | KFF Survey | Download | Annual | `benefits_benchmark:health:{firm_size}:kff:2025` |
| Insurance cost detail | MEPS-IC (AHRQ) | Bulk | Annual | `benefits_benchmark:health:{geo}:meps:2025` |
| Benefit incidence | BLS Employee Benefits Survey | API / download | Annual | `benefits_benchmark:incidence:{industry}:bls:2025` |
| WARN layoff filings | WARNTracker | Bulk / scrape | Daily | `company_health:{company}:warn:{event_date}` |
| School district stats | NCES | Bulk | Annual | `schools_family:{district}:nces:2025` |
| Disaster risk | FEMA National Risk Index | Bulk | Annual | `quality_of_life:{county}:fema:2025` |
| Public company financials | SEC EDGAR | REST | On cache miss + 24h TTL | `company_health:{ticker}:edgar:{filing_date}` |

**Cache population:** `enrichment_cache` starts empty. The `refresh-enrichment-cache` Trigger.dev job and on-demand live providers (API Ninjas, Apify) write real rows with provider names like `api-ninjas`, `apify-glassdoor`, `kff-2024`.

### Tier 2 — Apify scraping (locked v1 — cheapest path)

**How:** Pay-per-event Apify actors (no monthly actor subscription). Two triggers:

1. **Weekly cron** (`refresh-company-scrapes`) — companies seen in workspaces in the last 90 days.
2. **On cache miss at paid report** — enqueue scrape for that company only (deduped; async if stale &lt;7d acceptable).

Store **normalized summaries** in `enrichment_cache` via service role. Do not store full review text if not needed — keep rating, recommend %, review count, pros/cons bullets, comp percentiles.

| Data | Apify actor | Price (2026) | Cache key | Refresh |
|------|-------------|--------------|-----------|---------|
| Levels.fyi comp | [`consummate_mandala/levels-fyi-salary-scraper`](https://apify.com/consummate_mandala/levels-fyi-salary-scraper) | **$1.50 / 1,000 results** | `salary:{slug}:{role}:{level}:{location}:levels` | 7d |
| Glassdoor sentiment | [`silentflow/glassdoor-scraper-ppe`](https://apify.com/silentflow/glassdoor-scraper-ppe) | **$4.00 / 1,000 results** | `company_health:{slug}:glassdoor:summary` | 7d |
| Team Blind sentiment | [`maximedupre/teamblind-reviews-scraper`](https://apify.com/maximedupre/teamblind-reviews-scraper) | **$2.50 / 1,000 reviews** | `company_health:{slug}:blind:summary` | 7d |
| Layoffs.fyi events | [`apify/layoffs-fyi-scraper`](https://apify.com/apify/layoffs-fyi-scraper) (or equivalent Store actor) | ~**$3.00 / 1,000** | `company_health:{slug}:layoffs:events` | 7d |

**Per-company scrape budget (typical):** ~50 Blind reviews + 1 Glassdoor company profile + 1 Levels company×role ≈ **$0.02–0.08** per company.

**Monthly platform:** Apify Free tier includes **$5/mo** platform credit — enough for dev smoke. Production: pay-per-event only; expect **~$15–40/mo** at &lt;500 users if scraping only companies on active offers + weekly refresh.

**Not v1:** Crunchbase ($49+/mo), Bright Data datasets, Numbeo commercial license.

### Why not Gemini for Glassdoor / Blind / Levels?

| Approach | Verdict |
|----------|---------|
| Gemini + Google Search grounding | **No** — returns snippets and citations, not reliable structured ratings, percentiles, or review counts. Unsuitable for “3.2 Glassdoor, 45% recommend, Staff L5 TC $350k” product copy. |
| Gemini + URL context on review sites | **No** — login walls, anti-bot, ToS risk; inconsistent extraction; higher token cost than Apify per company. |
| Gemini role in WMO | **Yes** — offer parsing, report narrative, negotiation drafts only (`.agents/skills/gemini-api-dev/SKILL.md`). |

Company sentiment is **scrape-first** via Apify; Gemini consumes the **normalized cache payload** when writing narratives.

### Tier 3 — On-demand (runtime API at paid report generation)

**How:** During `run-full-enrichment`, `fetch-enrichment-category` calls live APIs when inputs are **user-specific** or cache is missing/expired. Results are written to the **report snapshot**; optionally upserted to `enrichment_cache` if reuse is licensed.

| Data need | When called | Source | Cost model |
|-----------|-------------|--------|------------|
| Commute time / distance | User provided home + office addresses | Google Distance Matrix | `GOOGLE_MAPS_API_KEY`; ~$5/1k after free credit |
| Geocoding (city) | City + state on offer | Nominatim | Free; rate-limited |
| Per-user take-home tax estimate | All states | API Ninjas Income Tax | `API_NINJAS_KEY` |
| Offer letter parsing | Upload / paste (ephemeral) | Gemini | Per-token |
| Live company news | Paid report | Finnhub | `FINNHUB_API_KEY`; free tier |

**Teaser path intentionally avoids Tier 3** except what is already in cache from Tier 1/2 for the offer’s metro/company keys.

---

## 4. Storage model (`enrichment_cache`)

Postgres table (not per-user):

```sql
-- See schema/supabase-schema-migration.sql
enrichment_cache (
  cache_key text,          -- canonical lookup, e.g. col:Seattle:WA:2026
  provider text,           -- e.g. bls, zillow, seed, apify-glassdoor
  category text,           -- one of 10 categories
  source_version text,     -- dataset vintage, e.g. 2025-annual, 2026-03-zori
  fetched_at timestamptz,
  expires_at timestamptz,  -- optional TTL for live/API rows
  confidence numeric,      -- 0–1
  payload jsonb            -- normalized provider output
)
```

**Access (locked):**

- **Users never query `enrichment_cache`.** No `authenticated` or `anon` grants or RLS policies. RLS stays enabled with zero user policies → deny all for user JWTs.
- **Service role only:** Trigger.dev tasks (`refresh-enrichment-cache`, `refresh-company-scrapes`, `run-full-enrichment`) and privileged server helpers (`lib/enrichment/read-cache.ts` using `lib/supabase/admin.ts`).
- **Teaser:** Server Action loads cache with service role, runs deterministic math, returns **derived** stack-rank fields to the client — not raw provider JSON.
- **Paid reports:** User reads `report_runs.enrichment_snapshot` (their own row via RLS) after generation completes.

**Cache key conventions** (implement in `lib/enrichment/cache-keys.ts`):

```text
{category}:{primary_geo_or_entity}:{qualifiers}:{vintage}

Examples:
  tax:CA:2026
  col:San Francisco:CA:zori:2026-03
  salary:stripe:software-engineer:L5:SF:levels:2026-W10
  company_health:acme-corp:glassdoor:summary
  quality_of_life:98101:walkscore
```

**Report immutability:** On successful paid generation, aggregated enrichment is copied into `report_runs.enrichment_snapshot` (JSONB) so later cache refreshes do not change historical reports. `workspaces.enrichment_summary` may hold a **latest** denormalized view for UI; reports stay versioned.

---

## 5. Runtime flows

### 5.1 Scheduled cache refresh

**Monthly — government/bulk (Tier 1):** `refresh-enrichment-cache` (`0 8 1 * *`)

```
  1. BLS, Census, IRS/Tax Foundation, Zillow ZORI, KFF, NCES, CMS, FBI, FEMA, WARNTracker
  2. Normalize → upsert enrichment_cache (service role)
  3. Set expires_at per TTL table (§11)
```

**Weekly — company sentiment (Tier 2):** `refresh-company-scrapes` (`0 6 * * 1` Mondays 06:00 UTC)

```
  1. DISTINCT company slugs from offers updated in last 90 days
  2. For each slug: Apify Glassdoor + Blind + Levels (role from offer if present) + Layoffs.fyi
  3. Upsert summary payloads; expires_at = now() + 7 days
  4. Cap: max 200 companies per run (trigger-cost-savings); queue overflow to next week
```

### 5.2 Teaser report

```
User requests teaser (free) via Server Action
  1. Auth: user-scoped client validates workspace ownership
  2. Service role: read enrichment_cache for resolved keys (tax, COL, basic benchmarks)
  3. Server: deterministic adjusted value math
  4. Response: derived rankings + adjustment rows only — no enrichment_cache leakage
  5. Missing cache → category omitted or unknown; no Tier 3 APIs
  6. INSERT report_runs (run_kind='teaser', status='completed', decision_pass_id=NULL, consumed_quota=false)
     via user-scoped client + RLS — **no Trigger.dev**, no live enrichment fan-out
```

### 5.3 Paid full report

```
User confirms paid generation
  1. Create report_run (queued); verify Decision Pass + quota
  2. generate-full-report → run-full-enrichment
  3. batch.triggerByTaskAndWait fetch-enrichment-category × 10 categories in parallel
       Each category:
         a. Build inputs from workspace offers (locations, companies, role, addresses)
         b. Read enrichment_cache if fresh enough
         c. Else call Tier 3 live provider(s) for that category
         d. Return normalized payload + metadata
  4. Hard-fail categories (§11) abort run; degraded categories continue with unknown payloads
  5. Deterministic math service consumes enrichment outputs
  6. Gemini narrative generation uses structured enrichment + math (no hallucinated fields)
  7. Persist enrichment_snapshot + report snapshot; then increment quota
```

**Category tiers:** Encode hard-fail, degraded, and conditional-skip sets in `lib/enrichment/providers.ts` (mirrors `TRIGGER_TASKS.ts` exports). Paid reports always attempt all ten; failures are handled per tier, not all-or-nothing.

---

## 6. How enrichment feeds Adjusted Value

Deterministic formula ([`CONVENTIONS.md`](CONVENTIONS.md)):

```text
adjusted = grossPackage + tax + COL + benefits + flexCommute
```

| Adjustment row | Enrichment inputs (typical) |
|----------------|----------------------------|
| **Tax drag (modeled)** | Tier 1 state rates + Tier 3 take-home API or modeled engine; filing status from user profile |
| **COL delta** | Tier 1 CPI/ZORI/Redfin indices vs user’s current metro baseline |
| **Benefits value** | Tier 1 KFF/MEPS/BLS benchmarks vs user-entered premiums, match, PTO |
| **Flex / commute** | Google Distance Matrix (when addresses provided); user-entered annual cost otherwise |

Enrichment **does not replace** user-entered compensation numbers — it contextualizes and adjusts them. Unknown enrichment → field state `unknown` or `needs_review`, not silent zeros (except explicit `0` values).

---

## 7. Provider interface (code shape)

Production code centers on `lib/enrichment/providers.ts`:

```typescript
// Conceptual — see Task 10 in implementation plan
type EnrichmentCategory = /* 10 literals matching DB check constraint */;

interface EnrichmentResult {
  category: EnrichmentCategory;
  provider: string;
  sourceVersion: string;
  fetchedAt: string;
  confidence: number;
  payload: Record<string, unknown>;
}

interface EnrichmentProvider {
  category: EnrichmentCategory;
  fetch(inputs: EnrichmentInputs): Promise<EnrichmentResult>;
}
```

Trigger task `fetch-enrichment-category` delegates to `enrichmentProviders[category].fetch()`. **Tests mock providers** — no live API calls in CI.

---

## 8. Category-by-category detail (locked — mirrors §11)

### `tax`

| Source | Tier | Refresh | Used for |
|--------|------|---------|----------|
| IRS + Tax Foundation | 1 | Annual seed | Brackets, state rates |
| API Ninjas | 3 | On-demand | Take-home given salary + filing status |

Teaser: state rate from cache only. Paid: full take-home estimate.

### `cost_of_living`

| Source | Tier | Refresh | Used for |
|--------|------|---------|----------|
| BLS CPI | 1 | Monthly | Regional index |
| Zillow ZORI | 1 | Monthly bulk | Rent/housing pressure |

### `salary_benchmark`

| Source | Tier | Refresh | Used for |
|--------|------|---------|----------|
| BLS OEWS + CareerOneStop | 1 | Annual | Baseline percentiles by metro + SOC |
| Apify → Levels.fyi | 2 | Weekly | Verified tech TC by company/level/location |

### `benefits_benchmark`

| Source | Tier | Refresh | Used for |
|--------|------|---------|----------|
| KFF + BLS Benefits Survey | 1 | Annual | Premium and match norms |

### `company_health`

| Source | Tier | Refresh | Used for |
|--------|------|---------|----------|
| Apify Glassdoor + Blind | 2 | Weekly | Employee sentiment (required) |
| Apify Layoffs.fyi + WARNTracker | 2 + 1 | Weekly / daily | Layoff risk |
| SEC EDGAR | 1/3 | 24h cache | Public company financials |

### `news_macro`

| Source | Tier | Refresh | Used for |
|--------|------|---------|----------|
| Finnhub company news + sentiment | 3 | Live at report time | Headline risk flags |
| BLS / Census macro series | 1 | Monthly | Optional macro context |

### `local_economy`

| Source | Tier | Refresh | Used for |
|--------|------|---------|----------|
| BLS LAUS + QCEW | 1 | Monthly / quarterly | Unemployment, industry mix |
| Census ACS | 1 | Annual | Median income, demographics |

### `quality_of_life`

| Source | Tier | Refresh | Used for |
|--------|------|---------|----------|
| FBI crime API | 1 | Monthly cache | Safety signal |
| EPA AirNow | 1/3 | 24h | Air quality |
| FEMA NRI | 1 | Annual | Disaster risk (tier-1 reference) |

### `healthcare_access`

| Source | Tier | Refresh | Used for |
|--------|------|---------|----------|
| CMS Provider Data + Marketplace | 1 | Quarterly / annual | Hospital quality, plan landscape |
| Commonwealth Fund state scorecard | 1 | Annual | State access ranking |

### `schools_family`

| Source | Tier | Refresh | Used for |
|--------|------|---------|----------|
| NCES | 1 | Annual | District demographics |
| NCES only | 1 | Annual | District demographics when family priority active |

---

## 9. Cost and scaling (order of magnitude)

At low volume (&lt;500 users/mo), with locked providers:

| Bucket | Monthly est. |
|--------|----------------|
| Tier 1 government/bulk | $0 |
| Apify (pay-per-event, company-scoped) | **$15–40** |
| Google Maps commute | $0–25 |
| Gemini (parse + narrative only) | $5–50 |
| API Ninjas / Finnhub / BLS / FBI / EPA | $0 (usage limits apply) |
| **Total enrichment-adjacent** | **~$25–115/mo** |

Primary scaling drivers: distinct companies per month (Apify), paid report Tier 3 calls, Gemini token volume.

---

## 10. Licensing, privacy, and storage rules

- Store only **normalized payloads** we are licensed to retain. Some APIs forbid redistribution — those may be **compute-only** (use at report time, store derived scores not raw API JSON).
- Do not put offer letter text or raw provider dumps in `audit_events`.
- Disclose provider processing in privacy copy ([`PRD.md`](PRD.md) §8).
- `confidence` must flow into offer field metadata when enrichment fills a field.

---

## 11. Locked v1 provider registry

Decisions finalized 2026-06-06. Implement exactly this unless the user reopens architecture.

### Per-category providers

| Category | v1 provider(s) | Tier | Notes |
|----------|----------------|------|-------|
| `tax` | Tax Foundation (seed) + **API Ninjas** Income Tax Calculator | 1 + 3 | Teaser: state rates from cache. Paid: live take-home per salary/filing status. |
| `cost_of_living` | **BLS CPI** + **Zillow ZORI** CSV | 1 | No Numbeo at launch. Redfin optional later. |
| `salary_benchmark` | **BLS OEWS** + **CareerOneStop** + Apify **Levels.fyi** | 1 + 2 | Levels for verified tech TC; BLS for baseline percentiles. |
| `benefits_benchmark` | **KFF** + **BLS Employee Benefits Survey** | 1 | MEPS-IC phase 2 if needed. |
| `company_health` | Apify **Glassdoor** + **Blind** + **Layoffs.fyi** + **WARNTracker** + **SEC EDGAR** (public cos) | 2 + 1 | **Degraded** when Glassdoor/Blind empty (startups/small firms → `sentiment: unknown`). Hard-fail only on scrape/API outage with no WARN/EDGAR fallback. |
| `commute` (inputs) | **Google Geocoding** + **Distance Matrix** | 3 | Geocode home/office when addresses provided; matrix for commute minutes. |
| `news_macro` | **Finnhub** company news (free tier) | 3 | 24h cache; not Gemini search. |
| `local_economy` | **BLS LAUS** + **Census ACS** | 1 | |
| `quality_of_life` | **FBI crime** + **EPA AirNow** + tier-1 composite | 1 + 3 | Walk Score permanently excluded |
| `healthcare_access` | **CMS Provider Data** + **Commonwealth Fund** state scorecard | 1 | |
| `schools_family` | **NCES** only | 1 | **Conditional:** required only when workspace priorities include family/schools; otherwise skip category (not a failure). No GreatSchools API at launch. |

### Explicitly deferred (not v1)

- Numbeo commercial COL license
- Crunchbase / Coresignal funding APIs
- GreatSchools / SchoolDigger paid APIs
- RentCast granular rent (use ZORI + Redfin bulk)
- APIVerve (consolidate on API Ninjas for tax)

### Hard-fail vs degraded (paid full report)

| Category | On provider failure |
|----------|---------------------|
| `tax`, `cost_of_living`, `salary_benchmark`, `benefits_benchmark`, `local_economy` | **Hard-fail** — `AbortTaskRunError`, quota unchanged |
| `company_health` | **Degraded** when Glassdoor/Blind return zero results (unknown employer sentiment). **Hard-fail** only when Apify/WARN/EDGAR infrastructure errors and no fallback data exists |
| `news_macro`, `quality_of_life`, `healthcare_access` | **Degraded** — continue; mark fields `unknown` in snapshot |
| `schools_family` | **Skip** unless family priority set; if set and NCES miss → degraded |

### Cache TTL defaults

| Data class | `expires_at` |
|------------|--------------|
| Annual government seeds | 365 days |
| Monthly (CPI, ZORI, FBI) | 30 days |
| Apify company scrapes | 7 days |
| API Ninjas tax (per salary/state/filing key) | 365 days |
| Finnhub news | 24 hours |
| Google Distance Matrix | 30 days (offer field cache) |
| SEC EDGAR filing | 24 hours |

### Company name resolution

Implement `lib/enrichment/company-slug.ts` + `company_entities` table (schema migration):

1. Normalize employer string → lowercase slug (`Stripe, Inc.` → `stripe`).
2. Lookup `company_entities` for `glassdoor_employer_id`, `blind_company_id`, `levels_company_slug`.
3. Fallback: `company_aliases.json` for common variants (`Meta` → `meta`, `Facebook` → `meta`).
4. On unknown slug: Apify search actors resolve IDs; upsert `company_entities` on success.
5. Cache keys always use `{slug}`: `company_health:stripe:glassdoor:summary`.

### Scraping credentials

- `APIFY_TOKEN` — server/Trigger.dev only.
- Apify actors invoked from `lib/enrichment/scrapers/apify.ts`; mock in tests.

### Remaining non-enrichment open items

See [`PRD.md`](PRD.md) §10 for Gemini model routing, quota UX copy, and privacy wording.

---

## 12. Implementation checklist (for the build agent)

- [ ] `lib/enrichment/cache-keys.ts` — canonical key builder from offer/workspace inputs
- [ ] `lib/enrichment/providers.ts` — one module per category implementing `EnrichmentProvider`
- [ ] `lib/enrichment/scrapers/apify.ts` — Glassdoor, Blind, Levels, Layoffs actors
- [ ] `lib/enrichment/company-slug.ts` + `company-aliases.json` + `company_entities` upserts
- [ ] `lib/enrichment/providers.ts` — hard-fail / degraded / skip tier constants
- [ ] `lib/enrichment/read-cache.ts` — service-role read-through with `expires_at` handling
- [ ] `lib/supabase/admin.ts` — service role client (only path to `enrichment_cache`)
- [ ] `trigger/refresh-enrichment-cache` — Tier 1 monthly
- [ ] `trigger/refresh-company-scrapes` — Tier 2 weekly
- [ ] `run-full-enrichment` — fan-out with cache-first, then live
- [ ] Unit tests with mocked providers per [`TESTING_FRAMEWORK.md`](TESTING_FRAMEWORK.md)
- [x] Remove migration `seed` rows; populate cache via Trigger.dev + live providers
- [ ] Document provider ToS in internal runbook (not user-facing)

---

## 13. Quick reference: teaser vs paid

| Question | Teaser | Paid full report |
|----------|--------|------------------|
| When? | Before payment | After payment + user initiates |
| Live APIs? | No (cache only) | Yes, all 10 categories |
| Tier 3 commute? | No | Yes, if addresses provided |
| Stored where? | `report_runs` teaser row | `enrichment_snapshot` on report |
| Quota? | No | Yes, on success only |
| Trigger task | **None** — Server Action only | `generate-full-report` → `run-full-enrichment` |
| `decision_pass_id` | NULL | Required on full_report rows |

This is the enrichment layer that turns What's My Offer from a calculator into a **decision intelligence** product.
