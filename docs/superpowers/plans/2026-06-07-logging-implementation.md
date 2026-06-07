# Application Logging Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement structured, production-ready JSON application logging across core surfaces in What's My Offer.

**Architecture:** A central, server-only `Logger` class outputting structured JSON to `stdout`/`stderr` with level filtering, child logger context inheritance, and redaction helpers.

**Tech Stack:** TypeScript, Next.js, Node.js console APIs, Vitest.

---

### Task 1: Logger Module & Unit Tests

**Files:**
- Create: `lib/logging/logger.ts`
- Create: `tests/unit/logging/logger.test.ts`

- [ ] **Step 1: Write the failing test**
  Create `tests/unit/logging/logger.test.ts`:
  ```typescript
  import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
  import { Logger } from "@/lib/logging/logger";

  describe("Logger", () => {
    let consoleSpy: any;

    beforeEach(() => {
      consoleSpy = {
        log: vi.spyOn(console, "log").mockImplementation(() => {}),
        info: vi.spyOn(console, "info").mockImplementation(() => {}),
        warn: vi.spyOn(console, "warn").mockImplementation(() => {}),
        error: vi.spyOn(console, "error").mockImplementation(() => {}),
      };
      process.env.LOG_LEVEL = "debug";
    });

    afterEach(() => {
      vi.restoreAllMocks();
      delete process.env.LOG_LEVEL;
    });

    it("outputs structured JSON logs with expected fields", () => {
      const logger = new Logger({ baseKey: "baseVal" });
      logger.info("test_msg", { extraKey: "extraVal" });

      expect(consoleSpy.info).toHaveBeenCalledTimes(1);
      const output = JSON.parse(consoleSpy.info.mock.calls[0][0]);
      expect(output.level).toBe("info");
      expect(output.msg).toBe("test_msg");
      expect(output.baseKey).toBe("baseVal");
      expect(output.extraKey).toBe("extraVal");
      expect(output.ts).toBeDefined();
    });

    it("respects the LOG_LEVEL environment variable", () => {
      process.env.LOG_LEVEL = "warn";
      const logger = new Logger();

      logger.info("should_not_log");
      expect(consoleSpy.info).not.toHaveBeenCalled();

      logger.warn("should_log");
      expect(consoleSpy.warn).toHaveBeenCalled();
    });

    it("creates child loggers that inherit and extend context", () => {
      const parent = new Logger({ parentKey: "parentVal" });
      const child = parent.child({ childKey: "childVal" });

      child.info("child_msg");
      const output = JSON.parse(consoleSpy.info.mock.calls[0][0]);
      expect(output.parentKey).toBe("parentVal");
      expect(output.childKey).toBe("childVal");
    });

    it("redacts inputs correctly", () => {
      const logger = new Logger();
      expect(logger.redact("short")).toBe("[redacted]");
      expect(logger.redact("a".repeat(150))).toBe("[redacted: 150 chars]");
      expect(logger.redact(null)).toBeNull();
    });
  });
  ```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/unit/logging/logger.test.ts`
  Expected: FAIL (Cannot import or find Logger module)

- [ ] **Step 3: Write minimal implementation**
  Create `lib/logging/logger.ts`:
  ```typescript
  import "server-only";

  export type LogLevel = "debug" | "info" | "warn" | "error";

  export interface LogContext {
    requestId?: string;
    correlationId?: string;
    userId?: string;
    workspaceId?: string;
    offerId?: string;
    reportRunId?: string;
    taskId?: string;
    triggerRunId?: string;
    stripeEventId?: string;
    route?: string;
    action?: string;
    eventType?: string;
    provider?: string;
    category?: string;
    durationMs?: number;
    status?: string | number;
    failureCode?: string;
    [key: string]: any;
  }

  export class Logger {
    constructor(private context: LogContext = {}) {}

    child(newContext: LogContext): Logger {
      return new Logger({ ...this.context, ...newContext });
    }

    debug(msg: string, details?: LogContext) {
      this.write("debug", msg, details);
    }

    info(msg: string, details?: LogContext) {
      this.write("info", msg, details);
    }

    warn(msg: string, details?: LogContext) {
      this.write("warn", msg, details);
    }

    error(msg: string, details?: LogContext) {
      this.write("error", msg, details);
    }

    private write(level: LogLevel, msg: string, details?: LogContext) {
      const isProd = process.env.NODE_ENV === "production";
      const minLevel = process.env.LOG_LEVEL || (isProd ? "info" : "debug");

      const levels: Record<LogLevel, number> = { debug: 0, info: 1, warn: 2, error: 3 };
      if (levels[level] < levels[minLevel as LogLevel]) {
        return;
      }

      const payload = {
        level,
        msg,
        ...this.context,
        ...details,
        ts: new Date().toISOString(),
      };

      const output = JSON.stringify(payload);
      if (level === "error") {
        console.error(output);
      } else if (level === "warn") {
        console.warn(output);
      } else if (level === "info") {
        console.info(output);
      } else {
        console.log(output);
      }
    }

    redact(val: string | undefined | null, maxLen = 100): string | null {
      if (!val) return null;
      if (val.length <= maxLen) return "[redacted]";
      return `[redacted: ${val.length} chars]`;
    }
  }

  export const logger = new Logger();
  ```

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run tests/unit/logging/logger.test.ts`
  Expected: PASS

