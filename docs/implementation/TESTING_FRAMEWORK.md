# What's My Offer - Testing Framework

**Version:** 2.0  
**Status:** Architecture-aligned testing standard

---

## 1. Testing Philosophy

Implementation must use TDD:

1. Write a failing test.
2. Run it and confirm the expected failure.
3. Implement the smallest code needed.
4. Run the test and confirm it passes.
5. Refactor only after green.

No production behavior should be implemented without a failing test first.

## 2. Test Stack

Recommended stack:

- Vitest for unit and integration tests.
- React Testing Library for client components.
- MSW for external HTTP mocks.
- Playwright for end-to-end smoke tests.
- Supabase local or mocked Supabase client boundaries for RLS and service-role tests.
- Trigger.dev SDK mocks for task tests.

## 3. Test Configuration

### `vitest.config.ts`

```typescript
import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./tests/unit/setup.ts"],
    include: ["tests/unit/**/*.test.{ts,tsx}", "tests/integration/**/*.test.{ts,tsx}"],
    alias: {
      "@": path.resolve(__dirname, "./"),
    },
  },
});
```

### `tests/unit/setup.ts`

```typescript
import "@testing-library/jest-dom";
import { vi } from "vitest";

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});
```

## 4. Unit Test Gates

### Adjusted Value Math

Required behaviors:

- Gross package sums base, bonus, signing, and annualized equity correctly.
- Tax drag is modeled as purchasing-power delta, not total income tax UI copy.
- Cost-of-living adjustment uses selected baseline.
- Benefits monetization handles 401k match caps, healthcare premium gaps, PTO, commuter benefits, and childcare/tuition where modeled.
- `0` is distinct from `unknown`.
- Output reconciles exactly:

```text
adjusted = grossPackage + tax + COL + benefits + flexCommute
```

Example test shape:

```typescript
import { describe, expect, it } from "vitest";
import { calculateAdjustedValue } from "@/lib/math/adjusted-value";

describe("calculateAdjustedValue", () => {
  it("reconciles adjusted value from all component parts", () => {
    const result = calculateAdjustedValue({
      compensation: {
        baseSalary: 120000,
        targetBonusValue: 12000,
        signingBonusAnnualized: 5000,
        equityAnnualizedValue: 8000,
      },
      location: {
        city: "Seattle",
        state: "WA",
        colIndex: 122,
      },
      benefits: {
        employer401kValue: 4800,
        healthcarePremiumDeltaAnnual: 2400,
        ptoValue: 0,
      },
      commute: {
        annualCost: 1560,
        annualTimeValue: 7800,
      },
    });

    expect(result.adjustedValue).toBe(
      result.grossPackage +
        result.tax +
        result.costOfLiving +
        result.benefits +
        result.flexCommute
    );
  });
});
```

### Offer Field Metadata

Required behaviors:

- `unknown` does not become `0`.
- `needs_review` blocks confirmed offer state until reviewed.
- Manual entry can confirm a parsed field.
- Field provenance is preserved.

```typescript
import { describe, expect, it } from "vitest";
import { normalizeOfferField } from "@/lib/offers/field-values";

describe("normalizeOfferField", () => {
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
});
```

### Entitlement and Quota

Required behaviors:

- Active pass is valid only inside its time window.
- Completed full reports consume quota.
- Teasers do not consume quota.
- Failed full reports do not consume quota.
- Top-ups add report runs without requiring a new pass.

```typescript
import { describe, expect, it } from "vitest";
import { canStartFullReport } from "@/lib/billing/entitlements";

describe("canStartFullReport", () => {
  it("allows full report when pass is active and quota remains", () => {
    expect(
      canStartFullReport({
        now: new Date("2026-06-06T12:00:00Z"),
        pass: {
          status: "active",
          startsAt: new Date("2026-06-01T00:00:00Z"),
          expiresAt: new Date("2026-08-30T00:00:00Z"),
          reportLimit: 5,
          reportRunsUsed: 4,
        },
      })
    ).toEqual({ ok: true });
  });
});
```

## 5. Integration Test Gates

### Server-Mediated CRUD and RLS

Required behaviors:

- Browser-facing code calls actions/routes, not Supabase writes directly.
- Normal backend CRUD uses a user-scoped Supabase client.
- RLS denies cross-user reads/writes.
- Service-role paths are not reachable without privileged server context.

Example scenario:

```typescript
import { describe, expect, it } from "vitest";
import { createWorkspaceAction } from "@/app/(app)/workspace/actions";

describe("workspace actions", () => {
  it("creates a workspace for the authenticated user only", async () => {
    const result = await createWorkspaceAction(
      { name: "June offer cycle" },
      { userId: "user_1" }
    );

    expect(result).toMatchObject({
      ok: true,
      workspace: {
        userId: "user_1",
      },
    });
  });
});
```

### Stripe Entitlement Ledger

Required behaviors:

- Checkout route creates a pending local record before redirect.
- Webhook verifies signature.
- Duplicate webhook events are idempotent.
- Active pass is created from webhook reconciliation.
- User fields are not the source of truth for access.

### Report Runs

Required behaviors:

- Starting full report validates pass and quota.
- A failed provider run leaves quota unchanged.
- A successful run persists snapshot then consumes quota.
- Editing workspace input increments input version and marks latest completed report stale.

### Deletion

Required behaviors:

- Workspace delete cascades offers/report runs for that workspace.
- Permanent account delete deletes the Supabase Auth user and cascades app data.
- Audit event records deletion request/completion without offer payloads.

## 6. Trigger.dev Task Tests

Automated tests should mock Trigger.dev SDK and external providers.

Required task behaviors:

- `parse-offer-ephemeral` returns structured fields and never stores raw input.
- `run-full-enrichment` fails if any required provider category fails.
- `generate-full-report` does not consume quota until snapshot persistence succeeds.
- Negotiation generation preserves competitor anonymity constraints.
- Scheduled cache refresh stores source/provider metadata.

Do not make Trigger.dev dev tunnel the primary automated test path. Use it only for manual smoke testing.

## 7. AI Tests

Required behaviors:

- Structured parser schema accepts `known`, `unknown`, and `needs_review`.
- Parser prompt forbids coercing unknown numeric values to `0`.
- Paid report generation records provider/model metadata.
- Negotiation prompts forbid naming competitors unless explicitly allowed.
- Provider failures become retryable/failed report states without quota consumption.

Use mocked model responses in tests. Live model tests are optional smoke checks and should not run in default CI.

## 8. E2E Smoke Tests

Playwright should cover the happy-path product loop:

1. User signs in.
2. User creates workspace.
3. User enters current job and one offer.
4. User generates teaser.
5. User sees paywall.
6. Mocked Stripe unlocks Decision Pass.
7. User starts full report.
8. Mocked report completes.
9. User edits input.
10. Report screen shows stale-input banner and rerun CTA.

## 9. CI Gate

Minimum CI commands:

```bash
npm run lint
npx tsc --noEmit
npx vitest run
npm run build
```

Add Playwright once the authenticated workspace exists:

```bash
npx playwright test
```

## 10. Completion Rule

Implementation is not complete unless:

- All new behavior has tests.
- Each test was observed failing before implementation.
- All unit/integration tests pass.
- Build passes.
- Report quota, hard deletion, and service-role boundaries are covered.
