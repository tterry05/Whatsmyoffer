# Report Source Citations — Design Spec

**Status:** Approved for implementation (user request 2026-06-13)  
**Goal:** Every quantitative claim in teaser and full reports is traceable to a named data source, dataset vintage, and confidence state — so users trust WMO without the teaser giving away paid dollar depth.

**Authority:** Aligns with [`docs/VISION.md`](../../VISION.md) §3.2 (teaser builds trust, locks actionable depth) and [`docs/implementation/CONVENTIONS.md`](../implementation/CONVENTIONS.md) (capture provider metadata).

---

## Problem

WMO ingests 15–20+ external sources and stores `provider` + `source_version` in `enrichment_cache` and report snapshots. Users never see this. Reports show bullets like “Modeled tax drag: $12,000 annually” with no citation. Teaser strips even provider names. This undermines the core value proposition: **users pay because outside data + deterministic math is trustworthy**.

---

## User decisions (locked)

| Topic | Decision |
|-------|----------|
| Full report | Every dollar line in adjusted-value breakdown must cite a source (name, optional URL, vintage, degraded flag). |
| Signals / risk flags | Each claim maps to ≥1 source or `user-input` / `derived` with explicit derivation note. |
| Teaser | **Show sources, hide numbers.** Prove we use real APIs; do not show exact $, %, indices, or cross-offer gaps. |
| Teaser numeric policy | No exact adjusted values, no breakdown dollars, no enrichment metric values (e.g. no “8.9% tax”, no “COL index 112”). |
| Teaser source policy | Show source **label** per signal category, verification status, aggregate “N sources consulted”, methodology disclaimer. |
| Narrative | LLM may only reference numbers present in structured snapshot; append machine-generated **Sources** section from structured data (not LLM-invented URLs). |
| Legacy tax fallback | When `calculateAdjustedValue` uses hardcoded CA/NY/IL brackets, cite `legacy-state-brackets` with explicit disclaimer. |
| Marketing freeze | Do not change `app/(marketing)/` or `InteractivePersonaMap` in this wave (workspace + report only). |
| Schema | Bump teaser public `schemaVersion` to **3**. Full report snapshot adds optional `schemaVersion: 2` with backward-compatible fields. |

---

## Teaser vs full — paywall matrix

| Surface | Teaser (free) | Full report (paid) |
|---------|---------------|-------------------|
| Adjusted value $ | Hidden | Shown with full sourced breakdown |
| Breakdown line items ($) | Hidden | Shown + source per line |
| Enrichment metric values (%, index, score) | Hidden | Shown in signals + appendix |
| Signal category labels | Shown | Shown |
| Source name per category | **Shown** | Shown |
| Source URL (external link) | Shown when catalog has URL | Shown |
| Dataset vintage / fetched date | Shown (year or “cached”) | Shown (ISO date when available) |
| Degraded / pending state | **Shown** | Shown with warning styling |
| “N sources consulted” aggregate | **Shown** | Shown + per-offer appendix |
| Risk flags / hidden value $ | Hidden | Shown with sources |
| Cross-offer $ gaps | Hidden | Shown |
| AI narrative | Hidden | Shown; sources section appended from structured data |
| Methodology disclaimer | Short footer | Full footer + link to methodology anchor |

**Trust without overshare:** Teaser answers “Do they actually use real data?” Full report answers “Exactly how much and why?”

---

## Target architecture

```text
enrichment_cache / EnrichmentResult (provider, payload, degraded)
        +
offer fields (manual | parsed | enriched)
        +
calculateAdjustedValue breakdown
        ↓
lib/sources/source-catalog.ts     (id → label, url, description)
lib/reports/build-sourced-claims.ts (pure builders)
        ↓
buildFullReportSnapshot / buildPublicTeaserSnapshot
        ↓
report_snapshot JSON (immutable)
        ↓
components/report/* + WorkspaceDashboard teaser panel
```

**Principles:**

1. **Structured sources are built in TypeScript** — not LLM-generated citations.
2. **One catalog** maps internal provider ids (`api-ninjas-tax`, `bls-oews`, …) to human labels.
3. **Teaser and full share builders** — teaser calls same builder with `visibility: "teaser"` filter.
4. **Snapshots are self-contained** — UI reads citation data from snapshot, not live cache.

---

## Data model

### `DataSourceRef`