- [ ] **Step 5: Commit**
  Run:
  ```bash
  git add lib/logging/logger.ts tests/unit/logging/logger.test.ts
  git commit -m "feat: add structured logger and unit tests"
  ```

---

### Task 2: Instrument Billing & Money (P0)

**Files:**
- Modify: `app/api/stripe/checkout/route.ts`
- Modify: `app/api/stripe/webhook/route.ts`
- Modify: `lib/billing/stripe-ledger.ts`
- Modify: `lib/billing/report-run-quota.ts`
- Test: `tests/integration/billing/stripe-ledger.test.ts`

- [ ] **Step 1: Write integration tests for billing logging**
  We will verify logs are emitted in these codepaths by checking that the mock spies are called.
  Modify `tests/integration/billing/stripe-ledger.test.ts` to assert that billing webhook events trigger console logs.
  At the top of the test file, spy on `console.info` and `console.error`. Assert they are called with JSON log messages matching `stripe_webhook_received` and `stripe_ledger_checkout_completed`.

- [ ] **Step 2: Run test to verify failure**
  Run: `npx vitest run tests/integration/billing/stripe-ledger.test.ts`
  Expected: FAIL or passes but logs are missing

- [ ] **Step 3: Instrument checkout route**
  In `app/api/stripe/checkout/route.ts`, assign a correlation id `requestId` at handler entry and wrap the execution in try-catch. Use `logger.child({ requestId })`. Log `stripe_checkout_started`, `stripe_checkout_created`, and return `errorId: requestId` on error.

- [ ] **Step 4: Instrument Stripe Webhook route**
  In `app/api/stripe/webhook/route.ts`, extract signature construction error and process log. Use `logger.child({ stripeEventId: event.id, eventType: event.type })` to log webhook outcomes.

- [ ] **Step 5: Instrument Stripe Ledger functions**
  In `lib/billing/stripe-ledger.ts`, import `logger` and add log statements for `stripe_ledger_checkout_completed`, `stripe_ledger_entitlement_created`, `stripe_ledger_checkout_expired`, `stripe_ledger_charge_refunded`, `stripe_ledger_payment_failed`.

- [ ] **Step 6: Instrument Report Run Quota**
  In `lib/billing/report-run-quota.ts`, log the quota check, reserves, consumption, and error statuses like `quota_exceeded`.

- [ ] **Step 7: Run tests to verify they pass**
  Run: `npx vitest run tests/integration/billing/stripe-ledger.test.ts`
  Expected: PASS

