# What's My Offer (WMO) — Architectural & Implementation Audit
**Date:** 2026-06-06  
**Auditor:** Independent Senior Architect  
**Status:** Review Complete — **remediated 2026-06-06** in `docs/implementation/`

---

## Verdict (original)
**NOT READY** — The database schema's RLS policies block necessary user mutations (like inserting checkout sessions or report runs) under the mandated user-scoped client, the Trigger.dev blueprint contains invalid Vercel AI SDK syntax and outdated package imports, and the company sentiment scraping architecture lacks a fallback mechanism for private or small firms, which will cause hard-fails on paid reports.

## Remediation summary

| Finding | Fix location |
|---------|----------------|
| RLS INSERT on checkouts/report runs | `schema/supabase-schema-migration.sql` |
| AI SDK `generateObject` | `TRIGGER_TASKS.ts` |
| Company sentiment hard-fail | `ENRICHMENT_DATA.md` §11, `TRIGGER_TASKS.ts` tier logic |
| Users UPDATE/DELETE | Schema: select-only for authenticated |
| Apify ID resolution | `company_entities` table + ENRICHMENT_DATA §11 |
| Migration task | Plan Task 5 Step 0 |
| Tax cache TTL | ENRICHMENT_DATA §11 → 365 days |
| Top-up pricing | PRD, ARCHITECTURE → $9 / 3 runs |

---

