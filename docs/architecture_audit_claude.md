# What's My Offer — Architecture Audit
**Reviewer:** Independent Senior Architect (no prior session context)
**Date:** 2026-06-06
**Scope:** Full doc set pre-implementation review
**Docs reviewed:** START_HERE.md, specs/2026-06-06-whats-my-offer-design.md, PRD.md, ARCHITECTURE.md, CONVENTIONS.md, TECHNICAL_DESIGN.md, ENRICHMENT_DATA.md, TESTING_FRAMEWORK.md, SKILLS.md, plans/2026-06-06-whats-my-offer-plan.md, schema/supabase-schema-migration.sql, TRIGGER_TASKS.ts, trigger.config.blueprint.ts, AGENTS.md
**Remediation:** 2026-06-06 — see table below

---

## Verdict (original)

**READY WITH FIXES** — The architecture is coherent and well-layered, but six issues must be resolved before a competent implementer can proceed without ambiguity: a provider failure semantics bug in the Trigger blueprint that conflicts with the locked hard-fail rules, missing quota idempotency guard on the database side, incomplete auth middleware spec, undefined teaser storage semantics, unconstrained field_values JSONB at the schema level, and no environment-variable inventory.

## Remediation summary

| ID | Fix location |
|----|----------------|
| C1 Degraded vs hard-fail | `TRIGGER_TASKS.ts`, `ENRICHMENT_DATA.md` §11 |
| C2 Quota idempotency | `quota_consumed_at` on schema, `consume-quota.ts` in plan, TECHNICAL_DESIGN §5 |
| C3 Auth middleware | `ARCHITECTURE.md`, plan Task 6 |
| C4 Teaser flow | TECHNICAL_DESIGN §6, ENRICHMENT_DATA §5.2 |
| C5 field_values Zod | `field-schema.ts` in plan Task 2 |
| C6 Env vars | `ENV_VARS.md` |
| I2 Concurrent quota | Plan Task 3, TECHNICAL_DESIGN §5 (`FOR UPDATE`) |
| I3 company_health tests | `TESTING_FRAMEWORK.md` |
| I4 Stripe event dedup | `processed_stripe_events` table |
| I5 Offer limit | Schema trigger `enforce_workspace_offer_limit` |
| I6 AI export quota | PRD, CONVENTIONS |

---

## Critical (must fix before implementation)

### C1. runFullEnrichment aborts on ANY failure, but ENRICHMENT_DATA.md §11 defines degraded categories
**File:** `docs/implementation/TRIGGER_TASKS.ts` L248–253 vs `docs/implementation/ENRICHMENT_DATA.md` §11

The blueprint throws AbortTaskRunError if **any** enrichment run fails. But ENRICHMENT_DATA.md §11 explicitly defines three tiers:
- **Hard-fail:** tax, cost_of_living, salary_benchmark, benefits_benchmark, company_health, local_economy
- **Degraded (continue):** news_macro, quality_of_life, healthcare_access
- **Conditional skip:** schools_family

The blueprint's all-or-nothing abort contradicts the locked provider registry. A news_macro or quality_of_life outage will unnecessarily fail a paid report. **The implementer will code the wrong behavior from the blueprint.** Fix: encode the required/degraded/skip sets in lib/enrichment/providers.ts and thread them into runFullEnrichment's failure logic before anyone touches Task 10.

### C2. Quota consumption has no database-level idempotency guard
**File:** `docs/implementation/schema/supabase-schema-migration.sql` L118–126, TECHNICAL_DESIGN.md §6

The schema tracks quota via decision_passes.report_runs_used (integer counter) + report_runs.consumed_quota (boolean). But:
- There is no UNIQUE constraint or DB-level lock preventing a retry from double-incrementing
- TRIGGER_TASKS.ts sets consumedQuota: true in the return payload but does not show the actual DB increment — left as a comment stub
- Trigger.dev maxAttempts: 2 on generate-full-report means a partial-success retry can re-enter the persist→increment step

**Fix:** Add a consumed_at timestamptz on report_runs with a unique constraint so a second attempt can detect and skip re-increment. Or use Postgres FOR UPDATE SKIP LOCKED to atomically increment only when consumed_quota = false. Must be specced before Task 9.

### C3. No auth middleware specification
**Files:** ARCHITECTURE.md (route boundaries), TECHNICAL_DESIGN.md, plans

