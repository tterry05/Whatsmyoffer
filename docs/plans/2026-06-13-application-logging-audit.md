# Application Logging Audit & Completion — External Implementation Prompt

> **For you (human):** Copy everything below the `---` line into a **fresh** session with your **implementation model** (DeepSeek).  
> **Saved by Cursor (planning model):** `docs/plans/2026-06-13-application-logging-audit.md`  
> **Implementation model:** deepseek  
> **Phase:** single

---

# IMPLEMENTATION PROMPT — START COPY HERE

You are completing a **logging audit and gap-fill** in the **What's My Offer** codebase. Most structured logging is **already implemented** — your job is to close documented gaps, add operator docs, and add guardrail tests. Do **not** redesign the logger or add Sentry/Datadog.

## Model & session rules

- **Implementation model:** DeepSeek
- **Work from:** repository root
- **Execute ONE task at a time.** Finish verification for the current task before starting the next.
- **After each task:** Report status (`DONE` | `DONE_WITH_CONCERNS` | `BLOCKED`) with files changed and command output.
- **Do NOT skip steps.** Do NOT batch tasks. Do NOT refactor unrelated code.
- **If blocked:** Stop and describe what you need. Do not guess.
- **Do not modify files outside the file map** unless you report `DONE_WITH_CONCERNS` with justification.

## Tools

| Intent | Typical tool |
|--------|----------------|
| Read files | `read_file` / file read |
| Create files | `write_file` / create |
| Edit files | `search_replace` / `edit` / patch |
| Run commands | `terminal` / `bash` / `run_command` |
| Search code | `grep` / codebase search |

## Rules to apply at session start

1. **Red → green → commit** for every behavior-change task.
2. Run verification commands and paste output before claiming pass.
3. **Privacy:** Never log raw offer text, negotiation drafts, full prompts, API keys, emails, or full `report_snapshot` JSON. Log UUIDs, lengths, counts, `durationMs`, and `failureCode` only.
4. **No new npm dependencies** for logging.
5. Use `import { logger } from "@/lib/logging/logger"` and `logger.child({ ... })` — never raw `console.log` in server code (except inside `lib/logging/logger.ts`).

## Goal

Ensure production operators can trace user-reported failures in Vercel Runtime logs and Trigger.dev run output via consistent JSON logs, with documented queries and automated guardrails preventing regression.

## Architecture (locked — do not redesign)

- Central server-only logger: `lib/logging/logger.ts` (`import "server-only"`).
- Single-line JSON to `stdout`/`stderr`; levels: `debug` | `info` | `warn` | `error`.
- `LOG_LEVEL` env overrides default (`debug` in dev, `info` in production).
- API routes: `requestId = crypto.randomUUID()` at entry; return `errorId: requestId` on 500s.
- Trigger tasks: `logger.child({ triggerRunId, reportRunId, userId, ... })` from `ctx.run.id` when available.
- Errors: pass `error` object in details; logger serializes `Error` safely.

## Tech stack

TypeScript, Next.js 16 App Router, Trigger.dev v3, Vitest.

## Embedded repo context — current state (2026-06-13 audit)

### Already implemented (do not duplicate)

| Area | Status |
|------|--------|
| `lib/logging/logger.ts` + `tests/unit/logging/logger.test.ts` | Done (child loggers, level filter, Error serialization, `redact()`) |
| All 7 API routes under `app/api/` | Import logger; most have `requestId` + boundary logs |
| Billing: `stripe-ledger.ts`, `report-run-quota.ts`, checkout/webhook routes | Done + integration tests in `tests/integration/billing/stripe-ledger.test.ts` |
| Report pipeline: `reports/generate`, `dispatch.ts`, `generate-full-report.ts`, `offer-tasks.ts`, `run-full-enrichment.ts`, `fetch-enrichment-category.ts` | Done + integration tests in `tests/integration/reports/report-runs.test.ts` |
| Auth/account: `proxy.ts`, `auth/callback`, `account/delete`, `delete-account.ts` | Done + `tests/integration/account/delete-account.test.ts` |
| AI libs: `gemini.ts`, `report-narrative.ts`, `negotiation-script.ts`, `ai-export.ts` | `gemini_call_succeeded` / `gemini_call_failed` |
| Enrichment providers (10 files) + `production-provider.ts` + `apify.ts` | Warn/error on HTTP failures |
| Workspace actions | `logActionError()` helper |
| Raw `console.*` in server code | **Only** `lib/logging/logger.ts` (verified) |