- [ ] **Step 8: Commit**
  Run:
  ```bash
  git add app/api/stripe/checkout/route.ts app/api/stripe/webhook/route.ts lib/billing/stripe-ledger.ts lib/billing/report-run-quota.ts tests/integration/billing/stripe-ledger.test.ts
  git commit -m "feat: instrument billing and Stripe ledger surfaces with structured logging"
  ```

---

### Task 3: Instrument Report Generation Pipeline (P0)

**Files:**
- Modify: `app/api/reports/generate/route.ts`
- Modify: `lib/trigger/dispatch.ts`
- Modify: `trigger/generate-full-report.ts`
- Modify: `trigger/offer-tasks.ts`
- Modify: `trigger/run-full-enrichment.ts`
- Modify: `trigger/fetch-enrichment-category.ts`
- Modify: `app/(app)/report/[reportRunId]/page.tsx`
- Test: `tests/integration/reports/report-runs.test.ts`

- [ ] **Step 1: Write integration tests for report run logging**
  Spy on console output in `tests/integration/reports/report-runs.test.ts` and verify that generating a report triggers `report_generation_requested` and `report_generation_dispatched`.

- [ ] **Step 2: Run test to verify failure**
  Run: `npx vitest run tests/integration/reports/report-runs.test.ts`
  Expected: FAIL / missing log calls

- [ ] **Step 3: Instrument Reports Generate API**
  In `app/api/reports/generate/route.ts`, create a child logger with `requestId`, log entitlement state validation, quota reservation status, and dispatch metadata.

- [ ] **Step 4: Instrument Trigger dispatch wrapper**
  In `lib/trigger/dispatch.ts`, log trigger tasks submission metadata and catch dispatch failures.

- [ ] **Step 5: Instrument Background Tasks**
  In `trigger/generate-full-report.ts`, `trigger/offer-tasks.ts`, `trigger/run-full-enrichment.ts`, and `trigger/fetch-enrichment-category.ts`, instrument each logical execution step. Log cache lookup/miss warnings, category failures, Apify scraper details, and report run completion. Never log raw offer text or payload details; use lengths and identifiers only.

- [ ] **Step 6: Instrument Report Client snapshot warning**
  In `app/(app)/report/[reportRunId]/page.tsx`, if the snapshot cannot be loaded/rendered, log `report_snapshot_invalid` on the server before rendering error ui.

- [ ] **Step 7: Run tests to verify they pass**
  Run: `npx vitest run tests/integration/reports/report-runs.test.ts`
  Expected: PASS

- [ ] **Step 8: Commit**
  Run:
  ```bash
  git add app/api/reports/generate/route.ts lib/trigger/dispatch.ts trigger/app/api/reports/generate/route.ts trigger/generate-full-report.ts trigger/offer-tasks.ts trigger/run-full-enrichment.ts trigger/fetch-enrichment-category.ts app/\(app\)/report/\[reportRunId\]/page.tsx tests/integration/reports/report-runs.test.ts
  git commit -m "feat: instrument report generation pipeline and background tasks"
  ```

---

### Task 4: Instrument Auth & Account Deletion (P0)

**Files:**
- Modify: `proxy.ts`
- Modify: `app/auth/callback/route.ts`
- Modify: `app/api/account/delete/route.ts`
- Modify: `lib/account/delete-account.ts`
- Test: `tests/integration/account/delete-account.test.ts`

- [ ] **Step 1: Spy on delete account logs**
  Assert delete-account events trigger console errors or info lines. Modify `tests/integration/account/delete-account.test.ts` to verify.

- [ ] **Step 2: Run test to verify failure**
  Run: `npx vitest run tests/integration/account/delete-account.test.ts`
  Expected: FAIL

- [ ] **Step 3: Instrument Auth proxy**
  In `proxy.ts`, add a warning log `auth_redirect_loop_detected` when redirect counters are exceeded.

- [ ] **Step 4: Instrument Callback exchange**
  In `app/auth/callback/route.ts`, log OAuth callback errors.

