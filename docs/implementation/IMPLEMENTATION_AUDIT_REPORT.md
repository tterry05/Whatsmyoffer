# What's My Offer — Full Implementation Sanity Audit Report

**Date:** 2026-06-06  
**Auditor:** Antigravity (Independent Auditor)  
**Status:** Complete  
**Verdict:** **FAIL WITH GAPS** (Multiple Blockers and Major Functional Gaps found)

---

## Executive Summary

This audit evaluates the compliance of the current What's My Offer (WMO) codebase against the specifications, technical design, database schemas, and the 12-task execution plan.

While the test suite passes (77/77 tests) and compiles successfully (Next.js build succeeds), multiple critical issues were found where tests mocked away structural gaps or failed to validate real database schemas.

### Key Metrics
* **Verdict:** **FAIL WITH GAPS**
* **Blockers (Critical Bugs):** 2
* **Important Gaps (Functional Deviations):** 5
* **Doc Drift Items:** 2
* **Overall Plan Compliance:** 75%

---

## Blockers (Must Fix Before Production)

1. **Database Runtime Crash on Account Deletion**
   * **File:** [lib/account/delete-account.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/lib/account/delete-account.ts#L15-L19) and [L30-L34](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/lib/account/delete-account.ts#L30-L34)
   * **Evidence:** The audit insertion queries write to a column named `payload` (e.g. `payload: {}`). However, the database schema defined in both [supabase/migrations/20260606181500_initial_schema.sql](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/supabase/migrations/20260606181500_initial_schema.sql#L236) and [docs/implementation/schema/supabase-schema-migration.sql](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/schema/supabase-schema-migration.sql#L221) defines this column as `metadata jsonb not null default '{}'::jsonb`. There is no `payload` column in the `audit_events` table.
   * **Impact:** In production, any user attempt to permanently delete their account will fail with a Postgres `42703 (undefined_column)` error and rollback the transaction, making account deletion impossible. The integration test [tests/integration/account/delete-account.test.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/tests/integration/account/delete-account.test.ts#L28) only passes because it mocks `adminClient` completely and asserts on the mocked call containing `payload` instead of verifying schema alignment.

2. **Hardcoded Narrative Placeholder on Paid Reports**
   * **File:** [trigger/offer-tasks.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/trigger/offer-tasks.ts#L89)
   * **Evidence:** In `generateFullReportSnapshot`, the persisted report's narrative is hardcoded: `narrative: "Modeled comparison snapshot."`.
   * **Impact:** Paid report runs do not call Gemini to synthesize actual comparison analysis, signals, or negotiation suggestions. This violates the primary value proposition of the paid Decision Pass as specified in the PRD §4 (Stage 6) and Technical Design.

---

## Important Gaps (Functional but Incomplete vs Spec/Blueprint)

1. **Skipped/Mocked-Out Enrichment Categories**
   * **File:** [lib/enrichment/production-provider.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/lib/enrichment/production-provider.ts#L52-L61)
   * **Evidence:** The categories `news_macro`, `quality_of_life`, `healthcare_access`, and `schools_family` return static mocked response: `payload: { status: "skipped", reason: "not_required_for_v1_snapshot" }, degraded: true, provider: "skipped"`.
   * **Impact:** Paid reports completely omit news sentiment, QoL indexes, healthcare access rankings, and school district details, despite these being part of the 10 locked v1 enrichment categories.

2. **Missing Company Name Resolution & Aliasing**
   * **File:** [lib/enrichment/company-slug.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/lib/enrichment/company-slug.ts)
   * **Evidence:** The slug normalizer does not query the `company_entities` table, nor does it support a `company-aliases.json` fallback to resolve common variants (e.g. `Meta` -> `meta`, `Facebook` -> `meta`), which is explicitly mandated in `ENRICHMENT_DATA.md` §11.

3. **Missing Scheduled & AI Trigger Tasks**
   * **Directory:** [trigger/](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/trigger/)
   * **Evidence:** The following tasks present in the `TRIGGER_TASKS.ts` blueprint are not implemented in the `trigger/` directory:
     * `refresh-company-scrapes` (weekly scraping cron job)
     * `generate-negotiation-script` (AI draft script worker)
     * `generate-ai-export` (AI comparison exporter)

4. **Synchronous Sequential Enrichment Loop instead of Parallel Fan-Out**
   * **File:** [trigger/offer-tasks.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/trigger/offer-tasks.ts#L46-L55)
   * **Evidence:** `runFullEnrichment` uses a sequential `for (const category of categories) { await provider.fetchCategory(...) }` loop instead of a parallel fan-out using `batch.triggerByTaskAndWait` as specified in the Trigger.dev design guidelines (`TRIGGER_TASKS.ts` line 272).
   * **Impact:** Slower report generation times and lack of isolated execution/retries per category.

5. **Waitlist and Waitlist Form is Dead Code**
   * **File:** [components/WaitlistForm.tsx](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/components/WaitlistForm.tsx) and [app/api/waitlist/route.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/app/api/waitlist/route.ts)
   * **Evidence:** The waitlist submission API and component are fully present but completely unreferenced and unreachable, as all user-facing landing page CTAs have been updated to point to the authentication route.

---

## Placeholders / Stubs Found

| File | Line | What it does | What spec requires instead |
|------|------|--------------|----------------------------|
| [trigger/offer-tasks.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/trigger/offer-tasks.ts#L89) | 89 | Returns hardcoded `"Modeled comparison snapshot."` | Paid narrative summary synthesized by Gemini using cost-of-living, tax, and benefits inputs |
| [lib/enrichment/production-provider.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/lib/enrichment/production-provider.ts#L52-L61) | 52-61 | Returns skip stub for QoL, schools, news, and healthcare | Real cache lookups or live API Ninjas / Walk Score fetches |

---

## Doc Drift

| Doc | Says X | Code says Y |
|-----|--------|-------------|
| [supabase/migrations/20260606181500_initial_schema.sql](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/supabase/migrations/20260606181500_initial_schema.sql#L119) | Default amount paid is 2900 cents ($29) | The product spec is locked at `$15` launch pricing. The default value should be 1500 cents. |
| [docs/implementation/schema/supabase-schema-migration.sql](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/schema/supabase-schema-migration.sql#L119) | Default amount paid is 1500 cents ($15) | The actual migration in `supabase/migrations/20260606181500_initial_schema.sql` line 119 still has `default 2900`. |
| [docs/implementation/ARCHITECTURE.md](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/ARCHITECTURE.md#L59) | Redirect authenticated login to `/dashboard` | The `/dashboard` route does not exist. `middleware.ts` redirects users to `/workspace` instead. |

---

## Task-by-Task Plan Compliance (Tasks 1–12)

| Task | Description | Status | Evidence |
|------|-------------|--------|----------|
| 1 | Test Harness | **PASS** | `vitest.config.ts`, `tests/unit/setup.ts` exist. Tests pass. |
| 2 | Offer Field Metadata | **PASS** | `normalizeOfferField` and `confirmOfferField` implement zero-vs-unknown correctly. |
| 3 | Entitlements | **PASS** | Active access windows, 10-report limits, and quota rules implemented. |
| 4 | Adjusted Value Engine | **PASS** | Deterministic math engine covers CA, NY, IL, NYC tax drag and COL. |
| 5 | Supabase boundaries | **PASS** | Server-role (admin) and user-scoped server client boundaries strictly enforced. |
| 6 | Workspace Actions | **PASS** | RLS CRUD queries check auth, enforce max 6 offers, and generate teaser. |
| 7 | Stripe Ledger | **PASS** | Signed webhook verification and idempotency ledger check implemented. |
| 8 | Ephemeral Parsing | **PASS** | Pasted text parsed via Gemini without raw text persistence. |
| 9 | Report Runs Lifecycle | **PASS** | Input version tracking and stale banner checks implemented. |
| 10 | Trigger Wrappers | **PARTIAL** | Core task structures exist, but full category fan-out and 3 tasks are missing; narrative is hardcoded. |
| 11 | Hard Deletion | **PARTIAL** | Cascades are set up, but account deletion route throws database column errors in production. |
| 12 | Verification Gate | **PASS** | Test suite, TS check, build, lint, and demo-math reconcile script exit 0. |

---

## Enrichment & Trigger Gap Analysis

### Unimplemented Blueprint Tasks
1. **`refresh-company-scrapes`**: Weekly scraping schedule for company metadata is entirely missing.
2. **`generate-negotiation-script`**: No worker exists to generate recruiter/hiring-manager draft negotiation emails.
3. **`generate-ai-export`**: Exporter task for summary briefs is missing.

### Architectural Gaps
* **Sequential Loop**: Enrichment executes sequentially in a single process rather than fanning out parallel tasks.
* **Skipped Categories**: `news_macro`, `quality_of_life`, `healthcare_access`, and `schools_family` return dummy statuses instead of executing real lookups.
* **Company Resolution**: The workspace does not resolve employer slugs to Glassdoor/Blind/Levels IDs via the `company_entities` table.

---

## Test Coverage Gaps

* **Audit Events Integration**: No integration test runs `deleteUserAccount` or audit event log actions against a real database connection. If a real database test had been executed, the `payload` vs `metadata` column mismatch would have been caught immediately.
* **AI Narrative Generation**: Since the narrative generation in `trigger/offer-tasks.ts` is a hardcoded string, there are no tests validating the AI synthesis step.
* **Stripe Webhook Amount**: Webhook checks for amount matching pricing ($15.00) are mocked.

---

## Recommended Fix Order

1. **Fix Account Deletion Column Mismatch (Critical)**
   * In [lib/account/delete-account.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/lib/account/delete-account.ts#L18) and [L33](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/lib/account/delete-account.ts#L33), replace `payload: {}` with `metadata: {}`.
   * In [tests/integration/account/delete-account.test.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/tests/integration/account/delete-account.test.ts#L28), update the mock parameter to expect `metadata` instead of `payload`.

2. **Hook Up Gemini AI Narrative Generation in Reports**
   * Replace the hardcoded narrative string in `generateFullReportSnapshot` in [trigger/offer-tasks.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/trigger/offer-tasks.ts#L89) with a call to Gemini. You can import or use a helper that calls `generateText` using `google/gemini-2.5-flash` or the configured model.

3. **Align Database Migration Default Price**
   * Create a new migration file (e.g. `20260606240000_fix_default_amount.sql`) that alters the default value of `amount_paid_cents` in the `decision_passes` table to `1500` to match the `$15` launch pricing.

4. **Implement Missing Trigger Tasks**
   * Write tasks for `refresh-company-scrapes`, `generate-negotiation-script`, and `generate-ai-export` under the `trigger/` directory following the blueprint in `docs/implementation/TRIGGER_TASKS.ts`.
