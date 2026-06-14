# Design Spec: Structured Logging Implementation

**Date:** 2026-06-07
**Status:** Draft (Pending Review)
**Domain:** Backend Infrastructure, DevOps

---

## 1. Goal & Requirements
Add lean, production-useful application logging across critical paths for the **What's My Offer** codebase. This logging enables operators to investigate user-reported errors from Vercel Runtime logs and Trigger.dev dashboard runs without introducing Sentry, Datadog, or external error-tracking SaaS.

### Constraints & Standards:
- **No external observability dependencies:** Do not add third-party telemetry packages (e.g. Sentry, LogRocket, Datadog).
- **Security & Privacy:** Strictly forbid logging secrets, raw user inputs (offer letters, negotiation email drafts, full prompt strings, full snapshot JSON objects), or Stripe customer PII like email addresses. Use UUIDs or redacted formats.
- **Lean stdout/stderr:** Log at service boundaries and error paths; avoid verbose logs on healthy DB reads.
- **Consistent JSON Layout:** Output single-line JSON strings to `stdout`/`stderr` across both Vercel serverless functions and Trigger.dev background tasks.

---

## 2. Core Architecture: `lib/logging/logger.ts`

A dedicated, lightweight, server-only logging module (`import "server-only"`) using standard JS `console` output. 