The route boundary lists app/(app)/ protected pages but **no document specifies the Next.js middleware.ts configuration** — which routes require auth, how unauthenticated requests are redirected, whether the Supabase SSR cookie is validated at the edge. Without middleware, every app/(app)/ route is publicly accessible by default in Next.js App Router.

**Fix required:**
- middleware.ts matcher covering app/(app)/ and API routes that require auth
- Cookie-based session validation strategy (Supabase @supabase/ssr createServerClient in middleware)
- Redirect target for unauthenticated requests

### C4. Teaser report_runs row semantics are ambiguous
**Files:** ENRICHMENT_DATA.md §5.2 L267, schema report_runs.run_kind check constraint

ENRICHMENT_DATA.md §5.2 says "Persist report_runs (teaser); no quota consumption." But the teaser flow is described as a Server Action path, not a Trigger.dev task. Open questions for the implementer:
1. Does the teaser always create a report_runs row? Task 9 covers "active pass validation, quota check, run creation" but teasers do not need pass validation.
2. Who creates the teaser report_runs row — the Server Action or a Trigger task?
3. Does generate-full-report handle run_kind = teaser? The schema allows it but TRIGGER_TASKS.ts never references teaser kind.
4. There is no enforcement that teaser rows never get a decision_pass_id link.

**Fix:** Add an explicit teaser flow section to ARCHITECTURE.md or TECHNICAL_DESIGN.md clarifying: who creates the row, what fields are populated, whether it goes through Trigger.dev at all.

### C5. offers.field_values JSONB has no schema version enforcement at write time
**File:** schema/supabase-schema-migration.sql L68, TECHNICAL_DESIGN.md §7

The schema stores the PRD's entire flexible field set in field_values jsonb with default {"schemaVersion":1,"fields":{}}. But:
- No Postgres check constraint validates schemaVersion exists in the JSONB
- No Postgres function or trigger enforces the OfferFieldValue structure per field
- CONVENTIONS.md says "validation at the application boundary" but does not specify what that validation looks like or where the canonical JSON schema lives

The ParsedOfferSchema in TRIGGER_TASKS.ts validates parse output but not the stored field_values shape.

**Fix:** Add a lib/offers/field-schema.ts reference to the plan (Task 2 or Task 6) with a canonical Zod schema for field_values entries, and a CONVENTIONS.md note that this schema must gate all field_values writes.

### C6. No environment variable inventory
**Files:** START_HERE.md, ARCHITECTURE.md §14, TECHNICAL_DESIGN.md §14, trigger.config.blueprint.ts

The docs reference APIFY_TOKEN, TRIGGER_PROJECT_REF, NEXT_PUBLIC_SITE_URL, Stripe webhook secret, Supabase service role key, AI provider key — but no single document lists **all required environment variables**, their scope (server-only vs NEXT_PUBLIC_), and where they must be injected. An agent starting Task 1 cannot run npm run dev without knowing what .env.local needs.

**Fix:** Add an ENV_VARS.md or a section in START_HERE.md listing every variable, its scope, and the external service that produces it.

---

## Important (should fix)

### I1. Model IDs in TRIGGER_TASKS.ts blueprint are likely stale or incorrect
**File:** `docs/implementation/TRIGGER_TASKS.ts` L158, L317, L393, L411

The blueprint hard-codes "google/gemini-3.1-flash-lite-preview" and "google/gemini-3.5-flash". TECHNICAL_DESIGN.md §10 says "Implementation must verify current model IDs before coding." These are likely stale or non-standard AI SDK provider strings.

Model IDs should be constants (MODELS.flashLite, MODELS.flash) defined in lib/ai/provider.ts — not inlined strings. The blueprint sets a bad precedent for inlining model strings.

### I2. decision_passes.report_runs_used counter is fragile under concurrent generation
**File:** schema/supabase-schema-migration.sql L119

With report_limit = 5 and report_runs_used = 4, two simultaneous generation requests can both read 4 < 5 and both proceed. The schema unique constraint on report_runs does not prevent this.

**Fix:** Quota validation must use SELECT ... FOR UPDATE on the decision_passes row, or derive the count from COUNT(*) WHERE consumed_quota = true at request time. Document this requirement in lib/billing/entitlements.ts.

### I3. company_health partial-failure rule is complex and untested by plan
**File:** `ENRICHMENT_DATA.md` §11 L477

"company_health fails only if both Glassdoor and Blind scrapes fail and WARN/EDGAR also empty for that employer."

This four-way condition is complex business logic. Task 10 does not include an explicit test requirement for the company_health partial-failure case. This will be missed.

