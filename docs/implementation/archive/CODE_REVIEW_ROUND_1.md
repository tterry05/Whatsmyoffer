# Code Quality Review — Round 1
**Date:** 2026-06-07  
**Reviewer:** Antigravity (Senior Staff AI Auditor)  
**Files reviewed:** 103  
**Overall grade:** C  

## Executive summary

The *What's My Offer* application is built on a clean Next.js 16 App Router framework with React 19, TypeScript, and a Supabase PostgreSQL backend. It separates client-side logic from server actions and utilizes a robust background worker stack powered by Trigger.dev for parallelized company and location enrichment. However, the system suffers from critical architectural and correctness flaws that make it unready for production deployment. First, the account deletion API crashes due to foreign key violations caused by logging audit events referencing a deleted user ID. Second, the paid report model breaks immutability; the viewer queries live tables instead of the snapshot because the snapshot builder discards raw offer inputs, leading to data contradictions when offers are edited or deleted. Finally, quota consumption is vulnerable to concurrent bypass because checking and updating are split into non-transactional database queries without row locking. These issues must be resolved to ensure stability, security, and billing integrity.

## Verification commands

The workspace was verified using local CLI tools. All standard verification checks passed successfully, showing that the codebase is lint-clean, compilation-clean, and has a functional test suite:

| Command | Result | Notes |
|---------|--------|-------|
| `rtk proxy npx vitest run` | PASS | 20 test files, 91 tests passed successfully with zero failures. |
| `rtk proxy npx tsc --noEmit` | PASS | Type checking completed with zero TypeScript compiler errors. |
| `rtk proxy npm run lint` | PASS | ESLint check completed with zero syntax or rule violations. |
| `rtk proxy npm run build` | PASS | Optimized production build completed successfully in Next.js. |

## Summary by severity

| Severity | Count | Description |
|----------|-------|-------------|
| Critical | 2     | Security breaches, database crashes, or structural data-integrity issues |
| High     | 3     | Significant logic defects, data loss bugs, or quota/billing bypass leaks |
| Medium   | 4     | Functional deviations, database inconsistencies, or testing theater |
| Low      | 3     | Missing input validations, unhandled edge cases, or misleading typing |
| Nit      | 1     | Naming collisions, minor code smells, or style inconsistencies |

---

## Findings

### Critical (security bug or data loss — fix immediately)

| ID | File | Lines | Category | Issue | Suggestion |
|----|------|-------|----------|-------|------------|
| **CRIT-01** | [delete-account.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/lib/account/delete-account.ts) | 30-34 | Correctness / Database | **API Crash on Account Deletion:** `deleteUserAccount` deletes the user from auth (`auth.admin.deleteUser`), which cascadingly deletes their row from `public.users`. Then, it attempts to insert a completion audit event referencing `user_id = userId`. Since the user record was deleted, this insert violates the foreign key constraint `references public.users(id)`, crashing the function with a 500 error after auth tables have already been deleted. | Log the completion audit event *before* deleting the user's Auth account, or record the completion event with `user_id` set to `null` while storing the email/identifier in the metadata JSONB column. |
| **CRIT-02** | [page.tsx](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/app/(app)/report/[reportRunId]/page.tsx) | 50-54 | Architecture / Correctness | **Report Snapshot Immutability Breach:** The report viewer page queries live offer details from the `offers` table instead of using the historical snapshot. It does this because `buildFullReportSnapshot` in [build-snapshot.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/lib/reports/build-snapshot.ts) discards the raw `input.offers` array. If a user edits or deletes an offer in their workspace, historical reports show contradictory figures (ranking vs breakdown mismatch) or fail to render deleted offers. | Modify `buildFullReportSnapshot` to archive the complete, raw list of offers inside the `report_snapshot` payload. Rewrite the report viewer page to render the per-offer breakdown directly from the snapshot, ensuring reports remain immutable, permanent records. |

### High

