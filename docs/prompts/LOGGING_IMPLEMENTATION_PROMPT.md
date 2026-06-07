# Logging Implementation Prompt

**Purpose:** Add lean, production-useful logging across critical paths so you can investigate user-reported errors from Vercel (and Trigger.dev) dashboards — without adopting Sentry, Datadog, or a full observability stack.

**Output:** Implement logging in code. Optionally save an audit summary to `docs/implementation/LOGGING_AUDIT.md` listing what was instrumented and example log queries.

---

## Copy-paste prompt for the agent

```
You are implementing structured application logging for What's My Offer.

Goal: When a user hits an error (failed report, checkout issue, account deletion failure, enrichment crash, etc.), an operator can open Vercel Runtime Logs or Trigger.dev run logs and find a clear, correlated trail — without third-party error tracking.

Constraints:
- Do NOT add Sentry, LogRocket, Datadog, or similar unless explicitly asked.
- Do NOT log secrets, raw offer letter text, full Stripe payloads, or service-role keys.
- Keep volume reasonable: log at boundaries and failure points, not every happy-path DB read.
- Match existing code style; minimal diff; no unrelated refactors.
- Use TypeScript; logs must work in Node server runtime (API routes, Server Actions, Trigger tasks).

Read first:
- docs/implementation/ARCHITECTURE.md
- docs/implementation/CONVENTIONS.md
- lib/env.ts

Then implement the plan below end-to-end and verify with tests + build.
```

---

## Philosophy

| Do | Don't |
|----|-------|
| Structured JSON logs to `stdout` / `stderr` | Scatter `console.log("here")` with no context |
| One correlation id per request/job | Log unrelated events with no way to tie them together |
| Log **outcome + reason + ids** at boundaries | Log full request bodies or compensation numbers |
| Use `error` level for failures, `warn` for degraded paths | Log every enrichment cache hit |
| Redact or hash user-identifying free text | Ship offer letter content to logs |

On Vercel, server-side `console.info`, `console.warn`, and `console.error` appear in **Runtime Logs** for each deployment (filter by route/function). That is sufficient for MVP incident response. Trigger.dev captures stdout from task runs separately — use the same log shape there.

---

## Step 1 — Create a small logging module

Add `lib/logging/logger.ts` (name can vary; keep it centralized).

**Requirements:**

1. **Structured output** — one JSON object per line, e.g.:

   ```json
   {"level":"error","msg":"report_generate_failed","requestId":"…","userId":"…","workspaceId":"…","reportRunId":"…","code":"quota_exceeded","durationMs":42,"ts":"2026-06-07T12:00:00.000Z"}
   ```

2. **Levels:** `debug` (dev only), `info`, `warn`, `error`.

3. **Context object** — typed helpers for common ids:
   - `requestId` / `correlationId`
   - `userId` (uuid only)
   - `workspaceId`, `offerId`, `reportRunId`, `decisionPassId`
   - `taskId`, `triggerRunId` (Trigger.dev)
   - `route`, `action`, `eventType` (Stripe)
   - `provider`, `category` (enrichment)
   - `durationMs`, `status`, `failureCode`

4. **Environment gate** — `debug` only when `NODE_ENV !== 'production'` or `LOG_LEVEL=debug`.

5. **Redaction helper** — `redact(value)` strips/truncates strings > N chars; never pass `input.text` from parse-offer into logs.

6. **Child loggers** — `logger.child({ requestId, userId })` so handlers don't repeat context.

7. **No client bundle leakage** — logger must be server-only (`import "server-only"` or only import from server modules).

Optional: `lib/logging/request-context.ts` using `AsyncLocalStorage` to attach `requestId` at API route / Server Action entry (generate uuid with `crypto.randomUUID()`).

---

## Step 2 — Correlation IDs

Every user-facing failure should be traceable in one grep.

| Entry surface | Set correlation id |
|---------------|-------------------|
| API routes (`app/api/**/route.ts`) | `requestId` at start of handler; include in JSON response on 5xx as `errorId` (not on 4xx auth/quota unless useful) |
| Server Actions (`app/(app)/workspace/actions.ts`) | `actionRequestId` per invocation |
| Trigger tasks (`trigger/*.ts`) | `triggerRunId` from Trigger metadata if available, else generate; always pass `reportRunId` / `workspaceId` from payload |
| Stripe webhook | `stripeEventId` + `eventType` |