### Gaps to close (your work)

| Gap | Priority |
|-----|----------|
| `docs/implementation/LOGGING_AUDIT.md` missing | P0 |
| `LOG_LEVEL` not in `.env.example` or `docs/implementation/ENV_VARS.md` | P0 |
| `app/(app)/report/[reportRunId]/page.tsx` — no `report_snapshot_invalid` warn | P0 |
| Trigger tasks without task-level logs: `parse-offer-ephemeral.ts`, `generate-negotiation-script.ts`, `generate-ai-export.ts`, `refresh-enrichment-cache.ts`, `refresh-company-scrapes.ts` | P0 |
| `lib/enrichment/tier1-refresh.ts`, `lib/enrichment/company-scrape-refresh.ts` — no batch started/completed/failed logs | P1 |
| `lib/enrichment/api-ninjas.ts`, `lib/enrichment/finnhub.ts` — silent HTTP failures | P1 |
| No guardrail test banning stray `console.*` in server paths | P0 |
| No integration test for `offer_parsing_*` log messages | P1 |

### DO NOT MODIFY

- `app/(marketing)/` and demo map components (frozen marketing surface)
- `lib/logging/logger.ts` core API (unless Task 1 test reveals a bug — report first)
- Do not add Sentry, Datadog, Pino, Winston, or other logging packages

### Logger API reference (use as-is)

```typescript
// lib/logging/logger.ts — key surface
export class Logger {
  child(newContext: LogContext): Logger;
  debug(msg: string, details?: LogContext): void;
  info(msg: string, details?: LogContext): void;
  warn(msg: string, details?: LogContext): void;
  error(msg: string, details?: LogContext): void;
  redact(val: unknown, maxLen?: number): string | null;
}
export const logger = new Logger();
```

### Existing log message conventions (match these names)

| `msg` | When |
|-------|------|
| `stripe_checkout_started` / `_created` / `_failed` | Checkout API |
| `stripe_webhook_received` / `stripe_webhook_signature_failed` | Webhook |
| `report_generation_requested` / `_dispatched` / `_failed` | Reports API |
| `report_task_started` / `_completed` / `_failed` | Trigger `generate-full-report` |
| `report_job_step_started` / `_completed` | `executeFullReportJob` steps |
| `offer_parsing_started` / `_completed` / `_failed` | Parse API (`textLength` only) |
| `negotiation_generation_requested` / `_failed` | Negotiation API |
| `export_generation_requested` / `_failed` | Exports API |
| `gemini_call_succeeded` / `gemini_call_failed` | AI layer |
| `workspace_action_failed` | Server actions |
| `enrichment_batch_started` | Enrichment batch |
| `enrichment_category_degraded` / `enrichment_category_hard_failed` | Category failures |

### File map for this feature

| Action | Path |
|--------|------|
| Create | `tests/unit/logging/no-raw-console.test.ts` |
| Create | `tests/integration/api/parse-offer-logging.test.ts` |
| Create | `docs/implementation/LOGGING_AUDIT.md` |
| Modify | `.env.example` |
| Modify | `docs/implementation/ENV_VARS.md` |
| Modify | `app/(app)/report/[reportRunId]/page.tsx` |
| Modify | `trigger/parse-offer-ephemeral.ts` |
| Modify | `trigger/generate-negotiation-script.ts` |
| Modify | `trigger/generate-ai-export.ts` |
| Modify | `trigger/refresh-enrichment-cache.ts` |
| Modify | `trigger/refresh-company-scrapes.ts` |
| Modify | `lib/enrichment/tier1-refresh.ts` |
| Modify | `lib/enrichment/company-scrape-refresh.ts` |
| Modify | `lib/enrichment/api-ninjas.ts` |
| Modify | `lib/enrichment/finnhub.ts` |

## Verification commands (project standard)

```bash
npx vitest run tests/unit/logging/                    # task-level logging tests
npx vitest run tests/integration/api/parse-offer-logging.test.ts
npm test                                              # full suite
npm run lint
npm run build
```

---

## Task 1: Guardrail — no raw console in server code

**Files:**
- Create: `tests/unit/logging/no-raw-console.test.ts`