```typescript
export interface DataSourceRef {
  id: string; // catalog id, e.g. "api-ninjas-tax" | "user-input" | "legacy-state-brackets" | "derived-wmo"
  label: string; // e.g. "API Ninjas Income Tax API"
  url?: string;
  datasetVintage?: string; // e.g. "2026" or cache source_version
  fetchedAt?: string; // ISO-8601 when known
  confidence: "verified" | "degraded" | "pending" | "user-provided";
}
```

### `SourcedClaim`

```typescript
export interface SourcedClaim {
  id: string; // stable key, e.g. "breakdown.tax", "signal.col-index"
  label: string; // user-facing claim title
  displayValue?: string; // full report only; omitted in teaser public payload
  numericValue?: number | null; // full report only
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
  methodologyNote?: string; // e.g. "Effective rate applied to gross package; not total tax liability."
  degraded?: boolean;
}
```

### Full report snapshot additions (`schemaVersion: 2`)

Extend `FullReportSnapshot` in `lib/reports/build-snapshot.ts`:

```typescript
perOffer: Record<string, PerOfferSnapshot & {
  sourcedClaims: SourcedClaim[];
}>;
sourcesAppendix: Array<{
  sourceId: string;
  label: string;
  url?: string;
  categories: string[];
  offerCount: number;
}>;
methodology: {
  adjustedValueFormula: string;
  disclaimer: string;
};
```

Keep existing `enrichment`, `adjustedValueBreakdown`, `signals` for backward compatibility until UI migrates; new UI reads `sourcedClaims` first.

### Teaser public snapshot (`schemaVersion: 3`)

Extend `TeaserSnapshotPublic` in `lib/teaser/teaser-payload.ts`:

```typescript
export interface TeaserSignalChip {
  category: string;
  label: string;
  status: "ready" | "pending" | "locked";
  source?: DataSourceRef; // NEW — no displayValue
}

export interface TeaserSnapshotPublic {
  schemaVersion: 3;
  factorCount: number;
  sourceCount: number; // NEW — distinct sources across offers
  sourcesSummary: Array<{ id: string; label: string; url?: string }>; // NEW — deduped
  rankings: TeaserRankingPublic[];
  offers: TeaserOfferPublic[];
  methodologyDisclaimer: string; // NEW
  paywallMessage: string;
}
```

---

## Source catalog (initial entries)

Map from `lib/enrichment/source-registry.ts` + internal ids:

| `id` | `label` | `url` (public documentation) |
|------|---------|------------------------------|
| `api-ninjas-tax` | API Ninjas Income Tax API | https://api-ninjas.com/api/incometax |
| `api-ninjas-col` | API Ninjas City Cost of Living API | https://api-ninjas.com/api/costofliving |
| `apify-glassdoor` | Glassdoor (via Apify) | https://apify.com |
| `apify-blind` | TeamBlind (via Apify) | https://apify.com |
| `apify-levels` | Levels.fyi (via Apify) | https://apify.com |
| `apify-layoffs` | Layoffs.fyi (via Apify) | https://apify.com |
| `finnhub-news` | Finnhub Company News | https://finnhub.io/docs/api/company-news |
| `bls-laus` | BLS Local Area Unemployment Statistics | https://www.bls.gov/lau/ |
| `bls-ebs` | BLS Employee Benefits Survey | https://www.bls.gov/ebs/ |
| `bls-oews` | BLS Occupational Employment & Wage Statistics | https://www.bls.gov/oes/ |
| `census-acs` | U.S. Census American Community Survey | https://www.census.gov/programs-surveys/acs |
| `cms-hospitals` | CMS Hospital Compare | https://data.cms.gov/provider-data/ |
| `kff-benefits` | KFF Employer Health Benefits Survey | https://www.kff.org/health-costs/ |
| `fbi-crime` | FBI Crime Data Explorer | https://cde.ucr.cjis.gov/LATEST/webapp/ |
| `epa-airnow` | EPA AirNow | https://www.airnow.gov/ |
| `nces-schools` | NCES School data | https://nces.ed.gov/ |
| `commonwealth-health` | Commonwealth Fund State Scorecard | https://www.commonwealthfund.org/ |
| `google-maps-commute` | Google Maps Distance Matrix | https://developers.google.com/maps/documentation/distance-matrix |
| `sec-edgar` | SEC EDGAR filings | https://www.sec.gov/edgar |
| `user-input` | Your workspace inputs | — |
| `legacy-state-brackets` | WMO legacy state tax model (CA/NY/IL) | — |
| `derived-wmo` | WMO derived calculation | — |

