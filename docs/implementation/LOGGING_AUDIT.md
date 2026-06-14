# Logging Audit and Operator Reference

This document serves as the primary operational reference for monitoring, tracing, and debugging the **What's My Offer** application in production.

---

## 1. Overview

What's My Offer uses **structured JSON logging** streamed directly to `stdout`/`stderr`. This allows operators to easily query, parse, and aggregate logs without requiring heavy third-party APM agents (like Sentry or Datadog) or custom npm packages.

### Code Constraints
* **No Raw `console.log`:** Server-side code must use `import { logger } from "@/lib/logging/logger"` or child loggers created via `logger.child({...})`. Direct console usage is restricted to `lib/logging/logger.ts`.
* **Single-line Output:** Each log statement emits a single line of stringified JSON, perfect for ingestion by log routers (Vercel, AWS CloudWatch, Axiom, etc.).

---

## 2. Where to Find Logs

1. **API / Server Actions:** Emitted during request-response lifecycles, viewable in the **Vercel Runtime Logs** dashboard.
2. **Background / Scheduled Tasks:** Emitted during Trigger.dev worker runs, viewable inside the **Trigger.dev Run Console** or consolidated log streams.

---

## 3. LOG_LEVEL Configuration

You can control verbosity using the `LOG_LEVEL` environment variable in Vercel and Trigger.dev:

| Level | Priority | Default Behavior |
|-------|----------|------------------|
| `debug` | 0 | Default in local development (`NODE_ENV === "development"`) |
| `info` | 1 | Default in production (`NODE_ENV === "production"`) |
| `warn` | 2 | Only logs warnings and errors |
| `error` | 3 | Only logs critical errors |

To change verbosity, set `LOG_LEVEL=debug` (or `info`, `warn`, `error`) in the environment.

---

## 4. Correlation Fields

Every JSON log output includes metadata context keys to correlate events across routes and background tasks:

* `requestId`: A unique UUID generated at the entry of every API route.
* `errorId`: Returned in HTTP 500 responses. This matches the corresponding `requestId`, enabling direct trace lookup.
* `userId`: The Supabase authentication user UUID.
* `workspaceId`: The workspace UUID.
* `reportRunId`: The report run UUID.
* `triggerRunId`: The Trigger.dev execution run UUID (e.g. `ctx.run.id`).
* `stripeEventId`: The unique Stripe webhook event ID.

---

## 5. Critical Message Index

All messages are logged under the `"msg"` JSON key. The table below lists critical messages and when they occur:

| `msg` | Level | Component / When |
|-------|-------|------------------|
| `stripe_checkout_started` | `info` | Checkout API — Start of Stripe checkout flow |
| `stripe_checkout_created` | `info` | Checkout API — Stripe session successfully created |
| `stripe_checkout_failed` | `error` | Checkout API — Error creating Stripe session |
| `stripe_webhook_received` | `info` | Webhook API — Incoming Stripe webhook event |
| `stripe_webhook_signature_failed`| `error` | Webhook API — Stripe signature verification failed |
| `report_generation_requested` | `info` | Reports API — Request to generate report |
| `report_generation_dispatched` | `info` | Reports API — Trigger task successfully queued |
| `report_generation_failed` | `error` | Reports API — Error dispatching Trigger task |
| `report_task_started` | `info` | Trigger task — `generate-full-report` task started |
| `report_task_completed` | `info` | Trigger task — `generate-full-report` task completed |
| `report_task_failed` | `error` | Trigger task — `generate-full-report` task failed |
| `report_job_step_started` | `info` | Report run — Step in pipeline execution started |
| `report_job_step_completed` | `info` | Report run — Step in pipeline execution completed |
| `offer_parsing_started` | `info` | Parse API — API route received offer text for parsing |
| `offer_parsing_completed` | `info` | Parse API — Parser successfully processed text |
| `offer_parsing_failed` | `error` | Parse API — Parser failed or threw an error |
| `negotiation_generation_requested`| `info` | Negotiation API — Request to generate negotiation script |
| `negotiation_generation_failed` | `error` | Negotiation API — Script generation request failed |
| `export_generation_requested` | `info` | Exports API — Request to generate PDF/table export |
| `export_generation_failed` | `error` | Exports API — Export generation failed |
| `gemini_call_succeeded` | `info` | AI Provider — Successful Gemini API response |
| `gemini_call_failed` | `error` | AI Provider — Gemini API error or timeout |
| `workspace_action_failed` | `error` | Server Action — Failure in workspace action helper |
| `enrichment_batch_started` | `info` | Cache / Batch — Enrichment batch process started |
| `enrichment_category_degraded` | `warn` | Enrichment cache — Category fetch failed, using fallback |
| `enrichment_category_hard_failed`| `error` | Enrichment cache — Ingest failed for critical category |
| `report_snapshot_invalid` | `warn` | Page Load — Completed report has empty rankings/offers |
| `parse_offer_task_started` | `info` | Trigger task — `parse-offer-ephemeral` started |
| `parse_offer_task_completed` | `info` | Trigger task — `parse-offer-ephemeral` completed |
| `parse_offer_task_failed` | `error` | Trigger task — `parse-offer-ephemeral` failed |
| `negotiation_task_started` | `info` | Trigger task — `generate-negotiation-script` started |
| `negotiation_task_completed` | `info` | Trigger task — `generate-negotiation-script` completed |
| `negotiation_task_failed` | `error` | Trigger task — `generate-negotiation-script` failed |
| `ai_export_task_started` | `info` | Trigger task — `generate-ai-export` started |
| `ai_export_task_completed` | `info` | Trigger task — `generate-ai-export` completed |
| `ai_export_task_failed` | `error` | Trigger task — `generate-ai-export` failed |
| `tier1_refresh_started` | `info` | Trigger task — `refresh-enrichment-cache` started |
| `tier1_refresh_completed` | `info` | Trigger task — `refresh-enrichment-cache` completed |
| `tier1_refresh_failed` | `error` | Trigger task — `refresh-enrichment-cache` failed |
| `company_scrape_refresh_started` | `info` | Trigger task — `refresh-company-scrapes` started |
| `company_scrape_refresh_completed`| `info` | Trigger task — `refresh-company-scrapes` completed |
| `company_scrape_refresh_failed` | `error` | Trigger task — `refresh-company-scrapes` failed |
| `tier1_refresh_batch_started` | `info` | Enrichment Ingest — Bulk refresh of Tier-1 cache started |
| `tier1_refresh_batch_completed`| `info` | Enrichment Ingest — Bulk refresh of Tier-1 cache completed |
| `tier1_refresh_batch_failed` | `error` | Enrichment Ingest — Bulk refresh of Tier-1 cache failed |
| `company_scrape_refresh_batch_started`| `info` | Enrichment Ingest — Bulk scrape of companies started |
| `company_scrape_refresh_batch_completed`| `info` | Enrichment Ingest — Bulk scrape of companies completed |
| `company_scrape_refresh_batch_failed`| `error` | Enrichment Ingest — Bulk scrape of companies failed |
| `api_ninjas_http_error` | `warn` | Enrichment API — Non-OK HTTP response from API Ninjas |
| `finnhub_http_error` | `warn` | Enrichment API — Non-OK HTTP response from Finnhub |

---

## 6. Example Operational Queries

Since logs are raw JSON strings, you can run powerful queries using `grep` or log query interfaces (like CloudWatch Insights or Vercel log filters):

### Filter logs by user ID
```bash
grep '"userId":"00000000-0000-0000-0000-000000000000"' app-logs.json
```

### Trace request failures using requestId or errorId
```bash
grep '"requestId":"a63b-..."' app-logs.json
```

### Find all failed enrichment provider calls
```bash
grep -E 'api_ninjas_http_error|finnhub_http_error' app-logs.json
```

### Filter all error-level logs
```bash
grep '"level":"error"' app-logs.json
```

### Find all occurrences of quota exceeded
```bash
grep '"msg":"quota_exceeded"' app-logs.json
```

---

## 7. What We Never Log (Privacy Hardening)

To protect user confidentiality and prevent leakage of sensitive data or secrets:

* **No Raw Content:** Never log raw offer letter text, PDF contents, or negotiation drafts.
* **No Full Prompts:** Do not print the full string prompts generated or sent to Gemini.
* **No User PII:** Never print email addresses or full names in log details.
* **No API Keys or Secrets:** Do not dump URL parameters or request headers containing authorization tokens.
* **No Full Snapshot Payloads:** Never print the full `report_snapshot` object. Instead, log lengths, row counts, and structural status.
