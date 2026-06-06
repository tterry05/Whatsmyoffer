# What's My Offer Implementation Plan

> **For agentic workers:** Read `docs/implementation/START_HERE.md` first. REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Build the authenticated What's My Offer workspace with server-mediated Supabase data access, Decision Pass entitlements, ephemeral offer parsing, paid report snapshots, live enrichment, and TDD verification.

**Architecture:** Next.js Server Actions/API routes own product mutations. Normal user CRUD uses user-scoped Supabase server clients under RLS; service role is reserved for Stripe webhooks, Trigger.dev tasks, entitlement reconciliation, and hard deletion. Reports are user-initiated snapshots with quota consumed only after successful completion.

**Tech Stack:** Next.js 16, React 19, TypeScript, Tailwind CSS 4, Supabase Auth/Postgres, Stripe Checkout Sessions, Trigger.dev v3, AI SDK/Gemini provider abstraction, Vitest, MSW. **No Playwright/E2E in MVP** — unit + integration only.

---

## File Structure Map

- Create `lib/supabase/server.ts` - user-scoped Supabase server client.
- Create `lib/supabase/admin.ts` - service-role client for privileged workflows only.
- Create `lib/offers/field-values.ts` - offer field metadata normalization and validation.
- Create `lib/offers/field-schema.ts` - Zod schema for `offers.field_values` JSONB.
- Create `lib/billing/entitlements.ts` - Decision Pass and quota rules.
- Create `lib/billing/consume-quota.ts` - atomic idempotent quota consumption.
- Create `middleware.ts` - Supabase SSR auth guard for `app/(app)/` routes.
- Create `lib/reports/report-state.ts` - input version and stale report rules.
- Create `lib/math/adjusted-value.ts` - deterministic adjusted value engine.
- Create `lib/ai/provider.ts` - AI provider abstraction and model routing.
- Create `lib/enrichment/providers.ts` - enrichment provider interface.
- Create `app/(app)/workspace/actions.ts` - server-mediated workspace/offer actions.
- Create `app/api/stripe/checkout/route.ts` - pending checkout creation and Stripe session redirect.
- Create `app/api/stripe/webhook/route.ts` - signed webhook reconciliation.
- Create `app/api/parse-offer/route.ts` - ephemeral offer parsing endpoint.
- Create `app/api/reports/generate/route.ts` - paid report run creation.
- Create `app/api/account/delete/route.ts` - permanent account deletion.
- Create `trigger/offer-tasks.ts` - Trigger.dev task wrappers.
- Modify `docs/implementation/schema/supabase-schema-migration.sql` into executable migrations when applying DB work.
- Create tests under `tests/unit` and `tests/integration` only (no `tests/e2e` in MVP).

---

## Task 1: Test Harness

**Files:**
- Create: `vitest.config.ts`
- Create: `tests/unit/setup.ts`
- Create: `tests/helpers/test-users.ts`

- [x] **Step 1: Write failing smoke test for test setup**

Create `tests/unit/setup-smoke.test.ts`:

```typescript
import { describe, expect, it } from "vitest";

describe("test setup", () => {
  it("provides browser matchMedia polyfill", () => {
    expect(window.matchMedia("(min-width: 768px)").matches).toBe(false);
  });
});
```

- [x] **Step 2: Run test and verify failure**

Run: `npx vitest run tests/unit/setup-smoke.test.ts`

Expected before setup exists: FAIL because Vitest config/setup is missing.

- [x] **Step 3: Add test config and setup**

Create `vitest.config.ts` and `tests/unit/setup.ts` using `docs/implementation/TESTING_FRAMEWORK.md` section 3.

- [x] **Step 4: Verify green**

Run: `npx vitest run tests/unit/setup-smoke.test.ts`

Expected: PASS.

- [x] **Step 5: Commit**

```bash
git add vitest.config.ts tests/unit/setup.ts tests/unit/setup-smoke.test.ts
git commit -m "test: initialize vitest harness"
```

---

## Task 2: Offer Field Metadata

**Files:**
- Create: `lib/offers/field-values.ts`
- Create: `lib/offers/field-schema.ts`
- Test: `tests/unit/offers/field-values.test.ts`
- Test: `tests/unit/offers/field-schema.test.ts`

- [x] **Step 1: Write failing tests**