**Fix:** Add an explicit test case to TESTING_FRAMEWORK.md §6 for the company_health degraded path.

### I4. Stripe webhook idempotency mechanism is not specified at the DB level
**File:** schema/supabase-schema-migration.sql, TECHNICAL_DESIGN.md §5

The spec requires "Duplicate webhook events are idempotent." The schema has stripe_checkout_session_id unique and stripe_payment_intent_id unique, but:
- No stripe_event_id unique column deduplicates at the raw webhook event level before any processing
- TESTING_FRAMEWORK.md §5 says this is required behavior but does not specify the mechanism

**Fix:** Either (a) add a processed_stripe_events table with a unique constraint on Stripe event IDs, or (b) document in TECHNICAL_DESIGN.md that the existing unique constraints are sufficient and explain why.

### I5. Offer count limit (6 total) is enforced only in application code, not DB
**File:** schema/supabase-schema-migration.sql L74 (offer_order between 0 and 5), PRD.md §2

The offer_order constraint prevents order values above 5 but does NOT prevent 7+ rows in a workspace. The workspace-level limit of up to 6 offers total is only enforced in Server Actions. Task 6 should include an explicit test that a 7th offer insert is rejected.

### I6. generate-ai-export quota semantics are unspecified
**File:** TRIGGER_TASKS.ts L422–450, schema report_runs.run_kind check constraint L166

Does an AI export consume one of the 5 paid full-report generations, or is it free on an already-completed report snapshot? This is ambiguous and will block the implementer when they reach Task 10 or the UI that shows the export button.

### I7. Auth route group has no page spec beyond a route list
**File:** ARCHITECTURE.md "Route Boundaries"

The route map shows dashboard/page.tsx, workspace/[id]/page.tsx, and report/[id]/page.tsx but there is no spec for what each page displays, how they relate, where the paywall flow lives, or where negotiation mode lives. The plan has zero React page or component implementation tasks — it produces no user-visible product at completion.

### I8. No mention of Supabase Auth SSR middleware library or cookie strategy
**Files:** ARCHITECTURE.md, CONVENTIONS.md, plan Tasks 5 and 6

The plan creates lib/supabase/server.ts and lib/supabase/admin.ts but does not spec the @supabase/ssr cookie strategy, which client factory is used in which context, or whether the server client refreshes the session automatically.

### I9. tagReportRun helper uses Trigger.dev context API — fragile if extracted to shared lib
**File:** TRIGGER_TASKS.ts L132–135

tagReportRun calls tags.add() which relies on the active Trigger.dev run context. A future implementer extracting this to a shared lib module will get a runtime error. Add a JSDoc warning that this function must only be called from within a Trigger.dev task run.

---

## Minor / nice-to-have

- **M1.** trigger.config.blueprint.ts lacks machine sizing guidance for enrichment fan-out tasks.
- **M2.** waitlist_signups zero-grant approach is correct but not documented in implementation docs — a future implementer might accidentally add user-scoped access.
- **M3.** adjusted_value_nonneg constraint (adjusted_value >= 0) is too strict — Adjusted Value can legitimately go negative in extreme high-tax/COL scenarios. Recommend removing or widening.
- **M4.** ENRICHMENT_DATA.md §3 mermaid diagram shows Tier 2 (Apify) flowing through the same monthly cron as Tier 1, but two separate cron tasks are implemented. The diagram is misleading and should be updated.
- **M5.** Top-up price per additional report run is completely unspecified. An implementer creating the Stripe checkout for rerun_topup will need to hardcode something without guidance.
- **M6.** generate-ai-export artifact storage is undefined — "signed-url or storage key after implementation" is a placeholder with no Supabase Storage bucket plan or retention policy.
- **M7.** ARCHITECTURE.md §Data Model references an enrichment_sources table that does not exist in the schema migration. Will cause implementer confusion.
- **M8.** private.handle_new_user trigger has no ON CONFLICT (id) DO NOTHING guard — a known Supabase pattern best practice for multi-provider auth scenarios.

---

## Contradictions found