### API Signature:
```typescript
type LogLevel = "debug" | "info" | "warn" | "error";

interface LogContext {
  // Trace / Context IDs
  requestId?: string;
  correlationId?: string;
  userId?: string;
  workspaceId?: string;
  offerId?: string;
  reportRunId?: string;
  taskId?: string;
  triggerRunId?: string;
  stripeEventId?: string;
  
  // Attributes
  route?: string;
  action?: string;
  eventType?: string;
  provider?: string;
  category?: string;
  durationMs?: number;
  status?: string | number;
  failureCode?: string;
  
  // Custom context
  [key: string]: any;
}

class Logger {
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

---

## 3. Surface-by-Surface Instrumentation Plan

### P0: Billing & Money

#### 1. `app/api/stripe/checkout/route.ts`
- **Correlation:** Generate a `requestId = crypto.randomUUID()` at handler entry.
- **Logs:**
  - `info`: `stripe_checkout_started` with `userId` and `workspaceId`.
  - `info`: `stripe_checkout_created` with `stripeCheckoutSessionId` and `durationMs`.
  - `error`: `stripe_checkout_failed` with the error message and status code.
- **User Payload:** Return `errorId: requestId` on 500 status.

#### 2. `app/api/stripe/webhook/route.ts`
- **Correlation:** Track by `stripeEventId = event.id`.
- **Logs:**
  - `info`: `stripe_webhook_received` with `stripeEventId` and `eventType`.
  - `error`: `stripe_webhook_signature_failed` when event verification fails.
  - `error`: `stripe_webhook_processing_failed` with the error message on DB reconciliation errors.

#### 3. `lib/billing/stripe-ledger.ts`
- **Logs:**
  - `info`: `stripe_ledger_checkout_completed` when updating checkout session in database to completed.
  - `info`: `stripe_ledger_entitlement_created` when creating an active `decision_pass` for the user.
  - `info`: `stripe_ledger_checkout_expired` when a checkout session expires.
  - `info`: `stripe_ledger_charge_refunded` or `stripe_ledger_payment_failed` when disabling a pass.
  - `error`: DB operation failures (`stripe_ledger_db_error`).

#### 4. `lib/billing/report-run-quota.ts`
- **Logs:**
  - `info`: `quota_check_started` / `quota_reserved` / `quota_consumed`.
  - `warn`: `quota_exceeded` with `userId` and `decisionPassId`.
  - `error`: Database error codes.

---

### P0: Report Pipeline & Tasks

#### 1. `app/api/reports/generate/route.ts`
- **Correlation:** Generate a `requestId` and include `reportRunId` in response.
- **Logs:**
  - `info`: `report_generation_requested` with `workspaceId`, `userId`.
  - `info`: `report_generation_dispatched` with `reportRunId` and Trigger task ID.
  - `error`: `report_generation_failed` with details on entitlement status or RPC reservation failures.

#### 2. `lib/trigger/dispatch.ts`
- **Logs:**
  - `info`: `trigger_dispatch_initiated` with `taskName`, `reportRunId`.
  - `error`: `trigger_dispatch_failed` with Trigger response status / message.

#### 3. `trigger/generate-full-report.ts`
- **Correlation:** Map `triggerRunId` and `reportRunId`.
- **Logs:**
  - `info`: `report_task_started` with parameters.
  - `info`: `report_task_completed` or `report_task_failed`.

#### 4. `trigger/offer-tasks.ts` (`executeFullReportJob`)
- **Logs:**
  - `info`: `report_job_step_started` and `report_job_step_completed` for stages (loading offers, enrichment, snapshots, quota consumption).
  - `error`: `report_job_failed` at any stage.

#### 5. `trigger/run-full-enrichment.ts`
- **Logs:**
  - `info`: `enrichment_batch_started` with size of categories.
  - `warn`: `enrichment_category_degraded` for non-critical categories that returned empty values.
  - `error`: `enrichment_category_hard_failed` on critical category failures that block the report.

#### 6. `trigger/fetch-enrichment-category.ts`
- **Logs:**
  - `info`: `enrichment_provider_called` with `provider`, `category`, and duration.
  - `error`: `enrichment_provider_failed` with failure reason and service code.

#### 7. `app/(app)/report/[reportRunId]/page.tsx`
- **Logs:**
  - `warn`: `report_snapshot_invalid` if the loaded JSON snapshot cannot be parsed or lacks required fields (avoids blocking client render but warns operator).

---

### P0: Auth & Account Safety

#### 1. `proxy.ts`
- **Logs:**
  - `warn`: `auth_redirect_loop_detected` when request/response cookies do not sync or user is redirected repeatedly.

#### 2. `app/auth/callback/route.ts`
- **Logs:**
  - `error`: `auth_callback_exchange_failed` with OAuth exchange errors.

#### 3. `app/api/account/delete/route.ts`
- **Correlation:** Set `requestId`.
- **Logs:**
  - `info`: `account_deletion_started` for `userId`.
  - `info`: `account_deletion_completed` for `userId`.
  - `error`: `account_deletion_failed` with the error.

#### 4. `lib/account/delete-account.ts`
- **Logs:**
  - `info`: `delete_account_db_cleanup_completed` listing counts of deleted records.
  - `error`: `delete_account_auth_failed` or `delete_account_db_failed` with failure description.

---

### P1: AI & Mutations

#### 1. `app/api/parse-offer/route.ts`
- **Logs:**
  - `info`: `offer_parsing_started` with `textLength`.
  - `info`: `offer_parsing_completed` with `fieldsExtractedCount` and confidence metrics.
  - `error`: `offer_parsing_failed` with error reason.

#### 2. `app/api/negotiation/generate/route.ts` & `app/api/exports/generate/route.ts`
- **Logs:**
  - `info`: `negotiation_generation_requested` / `export_generation_requested`.
  - `error`: `generation_endpoint_failed`.

#### 3. `lib/ai/gemini.ts`, `report-narrative.ts`, `negotiation-script.ts`, `ai-export.ts`
- **Logs:**
  - `info`: `gemini_call_succeeded` with `modelName`, `promptTokens`, `responseTokens`, and `durationMs`.
  - `error`: `gemini_call_failed` with vendor error message.

#### 4. `app/(app)/workspace/actions.ts` (Workspace mutations)
- **Logs:**
  - Create a single error logger wrapper helper:
    `logActionError(actionName, workspaceId, err)`
  - Catch mutations (create workspace, delete offer) and write `error` log containing the workspace ID.

---

### P1: Enrichment Providers

#### 1. `lib/enrichment/production-provider.ts`
- **Logs:**
  - `warn`: `enrichment_cache_miss_fallback` with company name and provider.

#### 2. `lib/enrichment/scrapers/apify.ts`
- **Logs:**
  - `info`: `apify_scraper_run_started` with actor path.
  - `error`: `apify_scraper_run_failed` with actor run status.

#### 3. `lib/enrichment/orchestrate.ts`
- **Logs:**
  - `info`: `enrichment_orchestration_started` with active categories.
  - `error`: `enrichment_orchestration_hard_fail` listing critical category errors.

---

## 4. Privacy & Compliance Guards

| Target Data | Security Rule | Logging Expression |
|---|---|---|
| User emails | Redact or omit. | Store `userId` UUID only. |
| Raw uploaded offer text | Never print. | Store `characterCount: text.length` only. |
| API secrets (`GOOGLE_GENERATIVE_AI_API_KEY`, Stripe keys) | Redact completely. | Do not dump `process.env`. |
| Stripe Checkout customer payload | Log session ID and totals. | Do not log full customer object. |
| Draft email text | Never log. | Log `draftLength` and `generationSuccess: boolean`. |

---

## 5. Testing & Verification Plan

1. **Unit Tests (`tests/unit/logging/logger.test.ts`):**
   - Test level filtering (e.g. `debug` logs are hidden in `production` unless overridden).
   - Verify JSON payload structure includes `level`, `msg`, `ts`, and contextual keys.
   - Verify child logger merging behavior.
   - Verify redaction helper works correctly.
2. **Integration Integration:**
   - Assert in-code mock logs or spy on console methods to confirm error-path logging in:
     - `reserve_full_report_run` error branches.
     - `processStripeWebhookEvent` signatures & event handlers.
     - `executeFullReportJob` quota checkout error boundaries.
3. **Local Dev Run:**
   - Boot app in development (`LOG_LEVEL=debug`), run standard actions, and verify console prints properly structured JSON objects.

---

## 6. Operator Reference Guide (Post-Implementation)
*(This section will form the basis of `docs/implementation/LOGGING_AUDIT.md`)*

### Finding Logs:
1. **API / Next.js Serverless Routes:**
   - Go to Vercel Console → Projects → `Whatsmyoffer` → **Logs** → **Runtime**.
   - Filter by Route Path (e.g. `/api/reports/generate`) or Level (`ERROR`).
2. **Background Jobs:**
   - Go to Trigger.dev Dashboard → Projects → Runs.
   - Locate the task (e.g. `generate-full-report`) and view its output console.

### Key Queries:
- To find all errors for a specific user:
  `"userId":"<uuid>"` filter by Level `error`
- To trace an entire report run:
  `"reportRunId":"<uuid>"`
- To find all Stripe webhook failures:
  `"msg":"stripe_webhook_processing_failed"` or `"msg":"stripe_webhook_signature_failed"`

### Critical Messages Index:
- `quota_exceeded`: A user tried to run a full report but has no active passes or has used all 10 reports.
- `enrichment_category_hard_failed`: A required category (e.g. Tax / Cost of Living) failed to fetch. The run aborted without wasting quota.
- `offer_parsing_failed`: Gemini could not parse the pasted offer letter. Inspect the text character size to see if it was too short/long.