- [ ] **Step 5: Instrument Account Delete API & Lib**
  In `app/api/account/delete/route.ts` and `lib/account/delete-account.ts`, log account deletion milestones (started, completed, cleanups of offers/sessions) without logging user emails.

- [ ] **Step 6: Run tests to verify they pass**
  Run: `npx vitest run tests/integration/account/delete-account.test.ts`
  Expected: PASS

- [ ] **Step 7: Commit**
  Run:
  ```bash
  git add proxy.ts app/auth/callback/route.ts app/api/account/delete/route.ts lib/account/delete-account.ts tests/integration/account/delete-account.test.ts
  git commit -m "feat: instrument auth and account deletion flows"
  ```

---

### Task 5: Instrument AI, User Mutations, & Enrichment (P1)

**Files:**
- Modify: `app/api/parse-offer/route.ts`
- Modify: `app/api/negotiation/generate/route.ts`
- Modify: `app/api/exports/generate/route.ts`
- Modify: `lib/ai/gemini.ts`
- Modify: `lib/ai/report-narrative.ts`
- Modify: `lib/ai/negotiation-script.ts`
- Modify: `lib/ai/ai-export.ts`
- Modify: `app/(app)/workspace/actions.ts`
- Modify: `lib/enrichment/production-provider.ts`
- Modify: `lib/enrichment/scrapers/apify.ts`
- Modify: `lib/enrichment/orchestrate.ts`

- [ ] **Step 1: Instrument Parse Offer route**
  In `app/api/parse-offer/route.ts`, log offer letter text character length (never raw text). Track success/failures.

- [ ] **Step 2: Instrument Negotiation & Exports APIs**
  In `app/api/negotiation/generate/route.ts` and `app/api/exports/generate/route.ts`, log task dispatches.

- [ ] **Step 3: Instrument AI Service Wrappers**
  In `lib/ai/gemini.ts`, `report-narrative.ts`, `negotiation-script.ts`, `ai-export.ts`, log model metadata, token count metrics, and latency duration (no prompt content).

- [ ] **Step 4: Instrument Workspace Server Actions**
  Create a single central error log wrapper or wrapper helper in `app/(app)/workspace/actions.ts` and catch mutation errors, outputting action name and workspaceId.

- [ ] **Step 5: Instrument Enrichment Providers**
  In `lib/enrichment/production-provider.ts`, `lib/enrichment/scrapers/apify.ts`, `lib/enrichment/orchestrate.ts`, log cache fallback hits, Apify scraper errors, and run IDs.

- [ ] **Step 6: Run overall test suite**
  Run: `npm test`
  Expected: PASS

- [ ] **Step 7: Commit**
  Run:
  ```bash
  git add app/api/parse-offer/route.ts app/api/negotiation/generate/route.ts app/api/exports/generate/route.ts lib/ai/ app/\(app\)/workspace/actions.ts lib/enrichment/
  git commit -m "feat: instrument AI generation routes and enrichment providers"
  ```

---

### Task 6: Audit Documentation & Global Verification

**Files:**
- Create: `docs/implementation/LOGGING_AUDIT.md`

- [ ] **Step 1: Create LOGGING_AUDIT.md**
  Write operator reference documentation covering:
  - Vercel runtime logs and Trigger.dev dashboard link instructions.
  - Index of critical log messages (`quota_exceeded`, `enrichment_category_hard_failed`, `offer_parsing_failed`, etc.).
  - Useful JSON queries to grep logs by `userId`, `reportRunId`, and `errorId`.

- [ ] **Step 2: Build & Lint validation**
  Run:
  ```bash
  npx tsc --noEmit
  npm run lint
  npm run build
  ```
  Expected: All commands complete successfully with no compilation/linting/production-build errors.

- [ ] **Step 3: Commit**
  Run:
  ```bash
  git add docs/implementation/LOGGING_AUDIT.md
  git commit -m "docs: add LOGGING_AUDIT.md operator guidelines"
  ```