```typescript
import { describe, expect, it } from "vitest";
import { confirmOfferField, normalizeOfferField } from "@/lib/offers/field-values";

describe("offer field metadata", () => {
  it("keeps unknown numeric fields distinct from zero", () => {
    const field = normalizeOfferField({
      value: null,
      state: "unknown",
      source: "parsed",
      confidence: 0.2,
    });

    expect(field.value).toBeNull();
    expect(field.state).toBe("unknown");
  });

  it("allows explicit zero as a known value", () => {
    const field = normalizeOfferField({
      value: 0,
      state: "known",
      source: "manual",
    });

    expect(field.value).toBe(0);
    expect(field.state).toBe("known");
  });

  it("confirms a needs_review field with manual provenance", () => {
    const field = confirmOfferField({
      value: 120000,
      state: "needs_review",
      source: "parsed",
      confidence: 0.61,
    });

    expect(field.state).toBe("known");
    expect(field.source).toBe("manual");
    expect(field.reviewedAt).toEqual(expect.any(String));
  });
});
```

- [x] **Step 2: Verify red**

Run: `npx vitest run tests/unit/offers/field-values.test.ts`

Expected: FAIL because module does not exist.

- [x] **Step 3: Implement minimal module**

Define `OfferFieldState`, `OfferFieldSource`, `OfferFieldValue`, `normalizeOfferField`, and `confirmOfferField`. Export `OfferFieldValuesSchema` (Zod) from `field-schema.ts` for `offers.field_values` validation.

- [x] **Step 4: Verify green**

Run: `npx vitest run tests/unit/offers/field-values.test.ts`

Expected: PASS.

- [x] **Step 5: Commit**

```bash
git add lib/offers/field-values.ts tests/unit/offers/field-values.test.ts
git commit -m "feat: add offer field metadata helpers"
```

---

## Task 3: Entitlement and Quota Rules

**Files:**
- Create: `lib/billing/entitlements.ts`
- Test: `tests/unit/billing/entitlements.test.ts`

- [x] **Step 1: Write failing tests**

```typescript
import { describe, expect, it } from "vitest";
import { canStartFullReport, consumeReportRun, isDecisionPassActive } from "@/lib/billing/entitlements";

const activePass = {
  status: "active" as const,
  startsAt: new Date("2026-06-01T00:00:00Z"),
  expiresAt: new Date("2026-08-30T00:00:00Z"),
  reportLimit: 10,
  reportRunsUsed: 9,
};

describe("Decision Pass entitlements", () => {
  it("treats an in-window active pass as active", () => {
    expect(isDecisionPassActive(activePass, new Date("2026-06-06T00:00:00Z"))).toBe(true);
  });

  it("allows full report when quota remains", () => {
    expect(canStartFullReport(activePass, new Date("2026-06-06T00:00:00Z"))).toEqual({ ok: true });
  });

  it("does not consume quota on failed full report", () => {
    expect(consumeReportRun(activePass, { status: "failed" })).toEqual(activePass);
  });

  it("consumes quota after successful full report", () => {
    expect(consumeReportRun(activePass, { status: "completed" }).reportRunsUsed).toBe(5);
  });
});
```

- [x] **Step 2: Verify red**

Run: `npx vitest run tests/unit/billing/entitlements.test.ts`

Expected: FAIL because module does not exist.

- [x] **Step 3: Implement minimal entitlement helpers**

Implement `isDecisionPassActive`, `canStartFullReport`, and `consumeReportRun`. Document that concurrent generation must `SELECT ... FOR UPDATE` on `decision_passes` before validating quota.

- [x] **Step 4: Verify green**

Run: `npx vitest run tests/unit/billing/entitlements.test.ts`

Expected: PASS.

- [x] **Step 5: Commit**

```bash
git add lib/billing/entitlements.ts tests/unit/billing/entitlements.test.ts
git commit -m "feat: add decision pass entitlement rules"
```

---

## Task 4: Adjusted Value Engine

**Files:**
- Create: `lib/math/adjusted-value.ts`
- Test: `tests/unit/math/adjusted-value.test.ts`

- [x] **Step 1: Write failing reconciliation tests**

Cover gross package, COL, benefits, commute, and tax drag reconciliation as described in `docs/implementation/TESTING_FRAMEWORK.md`.

- [x] **Step 2: Verify red**

Run: `npx vitest run tests/unit/math/adjusted-value.test.ts`

Expected: FAIL because module does not exist.

- [x] **Step 3: Implement pure math functions**

Implement pure functions only. Do not read from Supabase or external providers in this module.

- [x] **Step 4: Verify green**

Run: `npx vitest run tests/unit/math/adjusted-value.test.ts`

Expected: PASS.

- [x] **Step 5: Commit**

```bash
git add lib/math/adjusted-value.ts tests/unit/math/adjusted-value.test.ts
git commit -m "feat: add adjusted value math engine"
```

---

## Task 5: Supabase Client Boundaries