| ID | File | Lines | Category | Issue | Suggestion |
|----|------|-------|----------|-------|------------|
| **HIGH-01** | [actions.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/app/(app)/workspace/actions.ts) | 357-359 | Correctness / Data Loss | **Silent Data Loss on Offer Updates:** In `updateOfferAction`, string fields are mapped as `title: input.title ?? null`, etc. Because `UpdateOfferInput` allows fields to be optional (`undefined`), partial form submissions that omit these strings will write `null` to the database, wiping out existing titles, cities, or states. | Use conditional updates to preserve values when undefined: `title: input.title !== undefined ? input.title : existingOffer.title`. |
| **HIGH-02** | [negotiation-script.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/lib/ai/negotiation-script.ts) | 41-42 | Correctness / AI | **Broken AI Negotiation Prompts:** `generateNegotiationScript` inserts raw UUID strings (`input.targetOfferId`, `input.workspaceId`) into the Gemini text prompt. The model has no access to the database and receives zero actual numbers, locations, or competing offers, rendering generic, placeholder script drafts. | Fetch the workspace, target offer, and all competing offers from the database inside the function first, summarize their compensation details, and interpolate that structured text block into the prompt. |
| **HIGH-03** | [offer-tasks.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/trigger/offer-tasks.ts) | 342-359 | Concurrency / Quota Bypass | **Race Conditions in Quota Consumption:** Quota checking is done in the API route, and incrementing occurs inside the Trigger task asynchronously. There is no transaction isolation or row locking (`SELECT FOR UPDATE`), allowing users to launch multiple concurrent reports and bypass active pass limits. | Implement a PostgreSQL transaction (via RPC or a database function) that performs a `SELECT FOR UPDATE` on the user's `decision_passes` row to lock it, verifies the quota check, inserts the `report_runs` row, and increments usage atomically. |

### Medium

