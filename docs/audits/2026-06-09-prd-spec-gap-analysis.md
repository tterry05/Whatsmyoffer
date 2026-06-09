# PRD & Vision Spec Gap Analysis

**Date:** 2026-06-09
**Method:** Doc ↔ code crosswalk (13 docs, full codebase audit)
**Prior audit:** `docs/implementation/IMPLEMENTATION_AUDIT_REPORT.md` (2026-06-06) — re-verified
**QA inputs:** `docs/audits/2026-06-07-qa-acceptance-report.md` (Prompt 1) — blockers appended

## Executive summary

The codebase has made significant progress since the prior audit on 2026-06-06. **All 5 "important gaps" and all 3 missing Trigger tasks from the prior audit have been fixed.** One prior blocker (hardcoded narrative) is fixed; the other blocker (account deletion payload column) is also fixed.

**New blockers found:** 16 SEO/legal/content routes return HTTP 500 due to lucide-react SSR violations. The auth middleware (`proxy.ts`) is dead code — never activated because it's not named `middleware.ts`. The actual migration SQL still has `report_limit default 5` (should be 10) and `amount_paid_cents default 2900` ($29, should be $15/1500).

**Overall compliance estimate: 72%**
- Stage 1-4 (Account → Teaser): 85% — core flows work, auth guard duplicated per-page
- Stage 5-8 (Paywall → Deletion): 80% — all features present, some rough edges
- Field coverage (PRD §5): 45% — most fields in schema, but limited UI exposure
- Enrichment (PRD §6): 75% — all 10 categories implemented, some on seed fallbacks
- SEO/content surface: 55% — 16 of 25 routes broken (500)
- Test honesty: 70% — good pure-function coverage, DB layer fully mocked

## Compliance scorecard

| PRD stage | Status | Evidence |
|-----------|--------|----------|
| 1 - Account | **Partial** | Supabase auth works. Password change missing from settings. Auth middleware (`proxy.ts`) dead code — not named `middleware.ts`. |
| 2 - Workspace | **Complete** | Server-mediated CRUD, max 6 offers, Offer 0 as current job, priorities, input version tracking. |
| 3 - Offer input | **Complete** | Manual + AI parsing (ephemeral via Gemini), field provenance, unknown ≠ 0, needs_review state. |
| 4 - Teaser | **Complete** | Free cache-only rankings + enrichment highlights, no quota, Server Action (no Trigger). |
| 5 - Paywall | **Partial** | $15 Decision Pass, 90 days, Stripe Checkout, webhook ledger. Migration says `default 5` reports (PRD says 10) and `default 2900` cents (PRD says 1500). |
| 6 - Full report | **Complete** | User-initiated snapshots, live enrichment, AI narrative, stale banner, quota on success only. Narrative now calls Gemini (no longer hardcoded). |
| 7 - Negotiation | **Complete** | Leverage analysis, targets, email drafts, tone controls, counteroffer logging, anonymity constraints. |
| 8 - Completion | **Complete** | Mark complete, promote accepted offer, hard delete (account deletion `payload`→`metadata` bug fixed). |

## Gap register