**Files:**
- Create: `lib/supabase/server.ts`
- Create: `lib/supabase/admin.ts`
- Apply: `docs/implementation/schema/supabase-schema-migration.sql` via Supabase CLI or SQL editor
- Test: `tests/unit/supabase/client-boundaries.test.ts`
- Test: `tests/integration/supabase/schema-rls.test.ts`

- [x] **Step 0: Apply schema migration**

Run `docs/implementation/schema/supabase-schema-migration.sql` against the linked Supabase project (or `supabase db reset` locally). Verify INSERT policies on `report_runs` and `stripe_checkout_sessions`, and backend-only tables `company_entities` / `processed_stripe_events`.

- [x] **Step 1: Write failing boundary tests**

Assert that normal server client creation does not read `SUPABASE_SERVICE_ROLE_KEY`, while admin client creation does.

- [x] **Step 2: Verify red**

Run: `npx vitest run tests/unit/supabase/client-boundaries.test.ts`

Expected: FAIL because modules do not exist.

- [x] **Step 3: Implement clients**

Use user-scoped server client for normal actions and a separate admin client for privileged workflows.

- [x] **Step 4: Verify green**

Run: `npx vitest run tests/unit/supabase/client-boundaries.test.ts`

Expected: PASS.

- [x] **Step 5: Commit**

```bash
git add lib/supabase/server.ts lib/supabase/admin.ts tests/unit/supabase/client-boundaries.test.ts
git commit -m "feat: define supabase server client boundaries"
```

---

## Task 6: Server-Mediated Workspace Actions

**Files:**
- Create: `middleware.ts`
- Create: `app/(app)/login/page.tsx`
- Create: `app/(app)/workspace/actions.ts`
- Test: `tests/integration/workspace/actions.test.ts`

- [x] **Step 1: Write failing tests**

Cover workspace creation, offer creation, max 6 offers, and cross-user rejection.

- [x] **Step 2: Verify red**

Run: `npx vitest run tests/integration/workspace/actions.test.ts`

Expected: FAIL because actions do not exist.

- [x] **Step 3: Implement actions**

Use user-scoped Supabase client and validate input before writing.

- [x] **Step 4: Verify green**

Run: `npx vitest run tests/integration/workspace/actions.test.ts`

Expected: PASS.

- [x] **Step 5: Commit**

```bash
git add "app/(app)/workspace/actions.ts" tests/integration/workspace/actions.test.ts
git commit -m "feat: add server-mediated workspace actions"
```

---

## Task 7: Stripe Decision Pass Ledger

**Files:**
- Create: `app/api/stripe/checkout/route.ts`
- Create: `app/api/stripe/webhook/route.ts`
- Create: `lib/billing/stripe-ledger.ts`
- Test: `tests/integration/billing/stripe-ledger.test.ts`

- [x] **Step 1: Write failing tests**

Cover pending checkout creation, signed webhook reconciliation, duplicate webhook idempotency, and active pass creation.

- [x] **Step 2: Verify red**

Run: `npx vitest run tests/integration/billing/stripe-ledger.test.ts`

Expected: FAIL because routes/ledger do not exist.

- [x] **Step 3: Implement ledger and routes**

Use Checkout Sessions. Omit `payment_method_types`. Verify webhook signatures. Use service role only in webhook reconciliation.

- [x] **Step 4: Verify green**

Run: `npx vitest run tests/integration/billing/stripe-ledger.test.ts`

Expected: PASS.

- [x] **Step 5: Commit**

```bash
git add app/api/stripe/checkout/route.ts app/api/stripe/webhook/route.ts lib/billing/stripe-ledger.ts tests/integration/billing/stripe-ledger.test.ts
git commit -m "feat: add decision pass stripe ledger"
```

---

## Task 8: Ephemeral Offer Parsing

**Files:**
- Create: `app/api/parse-offer/route.ts`
- Create: `lib/ai/provider.ts`
- Test: `tests/integration/ai/parse-offer.test.ts`

- [x] **Step 1: Write failing tests**

Cover no raw source persistence, unknown fields staying unknown, and structured output validation.

- [x] **Step 2: Verify red**

Run: `npx vitest run tests/integration/ai/parse-offer.test.ts`

Expected: FAIL because route/provider do not exist.

- [x] **Step 3: Implement AI provider abstraction and route**

Use provider abstraction with Gemini model routing. Do not persist raw file/text in app storage.

- [x] **Step 4: Verify green**

Run: `npx vitest run tests/integration/ai/parse-offer.test.ts`

Expected: PASS.

- [x] **Step 5: Commit**

```bash
git add app/api/parse-offer/route.ts lib/ai/provider.ts tests/integration/ai/parse-offer.test.ts
git commit -m "feat: add ephemeral offer parsing"
```

---

## Task 9: Report Run Lifecycle