**Context:** Only `lib/logging/logger.ts` may call `console.log/info/warn/error`. This test prevents regression.

- [ ] **Step 1: Write the failing test**

```typescript
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const CONSOLE_RE = /\bconsole\.(log|info|warn|error|debug)\s*\(/;

function collectTsFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      if (entry === "node_modules" || entry === ".next" || entry === "dist") continue;
      collectTsFiles(full, acc);
    } else if (/\.(ts|tsx)$/.test(entry)) {
      acc.push(full);
    }
  }
  return acc;
}

const SERVER_SCAN_ROOTS = ["app", "lib", "trigger", "proxy.ts"].map((p) => join(ROOT, p));

function serverFiles(): string[] {
  const files: string[] = [];
  for (const root of SERVER_SCAN_ROOTS) {
    try {
      const st = statSync(root);
      if (st.isFile()) {
        files.push(root);
      } else {
        collectTsFiles(root, files);
      }
    } catch {
      // path may not exist in all checkouts
    }
  }
  return files;
}

describe("no raw console in server code", () => {
  it("only lib/logging/logger.ts uses console.*", () => {
    const allowed = join(ROOT, "lib/logging/logger.ts").replace(/\\/g, "/");
    const violations: string[] = [];

    for (const file of serverFiles()) {
      const normalized = file.replace(/\\/g, "/");
      if (normalized === allowed) continue;
      const content = readFileSync(file, "utf8");
      if (CONSOLE_RE.test(content)) {
        violations.push(normalized.replace(ROOT.replace(/\\/g, "/") + "/", ""));
      }
    }

    expect(violations).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test — expect PASS** (audit shows no violations today; test documents the rule)

```bash
npx vitest run tests/unit/logging/no-raw-console.test.ts
```

Expected: PASS (0 failures). If FAIL, remove stray `console.*` from violating files **only if outside file map** — report as `DONE_WITH_CONCERNS`.

- [ ] **Step 3: Commit**

```bash
git add tests/unit/logging/no-raw-console.test.ts
git commit -m "test(logging): guard against raw console in server code"
```

**STOP.** Report Task 1 status before continuing to Task 2.

---

## Task 2: Document LOG_LEVEL

**Files:**
- Modify: `.env.example`
- Modify: `docs/implementation/ENV_VARS.md`

**Context:** Operators need to know how to tune verbosity in Vercel and Trigger.dev.

- [ ] **Step 1: Add to `.env.example`** (after the Site section or at end with comment block):

```bash
# --- Logging (optional) ---
# debug | info | warn | error — default: debug (dev), info (production)
# LOG_LEVEL=info
```

- [ ] **Step 2: Add to `docs/implementation/ENV_VARS.md`** under a new `## Optional runtime` section:

```markdown
## Optional runtime

| Variable | Scope | Default | Used by |
|----------|-------|---------|---------|
| `LOG_LEVEL` | Server + Trigger workers | `debug` (dev), `info` (production) | `lib/logging/logger.ts` — filters JSON log verbosity |
```

Also add `LOG_LEVEL` to the Trigger.dev workers bullet list as optional.

- [ ] **Step 3: Verify** (no test needed — docs only)

```bash
npm run lint
```

Expected: no errors

- [ ] **Step 4: Commit**

```bash
git add .env.example docs/implementation/ENV_VARS.md
git commit -m "docs: document LOG_LEVEL for structured logging"
```

**STOP.** Report Task 2 status before continuing to Task 3.

---

## Task 3: Report snapshot invalid warning

**Files:**
- Modify: `app/(app)/report/[reportRunId]/page.tsx`

**Context:** When a completed report has a malformed snapshot, warn operators without blocking render.

- [ ] **Step 1: Write failing unit-style test** (lightweight — use vitest on a pure helper if you extract one, OR add to existing report tests). **Preferred:** extract validation to testable helper:

Create `lib/reports/validate-snapshot.ts`:

```typescript
export function isReportSnapshotStructurallyValid(
  snapshot: unknown
): snapshot is Record<string, unknown> {
  if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) {
    return false;
  }
  const s = snapshot as Record<string, unknown>;
  return Array.isArray(s.rankings) || Array.isArray(s.offers);
}
```