| ID | Severity | Category | Spec reference | Expected | Actual (code) | File evidence | Status |
|----|----------|----------|----------------|----------|---------------|---------------|--------|
| GAP-001 | **blocker** | SEO/Legal | PRD §9, ARCHITECTURE.md | /terms, /privacy, /compare/*, /guides/* render HTTP 200 | All 16 routes return HTTP 500 — lucide-react icons in Server Components without `"use client"` | `app/terms/page.tsx`, `app/privacy/page.tsx`, `app/compare/page.tsx`, `app/compare/[slug]/page.tsx`, `app/guides/page.tsx`, `app/guides/[slug]/page.tsx`, `components/seo/ContentHeader.tsx` | **Open** |
| GAP-002 | **major** | Auth | ARCHITECTURE.md §10.1 | `middleware.ts` protects /workspace, /report, /settings with Supabase SSR cookie validation | File named `proxy.ts` at root — never loaded by Next.js. Auth is duplicated per-page via inline `supabase.auth.getUser() + redirect()`. | `proxy.ts` (never imported), `app/(app)/workspace/[workspaceId]/page.tsx`, settings page | **Open** |
| GAP-003 | **major** | Settings | PRD §4 Stage 1 | Settings page should include password change form | Only shows email + delete account. No password form. `updatePasswordAction` exists in login/actions.ts but not exposed. | `app/(app)/settings/page.tsx` | **Open** |
| GAP-004 | **major** | DB Schema | PRD §4 Stage 5, pricing | Migration: `report_limit default 10`, `amount_paid_cents default 1500` | Migration has `report_limit integer not null default 5` and `amount_paid_cents integer not null default 2900` | `supabase/migrations/20260606181500_initial_schema.sql` L117-119 | **Open** |
| GAP-005 | **minor** | UI/Workspace | PRD §4 Stage 2 | Offer reordering UI (drag or up/down buttons) | `offer_order` column exists, offers ordered by it in queries, but no UI to reorder | `components/workspace/WorkspaceDashboard.tsx` | **Open** |
| GAP-006 | **minor** | UI/Priorities | CONVENTIONS.md | Standardized priorities data model | Page reads `workspace.priorities` as `{ items: [...] }` (JSONB object wrapper), component expects `WorkspacePriorityKey[]`. Works but inconsistent. | `app/(app)/workspace/[workspaceId]/page.tsx` vs `WorkspaceDashboard.tsx` | **Open** |
| GAP-007 | **minor** | UI/Loading | PRD §4 Stage 4 | Loading spinner during teaser generation | No visual loading indicator. Button text doesn't change to "Generating…". | `components/workspace/WorkspaceDashboard.tsx` `handleTeaserGenerate` | **Open** |
| GAP-008 | **minor** | UI/Map | ARCHITECTURE.md | Workspace could include map visualization | Landing has interactive persona map; workspace has table-only offers view | `components/workspace/WorkspaceDashboard.tsx` vs `InteractivePersonaMap.tsx` | **Open** |
| GAP-009 | **doc-drift** | Enrichment | ENRICHMENT_DATA.md §11 | News_macro source: Finnhub company news | Implemented as Finnhub ✓ | `lib/enrichment/production-provider.ts` | **Closed** |
| GAP-010 | **doc-drift** | Prior Audit | IMPLEMENTATION_AUDIT_REPORT.md | Account deletion writes `payload` not `metadata` | **FIXED** — now writes `metadata: {}` | `lib/account/delete-account.ts` L18, L33 | **Closed (fixed)** |
| GAP-011 | **doc-drift** | Prior Audit | IMPLEMENTATION_AUDIT_REPORT.md | Hardcoded narrative `"Modeled comparison snapshot."` | **FIXED** — now calls `generateReportNarrative()` from `lib/ai/report-narrative.ts` | `trigger/offer-tasks.ts` L89 area | **Closed (fixed)** |
| GAP-012 | **doc-drift** | Prior Audit | IMPLEMENTATION_AUDIT_REPORT.md | Skipped enrichment categories (news_macro, QoL, healthcare, schools) | **FIXED** — all 10 have real implementations with seed data fallback | `lib/enrichment/production-provider.ts` | **Closed (fixed)** |
| GAP-013 | **doc-drift** | Prior Audit | IMPLEMENTATION_AUDIT_REPORT.md | Missing Trigger tasks (refresh-company-scrapes, generate-negotiation-script, generate-ai-export) | **FIXED** — all 3 exist in `trigger/` | `trigger/refresh-company-scrapes.ts`, `trigger/generate-negotiation-script.ts`, `trigger/generate-ai-export.ts` | **Closed (fixed)** |
| GAP-014 | **doc-drift** | Prior Audit | IMPLEMENTATION_AUDIT_REPORT.md | Sequential enrichment loop (for...of) | **FIXED** — uses `Promise.all(ALL_ENRICHMENT_CATEGORIES.map(...))` | `trigger/offer-tasks.ts` L58-65 | **Closed (fixed)** |
| GAP-015 | **doc-drift** | Prior Audit | IMPLEMENTATION_AUDIT_REPORT.md | Waitlist dead code (WaitlistForm.tsx) | **FIXED** — `components/WaitlistForm.tsx` no longer exists | `components/` directory | **Closed (fixed)** |
| GAP-016 | **doc-drift** | Prior Audit | IMPLEMENTATION_AUDIT_REPORT.md | Company slug not querying company_entities table or aliases | **FIXED** — queries `company_entities`, uses `company-aliases.json` fallback | `lib/enrichment/company-slug.ts` | **Closed (fixed)** |
| GAP-017 | **minor** | Enrichment | ENRICHMENT_DATA.md §11 | Benefits benchmark uses live KFF data | Uses `KFF_2024_BENEFITS_BENCHMARK` seed data (always degraded) | `lib/enrichment/production-provider.ts` `fetchBenefitsBenchmark` | **Open** |
| GAP-018 | **minor** | Enrichment | ENRICHMENT_DATA.md §11 | Local economy uses BLS LAUS + Census ACS | Uses derived COL index fallback (always degraded) | `lib/enrichment/production-provider.ts` `fetchLocalEconomy` | **Open** |
| GAP-019 | **minor** | Enrichment | ENRICHMENT_DATA.md §11 | Quality of life uses FBI crime + EPA AirNow + Walk Score + FEMA NRI | Uses `buildQualityOfLifeComposite` from state seed data (always degraded) | `lib/enrichment/production-provider.ts` `fetchQualityOfLife` | **Open** |
| GAP-020 | **minor** | Enrichment | ENRICHMENT_DATA.md §11 | Healthcare access uses CMS Provider Data + Commonwealth Fund | Uses Commonwealth Fund state seeds (always degraded) | `lib/enrichment/production-provider.ts` `fetchHealthcareAccess` | **Open** |
| GAP-021 | **minor** | Enrichment | ENRICHMENT_DATA.md §11 | Schools/family uses NCES | Uses NCES state proxy seeds (always degraded when family priority set) | `lib/enrichment/production-provider.ts` `fetchSchoolsFamily` | **Open** |
| GAP-022 | **minor** | Enrichment | TRIGGER_TASKS.ts / CONVENTIONS.md | Enrichment fan-out via `batch.triggerByTaskAndWait` for isolated retries | Uses `Promise.all(ALL_ENRICHMENT_CATEGORIES.map(...))` in-process — no per-category isolation | `trigger/offer-tasks.ts` L58-65 | **Open** |
| GAP-023 | **minor** | Field Coverage | PRD §5 | Offer form exposes all field groups (Compensation, Benefits, Work Structure, Location, Role, Intangibles) | Basic fields only (baseSalary, signingBonus, equityAnnualizedValue, targetBonusPct) — most benefit/work-structure/location fields not in input form | `components/workspace/WorkspaceDashboard.tsx` form section | **Open** |

## Field coverage matrix (PRD §5)

| Field group | Specified | In DB schema | In field-schema.ts | In offer form UI | In adjusted value math | In report snapshot |
|-------------|-----------|--------------|-------------------|------------------|----------------------|-------------------|
| **Compensation** | | | | | | |
| Base salary | ✓ | `base_salary` | ✓ | ✓ | ✓ | ✓ |
| Target bonus percent | ✓ | `target_bonus_pct` | ✓ | ✓ (field) | ✓ | ✓ |
| Target bonus value | ✓ | `target_bonus_value` | ✓ | ✓ | ✓ | ✓ |
| Signing bonus | ✓ | `signing_bonus` | ✓ | ✓ | ✓ (annualized) | ✓ |
| RSU/stock grant value | ✓ | `equity_annualized_value` | ✓ | ✓ | ✓ | ✓ |
| Vesting schedule | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| Equity ownership/stage | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| Commission structure | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| Profit sharing | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| Raise cadence | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| Annual raise expectation | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| **Benefits** | | | | | | |
| Health premium | ✓ | JSONB only | In field_values | `buildOfferPayload` has `benefits` | ✓ | ✓ |
| Deductible/OOP max | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| Dental/vision quality | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| HSA/FSA employer contrib | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| 401k match and cap | ✓ | JSONB only | In field_values | `buildOfferPayload` has `benefits` | ✓ (capped) | ✓ |
| Life/disability coverage | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| Tuition reimbursement | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| Childcare benefits | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| Commuter benefits | ✓ | JSONB only | In field_values | `buildOfferPayload` has `commute` | ✓ | ✓ |
| **Work Structure** | | | | | | |
| Remote/hybrid/in-person | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| Expected weekly hours | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| On-call/weekend expectations | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| PTO (vacation/sick/holiday) | ✓ | JSONB only | In field_values | ✗ | ✓ (PTO value) | ✓ (simplified) |
| Parental leave | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| Sabbatical policy | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| Schedule flexibility | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| **Location & COL** | | | | | | |
| City and state | ✓ | `city`, `state` | ✓ | ✓ | ✓ | ✓ |
| Effective tax data | ✓ | Enrichment | Enrichment | ✗ (computed) | ✓ | ✓ |
| COL index | ✓ | Enrichment | Enrichment | ✗ (computed) | ✓ | ✓ |
| Housing/food/transport indexes | ✓ | Enrichment | Enrichment | ✗ | ✓ (partial) | ✓ (partial) |
| QoL signals | ✓ | Enrichment | Enrichment | ✗ | ✗ | ✓ |
| Healthcare access | ✓ | Enrichment | Enrichment | ✗ | ✗ | ✓ |
| Commute time and cost | ✓ | JSONB only | In field_values/Enrichment | ✗ | ✓ (flexCommute) | ✓ |
| **Role & Growth** | | | | | | |
| Title and level | ✓ | `title` | ✓ | ✓ | ✗ | ✓ |
| Company stage | ✓ | JSONB only | In field_values | ✗ | ✗ | ✓ (enriched) |
| Career growth trajectory | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| Team size | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| Reporting structure | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| Manager quality | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| Industry stability | ✓ | Enrichment | Enrichment | ✗ | ✗ | ✗ |
| Brand/prestige | ✓ | Enrichment | Enrichment | ✗ | ✗ | ✗ |
| Company financial health | ✓ | Enrichment | Enrichment | ✗ | ✗ | ✓ (enriched) |
| Public sentiment | ✓ | Enrichment | Enrichment | ✗ | ✗ | ✓ (enriched) |
| **Intangibles** | | | | | | |
| Work-life balance | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| Job security | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| Mission alignment | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |
| Culture fit | ✓ | JSONB only | In field_values | ✗ | ✗ | ✗ |

**Fields directly exposed in offer form UI: ~8 of 49 specified fields (~16%)**
Fields usable via JSONB field_values with parsed/enriched input: all 49
Fields used in adjusted value math: ~12 (base comp + tax + COL + benefits + commute)

## Enrichment coverage matrix (PRD §6)

| Category | Spec (ENRICHMENT_DATA.md §11) | Implemented | Provider | Notes |
|----------|-------------------------------|-------------|----------|-------|
| `tax` | Tax Foundation seed + API Ninjas | ✓ Full | API Ninjas (live, cached 365d) | Hard-fail category. Live take-home estimate per state. |
| `cost_of_living` | BLS CPI + Zillow ZORI CSV | ✓ Partial | API Ninjas (live, cached 30d) | Hard-fail. Uses API Ninjas city COL data, not BLS/Zillow directly. |
| `salary_benchmark` | BLS OEWS + CareerOneStop + Apify Levels.fyi | ✓ Partial | Apify Levels.fyi (live, cached 7d) | Hard-fail. BLS/CareerOneStop not yet integrated. |
| `benefits_benchmark` | KFF + BLS Employee Benefits Survey | ✓ Degraded | KFF 2024 seed (always degraded) | Hard-fail. Seed data only, no live refresh. |
| `company_health` | Apify Glassdoor + Blind + Layoffs.fyi + WARNTracker + SEC EDGAR | ✓ Full | Apify (live, cached 7d) | Degraded (empty = unknown sentiment). Hard-fail on infrastructure errors. |
| `news_macro` | Finnhub company news | ✓ Partial | Finnhub (live, cached 24h) | Degraded category. Implemented with keyword sentiment. |
| `local_economy` | BLS LAUS + Census ACS | ✓ Degraded | Derived COL index fallback (always degraded) | Hard-fail. No live BLS/Census integration. |
| `quality_of_life` | FBI crime + EPA AirNow + Walk Score + FEMA NRI | ✓ Degraded | State seed data (always degraded) | Degraded category. No live API integration. |
| `healthcare_access` | CMS Provider Data + Commonwealth Fund | ✓ Degraded | Commonwealth Fund state seeds (always degraded) | Degraded category. No CMS live integration. |
| `schools_family` | NCES only | ✓ Degraded | NCES state proxy seeds (degraded when family set) | Conditional (skip unless family priority). No live NCES API. |

**Enrichment hard-fail/degraded compliance:** All 10 categories have providers. 4 use live API calls (tax, COL, salary, company health). 6 use seed data fallbacks (benefits, news, local economy, QoL, healthcare, schools).

## Trigger task coverage

| Task | In TRIGGER_TASKS.ts | In trigger/ | Status |
|------|---------------------|-------------|--------|
| `parse-offer-ephemeral` | ✓ | `trigger/parse-offer-ephemeral.ts` | ✓ Complete |
| `fetch-enrichment-category` | ✓ | `trigger/fetch-enrichment-category.ts` | ✓ Complete |
| `run-full-enrichment` | ✓ | `trigger/run-full-enrichment.ts` | ✓ Complete |
| `generate-full-report` | ✓ | `trigger/generate-full-report.ts` | ✓ Complete |
| `generate-negotiation-script` | ✓ | `trigger/generate-negotiation-script.ts` | ✓ Complete |
| `generate-ai-export` | ✓ | `trigger/generate-ai-export.ts` | ✓ Complete |
| `refresh-enrichment-cache` | ✓ | `trigger/refresh-enrichment-cache.ts` | ✓ Complete |
| `refresh-company-scrapes` | ✓ | `trigger/refresh-company-scrapes.ts` | ✓ Complete |

**All 8 Trigger tasks from the blueprint exist in `trigger/`.** This is a full fix from the prior audit which reported 3 missing tasks.

## UI/vision gaps (landing vs workspace vs PRD)

| Vision element | Landing | Workspace | PRD spec | Gap |
|----------------|---------|-----------|----------|-----|
| Interactive USA map | ✓ Full (`UsOfferMap` with persona pins, zoom, pin selection) | ✗ None | Implied (decision workspace visualization) | No map in workspace. Users can't visualize offers on map. |
| Priority-driven fit | ✓ Persona priorities shown as read-only sliders | ✓ Priority toggles (5 checkboxes), no ranking | PRD §4 Stage 6: stack ranking + recommended fit | Priorities don't visibly influence rankings in workspace. |
| Hidden value callouts | ✗ Not on landing (demo personas show adjusted value breakdown) | ✓ Per-offer in full report snapshot (`hiddenValue` field) | PRD §4 Stage 6: benefits, commute, tax, COL insights | Hidden value rendered in snapshot but not prominent in workspace dashboard. |
| Risk flags | ✗ Not on landing | ✓ Per-offer in full report (`riskFlags`: missing fields, layoffs, negative news, healthcare) | PRD §4 Stage 6: missing fields, weak benefits, equity risk, raise cadence, location risks | Risk flags exist in snapshot but limited to 4 hardcoded checks. |
| Leaving-on-the-table analysis | ✗ Not on landing | ✓ Cross-offer in snapshot (`leavingOnTable` amounts) | PRD §4 Stage 6 | Implemented in snapshot, shown in report viewer. |
| Negotiation leverage analysis | ✗ Not on landing | ✓ Tone/audience controls + script generation | PRD §4 Stage 7 | Implemented. Counteroffer logging also present. |
| SEO → product funnel | ✓ Compare/guides pages with CTAs → login | ✓ CTA flow: login → workspace | Implicit marketing→product flow | **16 of 25 SEO routes broken (500)** — funnel dead. |

**Vision gap count: 7 identified, 3 significant (map, priority-visible-ranking, SEO funnel)**

## SEO/content surface audit

| Page type | Count | Quality | Links to product |
|-----------|-------|---------|-----------------|
| Landing (`/`) | 1 | Excellent — full interactive demo, personas, FAQ, pricing | CTAs → login |
| Compare hub (`/compare`) | 1 | **HTTP 500** — lucide-react SSR crash | Broken |
| Compare detail (`/compare/[slug]`) | 6 | **HTTP 500** — same root cause | Broken |
| Guides hub (`/guides`) | 1 | **HTTP 500** — same root cause | Broken |
| Guide detail (`/guides/[slug]`) | 6 | **HTTP 500** — same root cause | Broken |
| Legal (`/terms`, `/privacy`) | 2 | **HTTP 500** — same root cause | Broken |
| Sitemap (`/sitemap.xml`) | 1 | ✓ Well-configured, includes all routes | N/A |
| Robots (`/robots.txt`) | 1 | ✓ Allows GPTBot, OAI-SearchBot, PerplexityBot, ClaudeBot | N/A |

**16 of 25 routes broken.** The entire SEO content investment is currently inaccessible. All 6 compare pages, all 6 guide pages, and both legal pages crash on load. Root cause is consistent: Server Components importing `lucide-react` icons without `"use client"` directive.

## Test coverage gaps

| Behavior | Has test | Test file | Mocks away reality? |
|----------|----------|-----------|---------------------|
| Adjusted value math | ✓ Full | `tests/unit/math/adjusted-value.test.ts` | No — pure function, real logic |
| Field unknown vs zero | ✓ Full | `tests/unit/offers/field-values.test.ts` | No — pure function |
| RLS / schema | ✓ Partial | `tests/integration/supabase/schema-rls.test.ts` | **Yes** — manually re-implemented constraint checks in JS, no real DB |
| Stripe ledger | ✓ Full | `tests/integration/billing/stripe-ledger.test.ts` | **Yes** — Stripe SDK fully mocked, in-memory DB fakes |
| Report runs | ✓ Full | `tests/integration/reports/report-runs.test.ts` | **Yes** — Supabase fully mocked, dispatch injected |
| Parse offer | ✓ Basic | `tests/integration/ai/parse-offer.test.ts` | **Yes** — AI provider injected, Supabase rejects all writes |
| Entitlements | ✓ Full | `tests/unit/billing/entitlements.test.ts` | No — pure function |
| Account deletion | ✓ Full | `tests/integration/account/delete-account.test.ts` | **Yes** — adminClient fully mocked (in-memory store) |
| Trigger tasks | ✓ Partial | `tests/unit/trigger/offer-tasks.test.ts` | **Yes** — adminClient + consumeQuota mocked, StubEnrichmentProvider used |
| Enrichment providers | ✓ Partial | `tests/unit/enrichment/*.test.ts` | **Partial** — Apify SDK mocked for scrapers; pure function tests real |
| Stale banner UI | ✗ Missing | N/A | N/A — logic tested in report-runs, but no component test for rendering |
| Offer reorder | ✗ Missing | N/A | N/A — no reorder UI exists to test |
| Password change | ✗ Missing | N/A | N/A — no password form in settings to test |

**Critical gaps:** No test runs against a real database. The RLS test manually re-implements constraint checks in JavaScript rather than validating actual SQL policies. Account deletion test passes because adminClient is fully mocked — the `payload`→`metadata` fix is untested against real schema.

## Doc drift register

| Doc | Says X | Code says Y |
|-----|--------|-------------|
| `docs/implementation/schema/supabase-schema-migration.sql` | `amount_paid_cents default 1500`, `report_limit default 10` | Actual migration (`supabase/migrations/20260606181500_initial_schema.sql`) has `default 2900` and `default 5` |
| `docs/implementation/ARCHITECTURE.md` §10.1 | Auth middleware via `middleware.ts` | File is `proxy.ts` — never loaded. No `middleware.ts` exists. |
| `docs/STATUS.md` | "Full app: Workspace UI, Trigger batch enrichment ... billing, parsing, reports, negotiation, AI export, deletion" | Technically true, but 16 routes return 500, middleware dead code, settings missing password |
| `docs/implementation/IMPLEMENTATION_AUDIT_REPORT.md` | 5 important gaps + 3 missing Trigger tasks | All 8 closed/fixed. The doc is now stale as a gap reference. |

## Prioritized implementation backlog

### P0 — Blockers

| # | Gap ID | Fix description | Effort | Dependencies |
|---|--------|-----------------|--------|-------------|
| 1 | GAP-001 | Add `"use client"` to all 6 page files (`app/terms/page.tsx`, `app/privacy/page.tsx`, `app/compare/page.tsx`, `app/compare/[slug]/page.tsx`, `app/guides/page.tsx`, `app/guides/[slug]/page.tsx`) + `components/seo/ContentHeader.tsx`, or create a client-bounded `<Icon>` wrapper for lucide-react imports | S | None |
| 2 | GAP-002 | Rename `proxy.ts` → `middleware.ts` to activate auth middleware. Remove redundant per-page auth checks. Add loop detection from proxy.ts to middleware. | M | None |
| 3 | GAP-004 | Create migration SQL to change `report_limit default 5` → `10` and `amount_paid_cents default 2900` → `1500` in `decision_passes` table | S | Must be applied via Supabase CLI or SQL editor |

### P1 — Core product gaps

| # | Gap ID | Fix description | Effort | Dependencies |
|---|--------|-----------------|--------|-------------|
| 4 | GAP-003 | Add password change form to `/settings` reusing `updatePasswordAction` from login actions | S | None |
| 5 | GAP-005 | Add offer reorder UI (up/down arrows) to offer cards in WorkspaceDashboard, with server action to update `offer_order` | M | Workspace actions exist |
| 6 | GAP-006 | Standardize priorities data: use flat JSONB array in DB or align types across page.tsx and WorkspaceDashboard | S | None |
| 7 | GAP-007 | Add loading state for teaser generation (button text → "Generating…" + disabled) | S | None |
| 8 | GAP-008 | Add simplified USA map to workspace showing offer cities with adjusted values (reuse UsOfferMap patterns) | L | Requires geocoding for user-entered cities; workspace enrichment data |

### P2 — Enrichment & AI depth

| # | Gap ID | Fix description | Effort | Dependencies |
|---|--------|-----------------|--------|-------------|
| 9 | GAP-017 | Replace KFF seed data with live BLS Employee Benefits Survey API or periodic refresh | M | Tier 1 refresh schedule |
| 10 | GAP-018 | Replace derived COL fallback with BLS LAUS + Census ACS integration for unemployment/income data | L | API keys for BLS/Census |
| 11 | GAP-019 | Add Walk Score API integration for city-level walk/transit/bike scores; add FBI/EPA live data | M | API keys |
| 12 | GAP-020 | Add CMS Provider Data integration for hospital quality; keep Commonwealth Fund state seeds | M | CMS data pipeline |
| 13 | GAP-021 | Add NCES API integration for district-level school data (replace state proxy) | M | NCES API access |
| 14 | GAP-022 | Refactor enrichment fan-out to use Trigger.dev `batch.triggerByTaskAndWait` for per-category isolation | M | Trigger.dev SDK patterns |
| 15 | GAP-023 | Expand offer form to expose benefits (health premium, 401k match), work structure (remote/hybrid, PTO), and commute fields | M | Field schema exists in JSONB |

### P3 — Polish & SEO

| # | Gap ID | Fix description | Effort | Dependencies |
|---|--------|-----------------|--------|-------------|
| 16 | New | Add mobile-responsive testing after fix GAP-001 | S | P0-1 |
| 17 | New | Deeper risk flag system: check raise cadence, equity risk, weak benefits, location risks beyond 4 hardcoded checks | M | Full report snapshot structure |
| 18 | New | Add workspace-level map visualization showing all offer cities with adjusted values | L | GAP-008 + enrichment geocoding |
| 19 | New | Add priority-weighted ranking in workspace (priorities visibly influence offer scores) | M | Adjusted value engine |
| 20 | New | Add integration test against real Supabase (local or test project) for account deletion and RLS | M | Supabase local setup |
| 21 | New | Add component test for StaleBanner rendering | S | React Testing Library setup |
| 22 | New | Investigate and fix `report_limit` and `amount_paid_cents` drift between migration and doc schema | S | GAP-004 |

## Dependencies graph

```mermaid
flowchart TD
    FIX_SSR[P0-1: Fix lucide-react SSR] --> SEO_FUNNEL[16 routes working]
    FIX_MIDDLEWARE[P0-2: Rename proxy→middleware] --> CENTRALIZED_AUTH[Single auth guard]
    FIX_MIGRATION[P0-3: Fix DB defaults] --> CORRECT_PRICING[$15, 10 reports]

    FIX_SSR --> PASSWORD[P1-4: Settings password form]
    FIX_SSR --> MOBILE[P3-16: Mobile-responsive audit]

    CENTRALIZED_AUTH --> WORKSPACE_IMPROVEMENTS[P1-5/6/7/8]

    CORRECT_PRICING --> ENRICHMENT_DEPTH[P2-9/10/11/12/13]
    ENRICHMENT_DEPTH --> FANOUT_REFACTOR[P2-14]

    WORKSPACE_IMPROVEMENTS --> FIELD_EXPANSION[P2-15: More offer fields]
    FIELD_EXPANSION --> RISK_FLAGS[P3-17: Deeper risk flags]
    FIELD_EXPANSION --> MAP_UI[P3-18: Workspace map]
    FIELD_EXPANSION --> PRIORITY_RANKING[P3-19: Priority-weighted ranking]

    TEST_IMPROVEMENTS[P3-20: Real DB tests] --> CONFIDENCE
    STALE_BANNER_TEST[P3-21: StaleBanner component test] --> CONFIDENCE
```

## Appendix: inputs from Prompt 1 (QA Acceptance Report)

The QA report (`docs/audits/2026-06-07-qa-acceptance-report.md`) identified:

- **QA-001 [BLOCKER]**: 16 routes HTTP 500 — lucide-react SSR (→ GAP-001, P0-1)
- **QA-002 [MAJOR]**: proxy.ts dead code, not wired as middleware (→ GAP-002, P0-2)
- **QA-003 [MAJOR]**: Settings missing password change (→ GAP-003, P1-4)
- **QA-004 [MINOR]**: No offer reorder UI (→ GAP-005, P1-5)
- **QA-005 [MINOR]**: Priorities JSONB nesting mismatch (→ GAP-006, P1-6)
- **QA-007 [COSMETIC]**: No teaser loading states (→ GAP-007, P1-7)
- **QA-006 [MINOR]**: Landing redirect relies on force-dynamic server component (partially → GAP-002, P0-2)

All QA findings are captured in the gap register and backlog above.

## Verification

```bash
test -f docs/audits/2026-06-09-prd-spec-gap-analysis.md && wc -l docs/audits/2026-06-09-prd-spec-gap-analysis.md
```