## Critical (must fix before implementation)
- **RLS Policy Blocks on Checkouts & Report Runs:** In [`supabase-schema-migration.sql`](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/schema/supabase-schema-migration.sql#L318-L384) (grants on [L388-L398](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/schema/supabase-schema-migration.sql#L388-L398)), there are no `INSERT` or `UPDATE` policies or grants for the `authenticated` role on the `stripe_checkout_sessions` or `report_runs` tables. Under the mandated user-scoped mutation flow, server actions will immediately throw RLS errors.
- **Broken Vercel AI SDK Syntax in Trigger blueprint:** In [`TRIGGER_TASKS.ts`](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/TRIGGER_TASKS.ts#L12) and [`L157-L170`](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/TRIGGER_TASKS.ts#L157-L170), the `parseOfferEphemeral` task imports `generateText` from `ai` but passes `output` options belonging to `generateObject`. This code is syntactically invalid, will fail typescript compilation, and will crash at runtime.
- **Company Sentiment Hard-Fail for Private/Small Firms:** In [`ENRICHMENT_DATA.md`](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/ENRICHMENT_DATA.md#L471-L477), the `company_health` category is locked as a "hard-fail" for report runs if no Glassdoor/Blind sentiment summary is found. Since small companies and startups have no records on these platforms, any user holding an offer from such a firm will experience a hard-fail report run, blocking their checkout.

---

## Important (should fix)
- **Security Vulnerability on Users Table:** In [`supabase-schema-migration.sql`](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/schema/supabase-schema-migration.sql#L331-L335), authenticated users are granted `UPDATE` and `DELETE` access on `public.users`. Users can bypass the hard-deletion logic (leaving orphaned Auth users) and directly modify sensitive billing fields like `stripe_customer_id`.
- **Under-specified Apify Scraper Resolution:** In [`ENRICHMENT_DATA.md`](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/ENRICHMENT_DATA.md#L491-L498), company resolution only describes mapping name string to lowercase slug. However, Apify scrapers require site-specific Glassdoor/Blind URLs/IDs, which cannot be programmatically derived from a raw slug without a search lookup step.
- **Missing Database Migration Task in Plan:** In [`2026-06-06-whats-my-offer-plan.md`](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/plans/2026-06-06-whats-my-offer-plan.md), the 12-task plan goes from test setup straight to helper file creation and database integration writes without a step to run migrations or configure a local DB.

---

## Minor / nice-to-have
- **Inefficient Cache TTL for Tax Data:** In [`ENRICHMENT_DATA.md`](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/ENRICHMENT_DATA.md#L486), the API Ninjas tax lookup is cached for only 24 hours. Since tax brackets change annually, this is an unnecessary waste of API request quota.
- **Under-specified Top-up Pricing:** In [`PRD.md`](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/PRD.md#L92), top-up mechanics are mentioned, but pricing and quota quantities are completely undefined, making Stripe checkout sessions for top-ups un-implementable.

---

## Contradictions found

| File A | File B | Issue |
|--------|--------|-------|
| [`supabase-schema-migration.sql`](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/schema/supabase-schema-migration.sql) | [`TECHNICAL_DESIGN.md`](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/TECHNICAL_DESIGN.md) | The SQL schema lacks `INSERT` policies/grants for users on `stripe_checkout_sessions` and `report_runs`, making the mandated user-scoped mutation flow impossible without crashes. |
| [`supabase-schema-migration.sql`](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/schema/supabase-schema-migration.sql) | [`2026-06-06-whats-my-offer-plan.md`](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/plans/2026-06-06-whats-my-offer-plan.md) (Task 11) | The SQL schema allows authenticated users to directly `DELETE` their own profile, bypassing the server-mediated hard-deletion API route and leaving orphaned auth records. |
| [`whats-my-offer-design.md`](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/specs/2026-06-06-whats-my-offer-design.md) | [`ENRICHMENT_DATA.md`](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/ENRICHMENT_DATA.md) | The design says company sentiment is required or report fails, which contradicts the product goal of supporting all professional offers (since startups/small companies will have zero sentiment data). |
| [`ENRICHMENT_DATA.md`](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/ENRICHMENT_DATA.md) §3 | [`ENRICHMENT_DATA.md`](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/ENRICHMENT_DATA.md) §11 | Section 3 lists Google Maps and Google Geocoding as Tier 3 live APIs for walk/transit and commute, but Section 11's locked provider table excludes Google Geocoding/Maps from the final registry. |

---

## Locked decisions  challenges (if any)

| Decision | Accept / Reject | Reason |
|----------|-----------------|--------|
| **$29 Decision Pass (90 days, 5 paid reports, top-ups)** | **Accept** | Reasonable decision window and monetization structure. *Challenge:* Top-up volume and pricing are undefined. |
| **Server-mediated user mutations under RLS** | **Reject** | The RLS schema is missing `insert` policies for checkouts and report runs, blocking implementation. RLS must be updated first. |
| **Users never SELECT enrichment_cache** | **Accept** | Excellent boundary for protecting API keys, licensing limits, and internal calculations. |
| **No persistence of raw offer files or text** | **Accept** | Minimizes privacy liabilities, GDPR issues, and storage overhead. |
| **Apify for company sentiment instead of Gemini** | **Accept** | Scrapers are needed to retrieve structured levels/sentiment figures. *Challenge:* The hard-fail requirement on sentiment misses must be removed for small firms. |
| **No Playwright/E2E in MVP** | **Reject** | High-risk exclusion. Polling on Trigger.dev async runs and checking out with Stripe are integration-heavy paths that need minimal E2E verification. |
| **Failed report runs do not consume quota** | **Accept** | Fair to the user and avoids penalizing them for external API failures. |

---

## Missing from docs
1. **Stripe webhook signature secret generation/local verification:** The testing setup doesn't document how stripe-cli webhook secret signing is handled in tests.
2. **Company metadata lookup database table:** How are Glassdoor/Blind search results mapped to company names programmatically on cache miss?
3. **Geocoding coordinates caching:** If the user provides a home and office address, does the geocoding/commute distance get cached to save Google Maps credits?

---

## What looks strong
1. **Clear Math Definition:** The `adjusted = gross + tax + COL + benefits + flexCommute` formula is consistently documented across all guidelines and has validation scripts.
2. **Hybrid Storage Model:** Combining relational columns for querying and versioned JSONB for flexible snapshots is a pragmatic design choice for a product with diverse and changing document inputs.
3. **Trigger.dev Architecture:** The fan-out/fan-in and orchestrator patterns for enrichment tasks are well-designed and leverage Trigger.dev's strength in handling rate limits and API retries.