Document in code comments: *"Give users `errorId` from the API response when asking them to report issues."*

---

## Step 3 — Critical surfaces (instrument these)

### P0 — Billing & money

| File | Log |
|------|-----|
| `app/api/stripe/checkout/route.ts` | Checkout session created; validation failures; Stripe API errors |
| `app/api/stripe/webhook/route.ts` | Event received (id + type only); idempotent skip; pass created; refund/failure handlers |
| `lib/billing/stripe-ledger.ts` | Each branch outcome; DB errors on insert/update |
| `lib/billing/report-run-quota.ts` | RPC `reserve_full_report_run` / `consume_full_report_quota` success and mapped errors (`quota_exceeded`, etc.) |

### P0 — Report pipeline (core product)

| File | Log |
|------|-----|
| `app/api/reports/generate/route.ts` | Entitlement denial; reserve RPC result; dispatch task id |
| `lib/trigger/dispatch.ts` | Task trigger/triggerAndWait failures; idempotency key used for full report |
| `trigger/generate-full-report.ts` | Start, enrichment wait outcome, final status |
| `trigger/offer-tasks.ts` | `executeFullReportJob` phases: load offers, enrichment, snapshot, persist, quota consume |
| `trigger/run-full-enrichment.ts` | Batch plan size; per-category hard-fail vs degraded |
| `trigger/fetch-enrichment-category.ts` | Category + provider; failures with `failureCode` |
| `app/(app)/report/[reportRunId]/page.tsx` | Only if snapshot missing/invalid (warn) — avoid noisy SSR logs |

### P0 — Auth & account safety

| File | Log |
|------|-----|
| `proxy.ts` | Auth redirect loops (warn); avoid logging every authed request |
| `app/auth/callback/route.ts` | OAuth exchange failure |
| `app/api/account/delete/route.ts` | Deletion started/completed/failed |
| `lib/account/delete-account.ts` | Audit event failures; auth delete failures (no email in log) |

### P1 — AI & user mutations

| File | Log |
|------|-----|
| `app/api/parse-offer/route.ts` | Parse started/completed/failed; **log char count, not text** |
| `app/api/negotiation/generate/route.ts` | Entitlement + dispatch outcome |
| `app/api/exports/generate/route.ts` | Same |
| `lib/ai/gemini.ts`, `report-narrative.ts`, `negotiation-script.ts`, `ai-export.ts` | Provider errors, empty model response, latency; never log prompts |
| `app/(app)/workspace/actions.ts` | `error` on thrown failures with `action` name + workspaceId; avoid logging every successful create |

### P1 — Enrichment providers

| File | Log |
|------|-----|
| `lib/enrichment/production-provider.ts` | Cache miss fallbacks (warn); hard failures (error); Apify/Finnhub timeout |
| `lib/enrichment/scrapers/apify.ts` | Actor run id if available; scrape failure reason |
| `lib/enrichment/orchestrate.ts` | Hard-fail category set |

### P2 — Helpful but lower priority

- `app/(app)/workspace/[workspaceId]/page.tsx` — data load failures
- `lib/supabase/server.ts` / `admin.ts` — only if adding a thin wrapper for repeated auth failures (optional)

**Skip:** Marketing pages, static demo math, unit-test-only paths, RSC components with no failure branches.

---

## Step 4 — What to log (patterns)

### API route template

```ts
const requestId = crypto.randomUUID();
const log = logger.child({ requestId, route: "api/reports/generate" });

try {
  log.info("report_generate_started", { userId, workspaceId });
  // ...
  log.info("report_generate_dispatched", { reportRunId, taskId, durationMs });
  return NextResponse.json({ reportRunId, taskId });
} catch (err) {
  log.error("report_generate_failed", {
    userId,
    workspaceId,
    error: err instanceof Error ? err.message : "unknown",
  });
  return NextResponse.json({ error: "…", errorId: requestId }, { status: 500 });
}
```

### Trigger task template