| File A | File B | Issue |
|--------|--------|-------|
| TRIGGER_TASKS.ts L248 (abort on any failure) | ENRICHMENT_DATA.md §11 (degraded: news_macro, quality_of_life, healthcare_access) | Blueprint aborts on ANY enrichment failure; spec defines three degraded categories that should continue, not abort |
| ENRICHMENT_DATA.md §3 mermaid diagram (Tier 2 flows into CRON) | TRIGGER_TASKS.ts L471 comment ("Tier 1 only") + separate refresh-company-scrapes task | Diagram shows Tier 2 in monthly cron path, but two separate cron tasks are implemented. Diagram needs updating. |
| ARCHITECTURE.md L98 (enrichment_sources listed as core table) | schema/supabase-schema-migration.sql (no enrichment_sources table) | Referenced in architecture, missing in schema |
| ARCHITECTURE.md L183 (fetch-enrichment-category x10 in parallel) | TRIGGER_TASKS.ts enrichmentQueue concurrencyLimit = 5 | 10 triggered, 5 concurrent — intentional per trigger-cost-savings but reads as a contradiction. Needs a clarifying doc note. |
| PRD.md §5 ("Fixed quota of paid full-report generations per user pass") | TECHNICAL_DESIGN.md §5 ("5 per pass by default") | "Fixed" implies unchangeable; "by default" implies configurable. Minor wording inconsistency. |
| TRIGGER_TASKS.ts generateFullReport return payload L342 (consumedQuota: true) | TECHNICAL_DESIGN.md §6 ("consume quota only on success") | Task RETURNS consumedQuota: true in its payload, but the actual DB increment is a comment stub. A naive implementer may interpret the return value as proof of consumption. |
| START_HERE.md L41 (service role only for enrichment_cache reads/writes) | CONVENTIONS.md L31 (teaser enrichment lookups via Server Action using service role) | Consistent intent, but START_HERE.md implies all enrichment_cache access is a "privileged workflow" while CONVENTIONS.md implies Server Actions (not just Trigger.dev) can read it for teasers. Clarify that Server Actions may use service role for teaser enrichment_cache reads. |

---

## Locked decisions — challenges

| Decision | Accept / Reject | Reason |
|----------|----------------|--------|
| $29 Decision Pass, 90 days, 5 reports, top-ups | **Accept** | Price point reasonable. Single-payment lowers friction. Top-up model is smart. Top-up price is unspecified (M5). |
| Server-mediated mutations; user-scoped Supabase + RLS for CRUD; service role for privileged paths | **Accept** | Architecturally sound. The main risks are C2 (concurrent quota) and C3 (missing middleware), not the access model itself. |
| Users never SELECT enrichment_cache; teaser uses server-side service role | **Accept** | Correct and well-enforced in schema. Teaser flow (C4) needs clarification but the access model is sound. |
| No persistence of offer letter files or raw extracted text | **Accept** | Privacy-correct. Gap: parse_metadata JSONB in offers could inadvertently store raw text if the implementer is careless — no application-layer enforcement test exists. |
| Full live enrichment on paid reports; teaser uses cached/basic only | **Accept** | Cost-rational. Risk: if enrichment_cache is cold at launch, the teaser returns near-empty data. Launch plan should include a one-time seed run. |
| Company sentiment via Apify — not Gemini web scraping | **Accept with concern** | Rationale is sound. However, the Glassdoor and Blind actors (silentflow, maximedupre) are third-party community actors, not official Apify-built actors. Community actors carry availability risk. No contingency plan exists in the docs. |
| No Playwright/E2E in MVP — unit + integration tests only | **Accept with reservation** | The most critical user flows (paywall → checkout → webhook → report generation) cannot be meaningfully tested without E2E. Plan E2E for first post-MVP sprint, not "optional post-ship." |
| Marketing homepage + demo frozen forever — product under app/(app)/ | **Accept** | Correct boundary. Well-enforced in CONVENTIONS.md. Task 12 git diff verification gate is a good practical guard. |
| Failed report runs do not consume quota | **Accept** | Correct. Implementation risk is C2 — ensuring failure path atomically avoids incrementing counter on retry. |

---

## Missing from docs