Catalog lives in `lib/sources/source-catalog.ts`. Unknown provider strings fall back to `{ id: provider, label: provider, confidence: "degraded" }`.

---

## Builder rules (`build-sourced-claims.ts`)

### Adjusted value breakdown → claims

| Breakdown field | Source resolution |
|-----------------|-------------------|
| `grossPackage` | `user-input` (sum of salary fields) |
| `tax` | `enrichment.tax.provider` or `legacy-state-brackets` if no `totalEffectiveTaxRate` |
| `costOfLiving` | `enrichment.cost_of_living.provider` |
| `benefits` | `enrichment.benefits_benchmark.provider` + note when estimated from match % |
| `flexCommute` | `google-maps-commute` if Maps used, else `user-input` for manual commute fields |

Each claim gets `methodologyNote` from a static map (tax/COL/benefits/commute).

### Signals → claims

Existing `buildSignals()` strings become claims with sources:

- COL index statement → `cost_of_living` provider
- Salary vs benchmark → `salary_benchmark` provider
- Sentiment → `company_health` provider
- QoL score → `quality_of_life` provider

### Risk flags → claims

- Missing fields → `derived-wmo` / `user-provided` confidence
- Layoff events → `apify-layoffs`
- News sentiment → `finnhub-news`

### Teaser filter

`toTeaserClaims(claims)` strips `displayValue`, `numericValue`, and any claim in sections `risk` with dollar amounts. Keeps `label`, `source`, `status` derived from `confidence`.

---

## UI requirements

### `SourceBadge` component

Small inline badge: source label, optional external link icon, degraded/pending styling.

### `SourcedBreakdownTable` (full report)

Per offer: table columns **Component | Amount | Source | Notes**. Expandable row for methodology note.

### `SourcesAppendix` (full report)

Deduped list at report bottom — all sources used across offers with category tags.

### Teaser panel (`WorkspaceDashboard`)

- Signal chips: `{label} · {source.label}` with status icon (no numbers)
- Footer: “{sourceCount} verified sources · methodology disclaimer”
- Preserve existing rank labels without $

### Report page

- Render `sourcesAppendix` and `methodology.disclaimer` below narrative
- Stale banner unchanged

---

## Narrative integration

Update `lib/ai/report-narrative.ts` prompt:

1. Instruct: do not invent statistics; reference relative tradeoffs only.
2. After LLM returns text, **append** `\n\n## Sources\n` + bullet list from `sourcesAppendix` (server-side concatenation, not LLM).

---

## Testing requirements

| Test file | Covers |
|-----------|--------|
| `tests/unit/sources/source-catalog.test.ts` | All registry ids resolve |
| `tests/unit/reports/build-sourced-claims.test.ts` | Tax/COL/benefits source resolution, legacy fallback |
| `tests/unit/reports/build-snapshot.test.ts` | `sourcedClaims` + appendix present |
| `tests/unit/teaser/teaser-payload.test.ts` | schema v3, sources without numeric values |
| `tests/unit/teaser/teaser-source-policy.test.ts` | Assert no `displayValue`/`numericValue` in public teaser |

---

## Out of scope (this wave)

- PDF export with footnotes
- Per-sentence inline citations inside LLM narrative body
- Marketing landing `InteractivePersonaMap` dynamic sources
- User-editable source overrides
- Legal review of third-party attribution wording

---

## Definition of done

- [ ] Full report UI shows sourced breakdown + appendix for completed full reports
- [ ] Teaser shows source names and aggregate count without numeric enrichment values
- [ ] New snapshots include `sourcedClaims`; old snapshots degrade gracefully (no crash)
- [ ] `npm test`, `npm run lint`, `npm run build` pass
- [ ] No changes under `app/(marketing)/`

---

## Review checklist (for planning model after implementation)

1. Teaser snapshot JSON contains no `numericValue`, `displayValue` with $ or %.
2. Full snapshot tax line cites API Ninjas when enrichment used, legacy id when fallback.
3. Unknown provider does not crash — falls back to raw provider string.
4. `schemaVersion` 1 full snapshots still render in `FullReportViewer`.
5. Sources appendix dedupes across offers.