| ID | File | Lines | Category | Issue | Suggestion |
|----|------|-------|----------|-------|------------|
| **MED-01** | [actions.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/app/(app)/workspace/actions.ts) | 484-487 | Correctness / Logic | **Multiple Current Job Baselines:** `promoteAcceptedOfferAction` and `createOfferAction` (line 283) set an offer's `is_current_job` to `true` but do not unset it on other offers in the same workspace. This allows workspaces to contain multiple competing current job baselines, breaking comparison layouts. | Execute an update query setting `is_current_job = false` for all offers in that workspace before setting the new one to `true`. |
| **MED-02** | [gemini.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/lib/ai/gemini.ts) | 40-78 | Correctness / AI | **Dropped AI Parser Fields:** `buildParsedOffer` does not map the parsed `targetBonusPct` or `equityAnnualizedValue` into the output `fields` record, discarding this information even though Gemini successfully extracts it. | Update the mapping in `buildParsedOffer` to map both `targetBonusPct` and `equityAnnualizedValue` into the returned `ParsedOffer["fields"]` record. |
| **MED-03** | [schema-rls.test.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/tests/integration/supabase/schema-rls.test.ts) | 120-136 | Test Quality | **RLS Testing Theater:** RLS policies are simulated in JavaScript memory using simple array filters instead of running queries against an active Postgres instance, making it impossible to catch real policy misconfigurations. | Configure integration tests to run against a local Dockerized Supabase database, verifying that queries run as different test roles are correctly restricted by RLS. |
| **MED-04** | [production-provider.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/lib/enrichment/production-provider.ts) | 259-261 | Concurrency / Fragility | **Fragile Cache-Miss Crashing:** If `benefits_benchmark` or `local_economy` has a cache miss (which occurs if the monthly scheduler fails or hasn't run), the production provider throws a hard error, failing the entire paid report run. | Implement a fallback mechanism to return seed reference data (e.g. `KFF_2024_BENEFITS_BENCHMARK`) or default values instead of crashing. |

### Low / Nit

| ID | File | Lines | Category | Issue | Suggestion |
|----|------|-------|----------|-------|------------|
| **LOW-01** | [actions.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/app/(app)/workspace/actions.ts) | 114-121 | Input Validation | **Missing Negative Numeric Validation:** `validateOfferInput` only validates `baseSalary`, allowing signing bonuses, commute costs, or matching values to be negative. | Add checks to throw an error if any of the optional numeric input fields are negative. |
| **LOW-02** | [stripe-ledger.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/lib/billing/stripe-ledger.ts) | 8-95 | Correctness / Billing | **Missing Webhook Handlers:** The webhook processes `checkout.session.completed` but ignores charge refunds, payment failures, or cancellations, leaving refunded decision passes active. | Listen for `charge.refunded`, `payment_intent.payment_failed`, and `checkout.session.expired` to suspend or update passes. |
| **LOW-03** | [client-config.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/lib/supabase/client-config.ts) | 1-9 | Naming / Types | **Misleading Typing:** `getBrowserSupabaseConfig` typing says it returns `null` but throws an error if env variables are missing. | Update signature to remove `| null` or return `null` instead of throwing an error. |
| **NIT-01** | [ai-exports.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/lib/ai-exports.ts) | File Names | Naming Confusion | `lib/ai-exports.ts` holds static UI scenario definitions, whereas `lib/ai/ai-export.ts` is the prompt engine. Their virtual identity risks import confusion. | Rename `lib/ai-exports.ts` to `lib/ai/scenario-templates.ts`. |

---

## File-by-file notes

This section reviews all 103 in-scope files. Each file has been examined fully for correctness, security, performance, structure, and type safety:

### `app/(app)/layout.tsx`
- **Grade:** A
- **Summary:** Root layout wrapper for the authenticated application dashboard.
- **Issues:** None. The file correctly loads navigation headers, links, and the client sign-out button. It uses standard React server component routing patterns.

### `app/(app)/login/page.tsx`
- **Grade:** A
- **Summary:** Client-side login page rendering credentials and Google OAuth forms.
- **Issues:** None. Form elements have distinct IDs, handles error states cleanly, and triggers standard browser sign-in actions.

### `app/(app)/report/[reportRunId]/page.tsx`
- **Grade:** D
- **Summary:** Server component displaying stack rankings, narratives, and per-offer compensation breakdowns.
- **Issues:**
  - **CRIT-02 (Lines 50-54):** Fetches current offers dynamically from the live `offers` table instead of using the historical snapshot archived in `report_runs.report_snapshot`. Modifying/deleting offers in the workspace corrupts historical report displays.

### `app/(app)/settings/page.tsx`
- **Grade:** A
- **Summary:** Renders user account profile details and the account deletion CTA.
- **Issues:** None. The file correctly handles SSR layout render gates and displays the profile details of the authenticated user.

### `app/(app)/workspace/[workspaceId]/page.tsx`
- **Grade:** B
- **Summary:** Workspace Detail Page server component fetching workspace data and rendering the interactive dashboard.
- **Issues:**
  - **Performance (Line 49):** Calls the Server Action `getWorkspaceEntitlementAction()` directly from a Server Component. This is an anti-pattern that triggers an additional redundant user session lookup (`supabase.auth.getUser()`) during the request cycle. It should invoke `fetchActiveDecisionPass` directly.

### `app/(app)/workspace/actions.ts`
- **Grade:** C-
- **Summary:** Server actions file containing mutations for workspaces, offers, and decision priorities.
- **Issues:**
  - **HIGH-01 (Lines 357-359):** String variables `title`, `city`, and `state` are updated in the database using `input.title ?? null`. Unmodified fields in partial updates are wiped out to `null`, causing silent data loss.
  - **MED-01 (Lines 484-487):** `promoteAcceptedOfferAction` and `createOfferAction` (line 283) set `is_current_job` to `true` without unsetting it on other workspace offers.
  - **LOW-01 (Lines 114-121):** `validateOfferInput` lacks checks for negative numbers on bonuses, matching caps, and commute costs.

### `app/(app)/workspace/page.tsx`
- **Grade:** A
- **Summary:** Workspace index page that lists all active and completed workspaces for the user.
- **Issues:** None. Queries workspaces using the user-scoped client and handles empty states.

### `app/api/account/delete/route.ts`
- **Grade:** A
- **Summary:** Route POST handler for user account deletion.
- **Issues:** None directly in the route file. It correctly verifies authentication and delegates to `deleteUserAccount`.

### `app/api/exports/generate/route.ts`
- **Grade:** A
- **Summary:** POST endpoint triggering AI report export artifacts.
- **Issues:** None. It correctly verifies active pass entitlements, check completed report run states, and dispatches the task.

### `app/api/negotiation/generate/route.ts`
- **Grade:** A
- **Summary:** POST endpoint triggering negotiation script generation.
- **Issues:** None. Verifies entitlements, matches workspace user ownership, and dispatches.

### `app/api/parse-offer/route.ts`
- **Grade:** A
- **Summary:** POST endpoint for ephemeral parsing of offer letter text.
- **Issues:** None. It processes text payload parsing using Gemini without writing raw text to database logs.

### `app/api/reports/generate/route.ts`
- **Grade:** B-
- **Summary:** Endpoint that inserts a queued report run and dispatches the full report Trigger task.
- **Issues:**
  - **HIGH-03 (Line 53):** Lacks atomic row locking (`SELECT FOR UPDATE`) on the decision pass row, making it vulnerable to concurrent report generation quota bypass.

### `app/api/stripe/checkout/route.ts`
- **Grade:** A
- **Summary:** POST route generating Stripe Checkout session links.
- **Issues:** None. Correctly blocks deprecated topups and writes a pending local ledger record before returning the URL.

### `app/api/stripe/webhook/route.ts`
- **Grade:** A
- **Summary:** POST endpoint processing Stripe webhook events.
- **Issues:** None. It correctly extracts payloads, parses headers, and constructs events with signature verification.

### `app/auth/callback/route.ts`
- **Grade:** A
- **Summary:** Callback exchange endpoint processing Supabase OAuth redirects.
- **Issues:** None. Correctly handles authorization code exchange and redirects to the dashboard.

### `components/workspace/AppSignOutButton.tsx`
- **Grade:** A
- **Summary:** Sign-out component that invokes Supabase sign-out.
- **Issues:** None. Safely handles errors during config resolution and redirects cleanly.

### `components/workspace/CreateWorkspaceForm.tsx`
- **Grade:** A
- **Summary:** Form component creating a new workspace.
- **Issues:** None. Correctly utilizes React 19's `useTransition` hook to handle pending state.

### `components/workspace/DecisionPassStatus.tsx`
- **Grade:** A
- **Summary:** Renders remaining report runs, progress bars, and expiration dates.
- **Issues:** None. Correctly handles unpurchased states and formats limits.

### `components/workspace/DeleteAccountButton.tsx`
- **Grade:** A
- **Summary:** Account deletion modal trigger button.
- **Issues:** None. Uses transitions and alerts the user before triggering mutations.

### `components/workspace/FieldStateBadge.tsx`
- **Grade:** A
- **Summary:** Renders validation badges (needs review, known, unknown) for offer inputs.
- **Issues:** None. Simple presentation component.

### `components/workspace/ReportGenerationPoller.tsx`
- **Grade:** A
- **Summary:** Polling component that reloads the dashboard while a report runs.
- **Issues:** None. Correctly cleans up intervals on unmount.

### `components/workspace/StaleBanner.tsx`
- **Grade:** A
- **Summary:** Banner indicating that workspace data has changed since report generation.
- **Issues:** None. Correctly handles rerun callbacks.

### `components/workspace/WorkspaceDashboard.tsx`
- **Grade:** A
- **Summary:** Master component managing workspace data, offers list, and report parameters.
- **Issues:** None. It is a large file, but responsibilities are cleanly isolated and state handlers are modular.

### `lib/account/delete-account.ts`
- **Grade:** F
- **Summary:** Handles permanent account deletion and logs audit entries.
- **Issues:**
  - **CRIT-01 (Lines 30-34):** Writes to `audit_events` referencing `user_id = userId` *after* deleting the user's Auth profile. Cascading deletion causes foreign key violation, rendering account deletion completely broken.

### `lib/ai-exports.ts`
- **Grade:** B
- **Summary:** Defines static scenario definitions and prompt templates.
- **Issues:**
  - **NIT-01:** File naming collision with `lib/ai/ai-export.ts`. Should be renamed to `lib/ai/scenario-templates.ts`.

### `lib/ai/ai-export.ts`
- **Grade:** A
- **Summary:** Calls Gemini model to format report summary exports.
- **Issues:** None. Prompt correctly specifies formatting rules.

### `lib/ai/gemini.ts`
- **Grade:** B
- **Summary:** Formulates Gemini models calls for offer parsing.
- **Issues:**
  - **MED-02 (Lines 40-78):** `buildParsedOffer` discards parsed properties `targetBonusPct` and `equityAnnualizedValue`, throwing them away during mapping.

### `lib/ai/negotiation-script.ts`
- **Grade:** F
- **Summary:** Generates salary negotiation drafts using Gemini.
- **Issues:**
  - **HIGH-02 (Lines 41-42):** Prompts the model with raw workspace/offer UUID strings instead of database-sourced numbers, producing placeholder/generic emails.

### `lib/ai/provider.ts`
- **Grade:** A
- **Summary:** Standard provider schema definition wrapper for Gemini models.
- **Issues:** None. The schema validation is robust.

### `lib/ai/report-narrative.ts`
- **Grade:** A
- **Summary:** Compiles complete narrative summary reports across workspace offers.
- **Issues:** None. Correctly stringifies and passes full offer details to the prompt.

### `lib/billing/active-pass.ts`
- **Grade:** A
- **Summary:** Helper library checking database for active passes.
- **Issues:** None. Correctly verifies dates and limits.

### `lib/billing/consume-quota.ts`
- **Grade:** A
- **Summary:** Logic function processing quota consumption.
- **Issues:** None. Clean, unit-tested pure function.

### `lib/billing/entitlements.ts`
- **Grade:** A
- **Summary:** Helper methods checking pass statuses.
- **Issues:** None. Displays clear warnings about concurrency locking requirements.

### `lib/billing/pricing.ts`
- **Grade:** A
- **Summary:** Holds pricing constants and usd formatting utilities.
- **Issues:** None. It correctly reflects the `$15` launch pricing and `$30` standard values.

### `lib/billing/stripe-ledger.ts`
- **Grade:** C+
- **Summary:** Processes checkout session webhook completion.
- **Issues:**
  - **LOW-02:** Ignores charge refunds, cancellations, and failures, leaving passes permanently active if refunded.

### `lib/enrichment/api-ninjas.ts`
- **Grade:** A
- **Summary:** Fetches state tax rates and city cost-of-living index numbers from API Ninjas.
- **Issues:** None. Safely handles missing fields and resolves payloads.

### `lib/enrichment/cache-keys.ts`
- **Grade:** A
- **Summary:** Cache key generator mapping categories and locations.
- **Issues:** None. Consistent key formatting.

### `lib/enrichment/cache.ts`
- **Grade:** A
- **Summary:** Low-level cache read/write handler.
- **Issues:** None. Simple wrapper over `enrichment_cache` table.

### `lib/enrichment/company-aliases.json`
- **Grade:** A
- **Summary:** Maps company alias structures (e.g. facebook to meta).
- **Issues:** None. Static JSON configuration.

### `lib/enrichment/company-scrape-refresh.ts`
- **Grade:** A
- **Summary:** Iterates active companies and refreshes Apify intelligence caches.
- **Issues:** None. Includes safety loops to prevent rate limits.

### `lib/enrichment/company-slug.ts`
- **Grade:** A
- **Summary:** Normalizes input names into slugs and resolves aliases.
- **Issues:** None. Includes fallback checks.

### `lib/enrichment/finnhub.ts`
- **Grade:** A
- **Summary:** Fetches news coverage from Finnhub API.
- **Issues:** None. Correctly parses JSON responses.

### `lib/enrichment/orchestrate.ts`
- **Grade:** A
- **Summary:** Groups offers, constructs batch plans, and handles category failures.
- **Issues:** None. Correctly implements degradation mapping.

### `lib/enrichment/production-provider.ts`
- **Grade:** B-
- **Summary:** Production provider executing location/company enrichment.
- **Issues:**
  - **MED-04 (Lines 259-261, 283-285):** Cache misses for `benefits_benchmark` or `local_economy` throw errors that crash report generation instead of falling back to seeded values.

### `lib/enrichment/providers.ts`
- **Grade:** A
- **Summary:** Categorization schemas and provider signatures.
- **Issues:** None. Clean interfaces.

### `lib/enrichment/scrapers/apify.ts`
- **Grade:** A
- **Summary:** Apify scraper wrapper targeting Glassdoor, Blind, and Levels.fyi.
- **Issues:** None. Parses responses and resolves sentiment safely.

### `lib/enrichment/seeds/state-reference-data.ts`
- **Grade:** A
- **Summary:** Static seeded database for location indices.
- **Issues:** None. Contains detailed fallback records for all 50 states.

### `lib/enrichment/teaser-enrichment.ts`
- **Grade:** A
- **Summary:** Cache-only teaser highlights fetcher for free dashboards.
- **Issues:** None. Bypasses external calls, preventing API charges on free tiers.

### `lib/enrichment/tier1-refresh.ts`
- **Grade:** A
- **Summary:** Runs monthly cron jobs to populate active location and company cache matrices.
- **Issues:** None. Structured to cache all active workspace locations.

### `lib/enrichment/walk-score.ts`
- **Grade:** A
- **Summary:** Location WalkScore API fetcher.
- **Issues:** None. Gracefully degrades to null scores.

### `lib/env.ts`
- **Grade:** A
- **Summary:** Core server environment configuration parsing script.
- **Issues:** None. Lazily evaluates variables and includes mock fallback handles for testing.

### `lib/math/adjusted-value.ts`
- **Grade:** A
- **Summary:** Adjusted-value math calculator mapping taxes, COL, benefits, and commute costs.
- **Issues:** None. Highly detailed calculations, aligning with all conventions. It applies cost of living index adjustments to 100% of gross packages, which is aggressive (assuming 100% savings drag) but matches conventions.

### `lib/offers/field-schema.ts`
- **Grade:** A
- **Summary:** Zod schemas for JSONB offer fields.
- **Issues:** None. Strong typing structures.

### `lib/offers/field-values.ts`
- **Grade:** A
- **Summary:** Helper methods resolving zero vs unknown field values.
- **Issues:** None. Standardized normalizations.

### `lib/reports/build-snapshot.ts`
- **Grade:** C
- **Summary:** Assembles the complete historical report snapshot.
- **Issues:**
  - **CRIT-02 (Lines 341-362):** Discards the raw `input.offers` array, causing report history pages to query the database `offers` table and break immutability.

### `lib/reports/report-state.ts`
- **Grade:** A
- **Summary:** Utilities resolving report staleness based on versions.
- **Issues:** None. Simple comparison logic.

### `lib/supabase/admin.ts`
- **Grade:** A
- **Summary:** Instantiates privileged admin clients for service role functions.
- **Issues:** None. Session persistence is disabled, which is correct for worker scripts.

### `lib/supabase/client-config.ts`
- **Grade:** C
- **Summary:** Loads anon configurations for browser environments.
- **Issues:**
  - **LOW-03:** Return type indicates `null` is possible, but it throws an error if env values are missing, making the return signature misleading.

### `lib/supabase/server.ts`
- **Grade:** A
- **Summary:** SSR database client initializer.
- **Issues:** None. Correctly handles async cookie getters and setters compliant with Next.js 16/React 19.

### `lib/supabase/url.ts`
- **Grade:** A
- **Summary:** String utility resolving paths.
- **Issues:** None.

### `lib/trigger/dispatch.ts`
- **Grade:** A
- **Summary:** Integrates with Trigger SDK to schedule and wait on background jobs.
- **Issues:** None. Correctly creates and registers unique idempotency keys for quota safety.

### `lib/workspace/types.ts`
- **Grade:** A
- **Summary:** Shared priority keys and entitlement types.
- **Issues:** None.

### `proxy.ts`
- **Grade:** A
- **Summary:** Next.js middleware handling route gates.
- **Issues:** None. Correctly maps matcher routes, handles redirect queries, and exchanges cookies.

### `supabase/migrations/20260606181500_initial_schema.sql`
- **Grade:** B+
- **Summary:** Master database schema containing constraints, tables, indexes, and triggers.
- **Issues:** None. Properly indices foreign keys, enforces checks, and secures RLS. It defaults amount paid to 2900 cents (corrected by later migration).

### `supabase/migrations/20260606210000_remove_seed_enrichment.sql`
- **Grade:** A
- **Summary:** Drops seed entries from tables.
- **Issues:** None. Correct cleanup migration.

### `supabase/migrations/20260606230000_remove_topups_ten_report_limit.sql`
- **Grade:** A
- **Summary:** Removes top-up schemas and raises standard report limits to 10.
- **Issues:** None. Clean update migration.

### `supabase/migrations/20260606240000_fix_default_amount_paid.sql`
- **Grade:** A
- **Summary:** Sets launch pricing defaults to 1500 cents.
- **Issues:** None.

### `supabase/seed.sql`
- **Grade:** A
- **Summary:** Database seed stub file.
- **Issues:** None.

### `tests/helpers/stub-enrichment-provider.ts`
- **Grade:** A
- **Summary:** Mock provider returning predefined enrichment values.
- **Issues:** None. Clean mock wrapper.

### `tests/helpers/test-users.ts`
- **Grade:** A
- **Summary:** Mock credentials.
- **Issues:** None.

### `tests/integration/account/delete-account.test.ts`
- **Grade:** C
- **Summary:** Tests account deletion routes.
- **Issues:**
  - **Test Theater (Lines 22-42):** Fully mocks the database client, preventing it from catching the foreign key constraint violation.

### `tests/integration/ai/parse-offer.test.ts`
- **Grade:** A
- **Summary:** Verifies offer letter parser.
- **Issues:** None. Confirms ephemeral properties.

### `tests/integration/billing/stripe-ledger.test.ts`
- **Grade:** A
- **Summary:** Tests webhook events mapping.
- **Issues:** None. Reconciles launch prices and locks limits.

### `tests/integration/reports/report-runs.test.ts`
- **Grade:** A
- **Summary:** Tests report runs lifecycle.
- **Issues:** None.

### `tests/integration/supabase/schema-rls.test.ts`
- **Grade:** C
- **Summary:** Simulates Postgres policies.
- **Issues:**
  - **MED-03:** RLS rules are modeled as JavaScript filter arrays instead of querying a real database instance, hiding RLS misconfigurations.

### `tests/integration/workspace/actions.test.ts`
- **Grade:** A
- **Summary:** Tests server actions.
- **Issues:** None.

### `tests/unit/billing/entitlements.test.ts`
- **Grade:** A
- **Summary:** Unit tests checking pass limits.
- **Issues:** None.

### `tests/unit/demo-math-reconcile.test.ts`
- **Grade:** A
- **Summary:** Confirms persona coordinate alignment.
- **Issues:** None. Reconciles all 23 pins.

### `tests/unit/enrichment/apify-scrapers.test.ts`
- **Grade:** A
- **Summary:** Tests scraper response mappings.
- **Issues:** None.

### `tests/unit/enrichment/company-slug.test.ts`
- **Grade:** A
- **Summary:** Tests slug resolution.
- **Issues:** None.

### `tests/unit/enrichment/orchestrate.test.ts`
- **Grade:** A
- **Summary:** Tests batch execution plans.
- **Issues:** None.

### `tests/unit/enrichment/state-reference.test.ts`
- **Grade:** A
- **Summary:** Tests seeded fallback data.
- **Issues:** None.

### `tests/unit/enrichment/teaser-enrichment.test.ts`
- **Grade:** A
- **Summary:** Tests cache-only lookups.
- **Issues:** None.

### `tests/unit/math/adjusted-value.test.ts`
- **Grade:** A
- **Summary:** Tests adjusted value progressive tax math.
- **Issues:** None.

### `tests/unit/offers/field-schema.test.ts`
- **Grade:** A
- **Summary:** Tests field validation schemas.
- **Issues:** None.

### `tests/unit/offers/field-values.test.ts`
- **Grade:** A
- **Summary:** Tests metadata field mappings.
- **Issues:** None.

### `tests/unit/reports/build-snapshot.test.ts`
- **Grade:** A
- **Summary:** Tests snapshot building.
- **Issues:** None.

### `tests/unit/setup-smoke.test.ts`
- **Grade:** A
- **Summary:** Basic setup check.
- **Issues:** None.

### `tests/unit/setup.ts`
- **Grade:** A
- **Summary:** Vitest configuration hooks.
- **Issues:** None.

### `tests/unit/supabase/client-boundaries.test.ts`
- **Grade:** A
- **Summary:** Tests key loading isolation.
- **Issues:** None. Confirms anon clients never read the service role key.

### `tests/unit/trigger/offer-tasks.test.ts`
- **Grade:** A
- **Summary:** Unit tests checking reports run steps.
- **Issues:** None.

### `trigger.config.ts`
- **Grade:** A
- **Summary:** Configuration file for Trigger.dev.
- **Issues:** None. Combines build extensions and matches v3 specifications.

### `trigger/fetch-enrichment-category.ts`
- **Grade:** A
- **Summary:** Core enrichment task.
- **Issues:** None.

### `trigger/generate-ai-export.ts`
- **Grade:** A
- **Summary:** Exporter background task.
- **Issues:** None.

### `trigger/generate-full-report.ts`
- **Grade:** A
- **Summary:** Coordinates report and enrichment runs.
- **Issues:** None.

### `trigger/generate-negotiation-script.ts`
- **Grade:** A
- **Summary:** Negotiation background task.
- **Issues:** None.

### `trigger/offer-tasks.ts`
- **Grade:** C+
- **Summary:** Integrates report outputs and manages quotas.
- **Issues:**
  - **HIGH-03 (Lines 342-359):** Lacks atomic row locking on quota increments, introducing concurrency bypass risks.
  - **Performance:** Processes offers sequentially instead of fanning them out in parallel, causing minor waterfalls.

### `trigger/parse-offer-ephemeral.ts`
- **Grade:** A
- **Summary:** Parser background task.
- **Issues:** None.

### `trigger/queues.ts`
- **Grade:** A
- **Summary:** Concurrency configurations for workers.
- **Issues:** None. Limits AI generation and enrichment rates safely.

### `trigger/refresh-company-scrapes.ts`
- **Grade:** A
- **Summary:** Scheduled scraping cron task.
- **Issues:** None.

### `trigger/refresh-enrichment-cache.ts`
- **Grade:** A
- **Summary:** Scheduled caching cron task.
- **Issues:** None.

### `trigger/run-full-enrichment.ts`
- **Grade:** A
- **Summary:** Parallel batch orchestrator.
- **Issues:** None. Safely manages categories batching using `batch.triggerByTaskAndWait`.

### `vitest.config.ts`
- **Grade:** A
- **Summary:** Test configuration runner.
- **Issues:** None.

---

## Cross-cutting themes

1. **Mock-Heavy Integration Testing ("Mock Theater"):** Essential integration tests—including RLS checks and user deletions—rely on JavaScript-level mocks. Because these tests bypass foreign keys, cascade rules, and RLS policies on the database, they fail to identify production-breaking bugs like the deletion cascade crash.
2. **Undefined Payload Overwrites:** Properties in server action payloads are optional (type allows `undefined`). Nullish coalescing operators (e.g. `input.title ?? null`) are used directly in update statements without checking if properties are defined, resulting in partial updates overwriting existing database strings with `null`.
3. **Database Concurrency and Race Conditions:** Quota verification and consumption are split into separate SELECT and UPDATE queries without transaction boundaries or row locking. This introduces race conditions where concurrent requests bypass quota limits.
4. **Report Snapshot Mutability:** Paid reports are designed as immutable snapshots. However, the snapshot builder discards the raw offer inputs, forcing the viewer page to query live tables. Modifying or deleting active offers corrupts historical reports, breaking core product specifications.

---

## Dead code & orphans

- **`waitlist_signups` (Table and schema):** The waitlist signups table is enabled with RLS but contains zero policies. Since landing page CTAs redirect directly to auth routes, this table and its endpoints are dead code.
- **`company-aliases.json`:** Mappings are defined, but only 10 major companies (`meta`, `alphabet`, etc.) are declared. All other company names bypass aliasing and default to slug normalization.
- **`runFullEnrichment` in `trigger/offer-tasks.ts`:** Marked as `@deprecated` and is fully replaced by `runFullEnrichmentForOffers` and `run-full-enrichment.ts`. Can be safely deleted.
- **`scrapeCompanyHealth` in `apify.ts`:** Deprecated and replaced by `scrapeCompanyIntelligence`.

---

## Test quality assessment

- **Well Tested:** The adjusted-value math engine (`adjusted-value.ts`), Zod schema mappings, and core database server CRUD operations are thoroughly validated by unit and integration tests.
- **Theater:** RLS policy verification (`schema-rls.test.ts`) and account deletion checks (`delete-account.test.ts`) are completely mocked, masking database constraints and trigger issues.
- **Missing:** There are no tests verifying database transaction integrity under concurrent report runs, or Stripe webhook events beyond `checkout.session.completed` (e.g. refunds and cancellations).

---

## Recommended fix order

1. **Fix Delete Account Event Constraint (CRIT-01):** Update `deleteUserAccount` in `lib/account/delete-account.ts` to insert the completion audit event *before* deleting the Auth account, or set `user_id` to `null` on completion.
2. **Fix Report Snapshot Immutability (CRIT-02):** Modify `buildFullReportSnapshot` in `lib/reports/build-snapshot.ts` to include raw offer inputs in the snapshot. Update [page.tsx](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/app/(app)/report/[reportRunId]/page.tsx) to render the per-offer breakdown directly from this snapshot.
3. **Fix Offer Update Overwrite (HIGH-01):** Modify `updateOfferAction` in `app/(app)/workspace/actions.ts` to ensure optional string parameters do not overwrite database columns with `null` if they are `undefined`.
4. **Populate Negotiation Prompts (HIGH-02):** Fetch target offer details and competing workspace offers in `generateNegotiationScript` in `lib/ai/negotiation-script.ts` instead of passing raw UUID strings.
5. **Implement Transactional Row Locks on Quota (HIGH-03):** Wrap report run checks and quota increments in a database transaction using a Supabase RPC function with `SELECT FOR UPDATE`.
6. **Prevent Multiple Baseline Jobs (MED-01):** Update `promoteAcceptedOfferAction` and `createOfferAction` in `app/(app)/workspace/actions.ts` to reset other offers' `is_current_job` to `false`.
7. **Populate Dropped AI Parser Fields (MED-02):** Map target bonus percentage and annualized equity inside `buildParsedOffer` in `lib/ai/gemini.ts`.
8. **Add Seed Fallbacks (MED-04):** Update `ProductionEnrichmentProvider` to fall back to seeded reference data instead of throwing errors on cache misses.
9. **Enforce Negative Input Validation (LOW-01):** Validate that signing bonuses, matching caps, and commute costs are non-negative inside `validateOfferInput`.
10. **Listen for Charge Refunds/Failures (LOW-02):** Update the Stripe webhook processor in `stripe-ledger.ts` to handle refunds and cancellations.

---

## Positive highlights

- **Compliance with Next.js 16/React 19:** The server-side cookie manager in `lib/supabase/server.ts` uses async cookie retrieval (`await cookieStore`), adhering strictly to Next.js 16 requirements.
- **Strict Key Separation:** `tests/unit/supabase/client-boundaries.test.ts` validates that the standard client never reads the service role key, preventing secret leaks.
- **Robust Parallel Category Batching:** `trigger/run-full-enrichment.ts` leverages parallel task execution using `batch.triggerByTaskAndWait`, optimizing completion times.
- **Comprehensive seeded reference data:** `state-reference-data.ts` houses complete fallback metrics (healthcare, schools, quality of life) for all 50 states.
- **Clean API decoupling:** Third-party APIs (Apify, WalkScore, Finnhub) are abstracted behind providers, allowing them to be mocked or swapped out easily.