- **middleware.ts specification** — matcher, session validation strategy, redirect targets (C3)
- **Environment variable inventory** — all variables, scope (server/public), which service produces them (C6)
- **Teaser report flow detail** — who creates the report_runs teaser row, does it go through Trigger.dev, what fields are populated (C4)
- **Top-up pricing** — how much does one additional report run cost? (M5)
- **Dashboard page spec** — what does app/(app)/dashboard/page.tsx display? (I7)
- **UI component plan** — Tasks 1–12 cover backend logic and tests only. No React page or component implementation tasks. The plan produces no user-visible product at completion.
- **Negotiation mode route** — PRD §7 describes a full negotiation mode but neither ARCHITECTURE.md nor the plan has a route or task for it
- **AI export storage strategy** — no Supabase Storage bucket plan, no PDF storage or retention policy (M6)
- **company_health partial-failure test** — not in TESTING_FRAMEWORK.md (I3)
- **Apify actor availability risk and fallback** — no contingency plan for community actor breakage
- **Canonical Zod schema for field_values JSONB entries** — referenced in CONVENTIONS.md but not defined anywhere (C5)
- **enrichment_sources table** — referenced in ARCHITECTURE.md but missing from schema (M7)
- **Launch seed strategy** — enrichment_cache seeds are placeholder-quality (confidence 0.70, provider seed); no runbook for pre-launch Tier 1 seed population
- **Multi-workspace data lifecycle** — dashboard design and lifecycle (when does an old workspace get archived?) are unspecified
- **Stripe webhook idempotency mechanism** — required in TESTING_FRAMEWORK.md §5 but DB-level deduplication strategy is not documented (I4)

---

## What looks strong

1. **Access model is architecturally clean.** The user-scoped RLS + service-role separation is correctly specified and consistently enforced across ARCHITECTURE.md, CONVENTIONS.md, TECHNICAL_DESIGN.md, and the schema. The enrichment_cache zero-grant approach is elegant.

2. **Schema is production-quality.** The hybrid relational/JSONB design is appropriate. RLS is enabled on every table. The (select auth.uid()) caching pattern is correctly specified. Indexes are comprehensive and correctly target FK columns used in RLS joins. The private schema for auth triggers is a security best practice.

3. **Trigger.dev blueprint alignment is good.** schemaTask + Zod, batch.triggerByTaskAndWait (not Promise.all), AbortTaskRunError for quota preservation, metadata.set for realtime progress, idempotencyKeys on generate-full-report, and maxDuration are all present and correctly applied.

4. **TDD plan is specific and executable.** Each task has failing-test → red → green → refactor steps with exact command lines. The decision to gate on actual npx vitest run output (not just "tests exist") is the right bar.

5. **Privacy architecture is well-thought.** Ephemeral parsing, no raw text storage, parse_metadata column comment, audit_events comment prohibiting offer payloads — all consistently enforced across docs.

6. **Enrichment data model is comprehensive.** The three-tier strategy (seed, scheduled scrape, on-demand) is appropriate for cost and freshness requirements. Cache key conventions are well-defined. The hard-fail/degraded/skip taxonomy in §11 is the right design, even if the blueprint does not implement it correctly yet (C1).

7. **decision_passes entitlement model is robust.** Deriving access from decision_passes records rather than a user boolean is correct. The decision_pass_topups table handles rerun top-ups as a separate ledger. The stripe_checkout_sessions table with purpose column cleanly handles both purchase types.

8. **Marketing/demo freeze enforcement** is clear, consistent, and verified at Task 12. The node scripts/verify-demo-math.mjs gate is a smart idempotency check.

9. **Context management in START_HERE.md** is excellent. One task per subagent, no preloading, lookup-not-preload pattern for large reference files — this will significantly reduce agent context pollution during implementation.

10. **The doc set is internally consistent on pricing, testing scope, and data access model.** The $29/90 days/5 reports spec appears identically in PRD, ARCHITECTURE, TECHNICAL_DESIGN, CONVENTIONS, and the schema (amount_paid_cents DEFAULT 2900, report_limit DEFAULT 5). This is the hallmark of a well-maintained doc set.

---

## Summary risk matrix

| Risk | Severity | Blocking? |
|------|----------|-----------|
| C1: Enrichment abort-all vs degraded categories | High | Yes — wrong behavior ships |
| C2: Quota double-increment on retry | High | Yes — billing correctness |
| C3: No auth middleware spec | High | Yes — product security hole |
| C4: Teaser flow ambiguity | Medium | Yes — Task 9 implementer confusion |
| C5: No field_values Zod schema | Medium | Soft — schema drift risk |
| C6: No env var inventory | Medium | Yes — cannot run dev on day 1 |
| I1: Stale model IDs | Medium | No — implementer warned to verify |
| I2: Concurrent quota race | Medium | No — edge case in MVP |
| I3: company_health partial-failure untested | Medium | No — test gap not logic gap |
| I4: Stripe webhook deduplication unspecified | Medium | No — unique constraints partially cover it |
| I6: AI export quota semantics | Medium | No — deferred by plan ordering |
| I7: No page/component tasks | Low | No — backend-first plan is intentional |
| M3: adjusted_value_nonneg constraint | Low | No — edge case at MVP scale |