```ts
const log = logger.child({ task: "generate-full-report", reportRunId, workspaceId });
log.info("task_started");
// on failure:
log.error("task_failed", { failureCode, step: "enrichment" });
```

### Stripe webhook

- `info` on accepted event: `{ stripeEventId, eventType }`
- `warn` on ignored/unsupported event
- `error` on DB or signature failure (never log raw body)

### Server Action

- Wrap top-level `catch` or log before `throw new Error` with `action` name
- Do not change user-visible error messages unless adding `errorId` in a structured return type (optional)

---

## Step 5 — Privacy & compliance

**Never log:**

- Offer letter text (`parse-offer` body)
- Negotiation email drafts
- Full `report_snapshot` JSON
- `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, Stripe secrets
- User email (uuid is enough)

**OK to log:**

- UUIDs, enums, status strings, counts, durations
- Stripe event id + type (not full object)
- Truncated error messages from providers (max 200 chars)
- `failure_code` columns already used in DB

---

## Step 6 — Vercel-specific notes

1. **Runtime Logs** — Vercel → Project → Logs → Runtime. Filter by route (`/api/reports/generate`) or search JSON `reportRunId`.
2. **No extra deps required** — structured `console.*` is enough for Hobby/Pro MVP.
3. **`after()`** — For non-critical audit trails (e.g. slow analytics), use `after()` from `next/server` so logging doesn't block the response (see Vercel React best practices §3.10). Do **not** defer error logs that explain a failed response.
4. **Edge vs Node** — This app uses Node for Supabase/Trigger; keep logger Node-compatible.
5. **Production log level** — Default `info` in production; allow `LOG_LEVEL=warn` to reduce noise.

---

## Step 7 — Trigger.dev

- Trigger runs already show stdout in the Trigger dashboard.
- Use the **same JSON schema** as Vercel logs so grepping across systems is consistent.
- Include `reportRunId` on every report/enrichment task log line.

---

## Step 8 — Testing

1. Unit test `lib/logging/logger.ts`: redaction, JSON shape, debug gated off in production.
2. Do not assert on `console` in every integration test — mock the logger module where needed.
3. Manual smoke: trigger one intentional 401 and one 500 in dev; confirm single JSON line per event in terminal.

---

## Step 9 — Verification before done

Run and report results:

```bash
npm test
npx tsc --noEmit
npm run lint
npm run build
```

Manually confirm at least one log line is emitted (or mocked) in tests for:

- [ ] `reserve_full_report_run` failure path
- [ ] Stripe webhook handler
- [ ] `executeFullReportJob` failure path

---

## Deliverables checklist

- [ ] `lib/logging/logger.ts` (+ optional `request-context.ts`)
- [ ] P0 surfaces instrumented (billing, reports, auth/delete)
- [ ] P1 surfaces instrumented (AI routes, enrichment warnings)
- [ ] Correlation id returned on 5xx API responses where applicable
- [ ] No secrets or offer text in logs (grep audit)
- [ ] Short operator doc section in `docs/implementation/LOGGING_AUDIT.md`:
  - How to find logs on Vercel
  - Example searches (`reportRunId`, `errorId`, `stripeEventId`)
  - What each `msg` code means

---

## Anti-patterns (reject these)

- Adding Sentry/Datadog "while we're here"
- Logging full `request.json()` on every route
- Client-side `console.error` for server failures users can't act on
- Different log formats in API vs Trigger (makes incidents harder)
- Logging adjusted salary or compensation fields

---

## Suggested implementation order

1. Logger module + types
2. Stripe webhook + checkout (money path)
3. Report generate API → dispatch → `generate-full-report` → `offer-tasks`
4. Account delete
5. Parse / negotiation / export APIs
6. Enrichment provider warnings
7. Server Actions error wrapper (single helper, not 20 copy-pastes)
8. `LOGGING_AUDIT.md` summary

---

## Success criteria

An operator can answer these from logs alone:

1. *Which user/workspace/report run failed?*
2. *Did billing quota, enrichment, AI, or DB cause it?*
3. *Was it retried / idempotent skip / degraded success?*
4. *What `errorId` should the user paste into support?*

No third-party dashboard required beyond Vercel + Trigger.dev.