Create `tests/unit/reports/validate-snapshot.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import { isReportSnapshotStructurallyValid } from "@/lib/reports/validate-snapshot";

describe("isReportSnapshotStructurallyValid", () => {
  it("accepts snapshot with rankings or offers arrays", () => {
    expect(isReportSnapshotStructurallyValid({ rankings: [] })).toBe(true);
    expect(isReportSnapshotStructurallyValid({ offers: [] })).toBe(true);
  });

  it("rejects null, primitives, and empty objects", () => {
    expect(isReportSnapshotStructurallyValid(null)).toBe(false);
    expect(isReportSnapshotStructurallyValid("x")).toBe(false);
    expect(isReportSnapshotStructurallyValid({})).toBe(false);
  });
});
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
npx vitest run tests/unit/reports/validate-snapshot.test.ts
```

Expected: FAIL (module not found)

- [ ] **Step 3: Implement helper + page instrumentation**

In `app/(app)/report/[reportRunId]/page.tsx`:

```typescript
import { logger } from "@/lib/logging/logger";
import { isReportSnapshotStructurallyValid } from "@/lib/reports/validate-snapshot";

// After loading reportRun, before render:
const snapshot = (reportRun.report_snapshot as Record<string, unknown>) ?? {};

if (
  reportRun.status === "completed" &&
  !isReportSnapshotStructurallyValid(snapshot)
) {
  logger.warn("report_snapshot_invalid", {
    reportRunId,
    workspaceId: reportRun.workspace_id,
    userId: user.id,
  });
}
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
npx vitest run tests/unit/reports/validate-snapshot.test.ts
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add lib/reports/validate-snapshot.ts tests/unit/reports/validate-snapshot.test.ts app/(app)/report/[reportRunId]/page.tsx
git commit -m "feat(logging): warn on invalid report snapshot structure"
```

**STOP.** Report Task 3 status before continuing to Task 4.

---

## Task 4: Instrument remaining Trigger tasks

**Files:**
- Modify: `trigger/parse-offer-ephemeral.ts`
- Modify: `trigger/generate-negotiation-script.ts`
- Modify: `trigger/generate-ai-export.ts`
- Modify: `trigger/refresh-enrichment-cache.ts`
- Modify: `trigger/refresh-company-scrapes.ts`

**Context:** Follow the pattern in `trigger/generate-full-report.ts` — task-level start/complete/fail with `triggerRunId` from `ctx.run.id`.

- [ ] **Step 1: Write failing test** in `tests/unit/trigger/task-logging.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

describe("trigger task logging contracts", () => {
  let infoSpy: ReturnType<typeof vi.spyOn>;
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    process.env.LOG_LEVEL = "debug";
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.LOG_LEVEL;
  });

  it("parse-offer-ephemeral run function logs started and completed", async () => {
    vi.doMock("@/lib/ai/provider", () => ({
      parseOfferEphemeral: vi.fn().mockResolvedValue({ fields: {} }),
    }));
    const { parseOfferEphemeralTask } = await import("@/trigger/parse-offer-ephemeral");
    // Invoke internal run if exported, or test via documented run wrapper.
    // If task run is not directly callable, spy logger in a minimal extracted runHandler instead.
    // MINIMUM BAR: after implementation, infoSpy receives JSON with msg parse_offer_task_started.
    expect(true).toBe(true); // replace with real assertion after wiring
  });
});
```

**Important:** If Trigger task `run` is not easily unit-testable, extract a `runParseOfferEphemeral(payload, deps)` function and test that. Update the test with real assertions — do not leave `expect(true)`.

- [ ] **Step 2: Run test — expect FAIL**

```bash
npx vitest run tests/unit/trigger/task-logging.test.ts
```

- [ ] **Step 3: Implement logging in all 5 trigger files**

Pattern for each task `run` handler:

```typescript
import { logger } from "@/lib/logging/logger";

run: async (payload, { ctx }) => {
  const triggerRunId = ctx?.run?.id;
  const log = logger.child({ triggerRunId, taskId: "parse-offer-ephemeral", userId: payload.userId });
  log.info("parse_offer_task_started", { textLength: payload.text.length });
  try {
    const result = await /* existing body */;
    log.info("parse_offer_task_completed");
    return result;
  } catch (error) {
    log.error("parse_offer_task_failed", { error });
    throw error;
  }
}
```

Use these `msg` values:

| File | started | completed | failed |
|------|---------|-----------|--------|
| `parse-offer-ephemeral.ts` | `parse_offer_task_started` | `parse_offer_task_completed` | `parse_offer_task_failed` |
| `generate-negotiation-script.ts` | `negotiation_task_started` | `negotiation_task_completed` | `negotiation_task_failed` |
| `generate-ai-export.ts` | `ai_export_task_started` | `ai_export_task_completed` | `ai_export_task_failed` |
| `refresh-enrichment-cache.ts` | `tier1_refresh_started` | `tier1_refresh_completed` | `tier1_refresh_failed` |
| `refresh-company-scrapes.ts` | `company_scrape_refresh_started` | `company_scrape_refresh_completed` | `company_scrape_refresh_failed` |

For cron tasks, log result counts on completed (e.g. `{ taxRows, colRows }` from return value) — **never** log company names or offer text.

- [ ] **Step 4: Run test — expect PASS**

```bash
npx vitest run tests/unit/trigger/task-logging.test.ts
```

- [ ] **Step 5: Commit**

```bash
git add trigger/*.ts tests/unit/trigger/task-logging.test.ts
git commit -m "feat(logging): instrument remaining Trigger.dev tasks"
```

**STOP.** Report Task 4 status before continuing to Task 5.

---

## Task 5: Enrichment batch refresh logging

**Files:**
- Modify: `lib/enrichment/tier1-refresh.ts`
- Modify: `lib/enrichment/company-scrape-refresh.ts`
- Test: `tests/unit/enrichment/refresh-logging.test.ts`

**Context:** Cron trigger tasks delegate to these libs; lib-level logs survive even if called elsewhere.

- [ ] **Step 1: Write failing test** that mocks `createAdminClient` and asserts `logger.info` is called with `tier1_refresh_batch_started` when `refreshTier1EnrichmentCache` runs. Use `vi.spyOn` on logger or console.info parsing JSON `msg`.

- [ ] **Step 2: Run test — expect FAIL**

```bash
npx vitest run tests/unit/enrichment/refresh-logging.test.ts
```

- [ ] **Step 3: Add logging**

In `refreshTier1EnrichmentCache`:

```typescript
import { logger } from "@/lib/logging/logger";

export async function refreshTier1EnrichmentCache() {
  const started = Date.now();
  logger.info("tier1_refresh_batch_started");
  try {
    // ... existing body ...
    const result = { taxRows, colRows, /* ... */ };
    logger.info("tier1_refresh_batch_completed", { ...result, durationMs: Date.now() - started });
    return result;
  } catch (error) {
    logger.error("tier1_refresh_batch_failed", { error, durationMs: Date.now() - started });
    throw error;
  }
}
```

Same pattern for `refreshCompanyScrapes` with `company_scrape_refresh_batch_started` / `_completed` / `_failed` and `{ companiesProcessed, companiesSkipped, durationMs }`.

- [ ] **Step 4: Run test — expect PASS**

```bash
npx vitest run tests/unit/enrichment/refresh-logging.test.ts
```

- [ ] **Step 5: Commit**

```bash
git add lib/enrichment/tier1-refresh.ts lib/enrichment/company-scrape-refresh.ts tests/unit/enrichment/refresh-logging.test.ts
git commit -m "feat(logging): enrichment batch refresh lifecycle logs"
```

**STOP.** Report Task 5 status before continuing to Task 6.

---

## Task 6: API Ninjas & Finnhub HTTP warn logs

**Files:**
- Modify: `lib/enrichment/api-ninjas.ts`
- Modify: `lib/enrichment/finnhub.ts`
- Test: `tests/unit/enrichment/low-level-provider-logging.test.ts`

**Context:** Match other enrichment providers (e.g. `bls.ts` uses `logger.warn("bls_api_http_error", { status })`).

- [ ] **Step 1: Write failing tests** for non-OK responses producing warn logs (mock `fetch`).

- [ ] **Step 2: Run test — expect FAIL**

```bash
npx vitest run tests/unit/enrichment/low-level-provider-logging.test.ts
```

- [ ] **Step 3: Implement**

In `api-ninjas.ts` inside `apiNinjasGet`:

```typescript
import { logger } from "@/lib/logging/logger";

if (!response.ok) {
  logger.warn("api_ninjas_http_error", { path, status: response.status });
  throw new Error(`API Ninjas request failed (${response.status}) for ${path}`);
}
```

In `finnhub.ts` when `!response.ok`:

```typescript
logger.warn("finnhub_http_error", { status: response.status });
return null;
```

Do **not** log the API key or query string containing the token.

- [ ] **Step 4: Run test — expect PASS**

```bash
npx vitest run tests/unit/enrichment/low-level-provider-logging.test.ts
```

- [ ] **Step 5: Commit**

```bash
git add lib/enrichment/api-ninjas.ts lib/enrichment/finnhub.ts tests/unit/enrichment/low-level-provider-logging.test.ts
git commit -m "feat(logging): warn on API Ninjas and Finnhub HTTP errors"
```

**STOP.** Report Task 6 status before continuing to Task 7.

---

## Task 7: Integration test for parse-offer logging

**Files:**
- Create: `tests/integration/api/parse-offer-logging.test.ts`

**Context:** Billing and report routes already have log integration tests; parse-offer does not.

- [ ] **Step 1: Write failing test** following patterns in `tests/integration/billing/stripe-ledger.test.ts`:

- Spy `console.info` and `console.error`
- POST to parse-offer handler (import `POST` from route)
- Mock auth, rate limit, and `dispatchParseOfferJob`
- Assert JSON log `msg === "offer_parsing_started"` with `textLength` and no raw text field
- On error path, assert `offer_parsing_failed`

- [ ] **Step 2: Run test — expect FAIL or missing assertions**

```bash
npx vitest run tests/integration/api/parse-offer-logging.test.ts
```

- [ ] **Step 3: Fix route only if test reveals a gap** (route likely already correct)

- [ ] **Step 4: Run test — expect PASS**

```bash
npx vitest run tests/integration/api/parse-offer-logging.test.ts
```

- [ ] **Step 5: Commit**

```bash
git add tests/integration/api/parse-offer-logging.test.ts
git commit -m "test(logging): integration coverage for parse-offer route"
```

**STOP.** Report Task 7 status before continuing to Task 8.

---

## Task 8: Operator documentation — LOGGING_AUDIT.md

**Files:**
- Create: `docs/implementation/LOGGING_AUDIT.md`

**Context:** Operators need a single reference. Base content on design spec section 6.

- [ ] **Step 1: Create `docs/implementation/LOGGING_AUDIT.md`** with these sections:

1. **Overview** — JSON logs, no third-party APM, privacy rules (bullet list from design spec)
2. **Where to find logs** — Vercel Runtime logs (filter by route); Trigger.dev run console
3. **LOG_LEVEL** — values and defaults; set in Vercel + Trigger.dev env
4. **Correlation fields** — `requestId`, `errorId`, `reportRunId`, `triggerRunId`, `stripeEventId`, `userId`
5. **Critical message index** — table of `msg` values with meaning (include all P0 messages from this prompt + existing codebase)
6. **Example queries** — grep-style filters: by `userId`, `reportRunId`, `"msg":"quota_exceeded"`, etc.
7. **What we never log** — offer text, drafts, secrets, emails

- [ ] **Step 2: Verify docs build** (no broken links to internal paths)

```bash
npm run lint
```

- [ ] **Step 3: Commit**

```bash
git add docs/implementation/LOGGING_AUDIT.md
git commit -m "docs: add LOGGING_AUDIT operator guide"
```

**STOP.** Report Task 8 status before final verification.

---

## Final verification (after last task)

```bash
npx vitest run tests/unit/logging/
npx vitest run tests/unit/reports/validate-snapshot.test.ts
npx vitest run tests/unit/trigger/task-logging.test.ts
npx vitest run tests/unit/enrichment/refresh-logging.test.ts
npx vitest run tests/unit/enrichment/low-level-provider-logging.test.ts
npx vitest run tests/integration/api/parse-offer-logging.test.ts
npm test
npm run lint
npm run build
```

Report full output summary. Do not claim success without running these.

## Definition of done

- [ ] All 8 tasks completed with PASS verification
- [ ] No raw `console.*` outside `lib/logging/logger.ts` (guardrail test passes)
- [ ] `LOG_LEVEL` documented in `.env.example` and `ENV_VARS.md`
- [ ] All Trigger tasks emit started/completed/failed lifecycle logs
- [ ] `LOGGING_AUDIT.md` exists with operator queries and critical message index
- [ ] No secrets or PII in log payloads
- [ ] No changes under `app/(marketing)/`
- [ ] No new logging npm dependencies

# END COPY