**Files:**
- Create: `app/api/reports/generate/route.ts`
- Create: `app/(app)/workspace/actions.ts` (teaser Server Action)
- Create: `lib/reports/report-state.ts`
- Create: `lib/billing/consume-quota.ts`
- Test: `tests/integration/reports/report-runs.test.ts`

- [x] **Step 1: Write failing tests**

Cover teaser run (no Trigger, no quota), active pass validation, quota check, run creation, idempotent quota consumption, no quota on failure, quota on success, and stale banner state after input edit.

- [x] **Step 2: Verify red**

Run: `npx vitest run tests/integration/reports/report-runs.test.ts`

Expected: FAIL because report modules do not exist.

- [x] **Step 3: Implement report lifecycle**

Create report run records from API route and delegate durable work to Trigger.dev.

- [x] **Step 4: Verify green**

Run: `npx vitest run tests/integration/reports/report-runs.test.ts`

Expected: PASS.

- [x] **Step 5: Commit**

```bash
git add app/api/reports/generate/route.ts lib/reports/report-state.ts tests/integration/reports/report-runs.test.ts
git commit -m "feat: add paid report run lifecycle"
```

---

## Task 10: Trigger.dev Task Wrappers

**Files:**
- Create: `trigger/offer-tasks.ts`
- Create: `lib/enrichment/providers.ts`
- Test: `tests/unit/trigger/offer-tasks.test.ts`

- [x] **Step 1: Write failing tests with mocked SDK/providers**

Cover enrichment failure, quota preservation, successful snapshot payload, and negotiation anonymity constraints.

- [x] **Step 2: Verify red**

Run: `npx vitest run tests/unit/trigger/offer-tasks.test.ts`

Expected: FAIL because task wrappers do not exist.

- [x] **Step 3: Implement task wrappers**

Keep tasks thin and delegate core logic to testable services.

- [x] **Step 4: Verify green**

Run: `npx vitest run tests/unit/trigger/offer-tasks.test.ts`

Expected: PASS.

- [x] **Step 5: Commit**

```bash
git add trigger/offer-tasks.ts lib/enrichment/providers.ts tests/unit/trigger/offer-tasks.test.ts
git commit -m "feat: add trigger report task wrappers"
```

---

## Task 11: Hard Deletion

**Files:**
- Create: `app/api/account/delete/route.ts`
- Create: `lib/account/delete-account.ts`
- Test: `tests/integration/account/delete-account.test.ts`

- [x] **Step 1: Write failing tests**

Cover workspace data cascade, Auth user deletion call, and payload-free audit event.

- [x] **Step 2: Verify red**

Run: `npx vitest run tests/integration/account/delete-account.test.ts`

Expected: FAIL because deletion route/service do not exist.

- [x] **Step 3: Implement deletion service**

Use service role only after verifying the authenticated user is deleting their own account.

- [x] **Step 4: Verify green**

Run: `npx vitest run tests/integration/account/delete-account.test.ts`

Expected: PASS.

- [x] **Step 5: Commit**

```bash
git add app/api/account/delete/route.ts lib/account/delete-account.ts tests/integration/account/delete-account.test.ts
git commit -m "feat: add hard account deletion flow"
```

---

## Task 12: MVP Verification Gate (unit + integration only)

**No Playwright or E2E tests in MVP.** Browser smoke testing is manual/optional post-ship.

- [x] **Step 1: Confirm test coverage map**

Verify unit/integration tests exist for: adjusted value math, field metadata, entitlements/quota, RLS CRUD, service-role boundaries, Stripe webhooks, report lifecycle, Trigger task wrappers (mocked), hard delete.

- [x] **Step 2: Run full verification**

```bash
npm run lint
npx tsc --noEmit
npx vitest run
npm run build
node scripts/verify-demo-math.mjs
```

Expected: all commands exit 0; demo math outputs `All 23 pins reconcile. ✅`.

- [x] **Step 3: Confirm marketing/demo untouched**

`git diff` shows no changes under marketing routes, `components/` demo sections, `lib/data.ts`, `lib/map-data.ts`, or `UsOfferMap.tsx` unless the task explicitly required a bugfix — **marketing/demo is frozen forever** (see `CONVENTIONS.md`).

- [x] **Step 4: Commit** (only if user requests)

---

## Execution Choice Handoff

Plan complete and saved to `docs/implementation/plans/2026-06-06-whats-my-offer-plan.md`.

Two execution options:

1. **Subagent-Driven (recommended)** - dispatch a fresh subagent per task, review between tasks, fastest iteration.
2. **Inline Execution** - execute tasks in this session using executing-plans with checkpoints.

Choose one before implementation begins.
