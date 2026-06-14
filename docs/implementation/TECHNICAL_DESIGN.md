# What's My Offer - Master Technical Design

**Version:** 2.0  
**Status:** Ready for implementation planning  
**Last updated:** 2026-06-06

---

## 1. System Overview

What's My Offer is a Next.js application that helps US professionals compare their current job and up to five competing offers. It combines deterministic compensation math, live enrichment, and AI-generated decision support into user-initiated report snapshots.

The system is optimized for:

- Sensitive user data.
- Paid, quota-limited report generation.
- High-confidence math.
- Clear human review of AI-parsed fields.
- Durable enrichment and AI workflows.
- Hard deletion when users finish their decision journey.

## 2. Stack

- **Frontend:** Next.js 16 App Router, React 19, TypeScript.
- **Styling:** Tailwind CSS 4 with existing tokens.
- **Database/Auth:** Supabase Auth and Postgres.
- **Background tasks:** Trigger.dev v3.
- **Payments:** Stripe Checkout Sessions.
- **AI:** AI SDK/provider abstraction, Gemini initial model family.
- **Hosting:** Vercel.

## 3. Architecture Diagram

```mermaid
flowchart TD
    Browser[User Browser] --> Next[Next.js App]
    Next --> UserScoped[User-Scoped Supabase Client]
    UserScoped --> RLS[Postgres RLS]
    RLS --> DB[(Supabase Postgres)]

    Next --> StripeCheckout[Stripe Checkout]
    StripeWebhook[Stripe Webhook] --> Entitlements[Entitlement Reconciliation]
    Entitlements --> ServiceRole[Service Role Client]
    ServiceRole --> DB

    Next --> ParseApi[Ephemeral Parse API]
    ParseApi --> AI[AI Provider Layer]
    AI --> ParseOutput[Structured Parse Output]
    ParseOutput --> UserScoped

    Next --> Trigger[Trigger.dev Tasks]
    Trigger --> Enrichment[Live Enrichment Providers]
    Trigger --> AI
    Trigger --> ServiceRole
```

## 4. Data Access Model

All product mutations are server-mediated, but normal user CRUD should not bypass RLS.

### Normal User Mutations

Examples:

- Create workspace.
- Add or edit offer.
- Update priority weights.
- Confirm parsed fields.
- Mark report stale.

Flow:

1. Client submits to Server Action/API route.
2. Server validates session and input.
3. Server checks business rules such as offer limits.
4. Server uses a user-scoped Supabase server client.
5. RLS enforces ownership.

### Privileged Mutations

Examples:

- Stripe webhook updates entitlement ledger.
- Trigger.dev writes report snapshots.
- Trigger.dev writes `enrichment_cache` via service role (users cannot read this table).
- Permanent account deletion.

These may use the service role key, but each path must be narrow, auditable, and protected from arbitrary client-directed writes.

## 5. Monetization and Entitlements

The product uses a one-time `$15` Decision Pass (launch; 50% off $30).

Decision Pass properties:

- 90-day access window.
- **10** completed paid full-report generations per pass by default.
- Free teaser reports do not count.
- Failed full-report generations do not count.
- When quota is exhausted, the user purchases a new Decision Pass — no separate top-up product.

### Quota idempotency

Quota must not double-increment on Trigger.dev retries or duplicate persist steps.

1. `report_runs.quota_consumed_at` is set in the same transaction as `consumed_quota = true`.
2. `lib/billing/consume-quota.ts` updates only rows where `consumed_quota = false`.
3. `decision_passes` row is locked with `FOR UPDATE` before incrementing `report_runs_used`.
4. Increment runs only when the report run update returns a row.

### Stripe webhook idempotency

Insert into `processed_stripe_events` before applying entitlement side effects. Skip processing when `stripe_event_id` already exists.

### Stripe Flow

```mermaid
sequenceDiagram
    participant User
    participant App as Next.js
    participant DB as Supabase
    participant Stripe

    User->>App: Unlock full report
    App->>DB: Create pending checkout/entitlement record
    App->>Stripe: Create Checkout Session with metadata
    Stripe-->>User: Hosted checkout
    Stripe->>App: Signed checkout.session.completed webhook
    App->>Stripe: Verify signature
    App->>DB: Activate Decision Pass entitlement
    User->>App: Generate paid report
```

Access is derived from active entitlement records. Do not rely on a single mutable `has_pass` boolean.

## 6. Report Generation

### Teaser (free)

Teaser generation is a **Server Action** — not a Trigger.dev task.

1. Validate workspace ownership (user-scoped Supabase client).
2. Read `enrichment_cache` via service role; compute derived metrics only.
3. Run deterministic adjusted-value math.
4. Insert `report_runs` with `run_kind = 'teaser'`, `status = 'completed'`, `decision_pass_id = NULL`, `consumed_quota = false`.
5. Return derived rankings to the client — never raw cache rows.

### Paid full report

Full reports are explicit, paid, user-initiated snapshots.

```mermaid
stateDiagram-v2
    [*] --> DraftInputs
    DraftInputs --> TeaserReady
    TeaserReady --> Paywalled
    Paywalled --> FullReportRequested
    FullReportRequested --> Enriching
    Enriching --> Generating
    Generating --> Completed
    Enriching --> Failed
    Generating --> Failed
    Completed --> Stale: user edits inputs
    Stale --> FullReportRequested: user reruns
```

Report run rules:

- Reserve or create a report run attempt when the user starts generation.
- Validate active Decision Pass and remaining quota.
- Run full live enrichment.
- Run deterministic math.
- Generate AI narrative/negotiation guidance.
- Persist snapshot and consume quota only on success.
- On failure, preserve retry state and do not consume quota.
- If inputs change afterward, display the previous report with a stale-input banner and rerun CTA.

## 7. Offer Parsing

Parsing is ephemeral in our infrastructure.

Flow:

1. User submits pasted text or PDF/object to backend.
2. Backend passes content to AI provider.
3. Provider returns structured output.
4. Backend discards the source input.
5. User reviews structured fields.
6. Confirmed fields are saved.

No app-owned storage may persist the original file or raw extracted text.

Provider-side temporary document processing and standard provider retention are acceptable when disclosed.

### Field Metadata Contract

Every parsed or edited field should be representable as:

```typescript
type OfferFieldState = "known" | "unknown" | "needs_review";
type OfferFieldSource = "manual" | "parsed" | "enriched" | "system";

interface OfferFieldValue<T = unknown> {
  value: T | null;
  state: OfferFieldState;
  source: OfferFieldSource;
  confidence?: number;
  reviewedAt?: string;
}
```

`0` is a value, not a missing-data marker.

## 8. Database Shape

Use a hybrid schema.

Relational tables handle ownership, access, quota, report runs, and core fields. Versioned JSONB handles flexible field metadata and snapshots.

Core table groups:

- `users`
- `workspaces`
- `offers`
- `decision_passes`
- `stripe_checkout_sessions`
- `report_runs`
- `enrichment_cache` (backend-only; no user RLS access — service role via Trigger.dev)
- `company_entities` (backend-only scraper ID resolution)
- `processed_stripe_events` (backend-only webhook idempotency)
- `audit_events`
- `waitlist_signups`

Public user-derived outcome pages are out of scope for v1. Do not create automatic public negotiation outcome publishing.

## 9. Enrichment

V1 launches with full live enrichment for paid full reports.

Provider categories:

- Tax.
- Cost of living.
- Salary benchmarking.
- Benefits benchmarking.
- Company health.
- News and macro.
- Local economy.
- Quality of life.
- Healthcare access.
- Schools/family signals.

Teaser reports should use cheap cached/basic enrichment. Full live enrichment runs only after payment and report-generation confirmation.

Provider results should include provider name, version/source date, fetched timestamp, confidence/quality metadata, and raw payload only when it is safe and licensed to store.

## 10. AI Layer

Use an internal provider abstraction backed by the AI SDK or a Gemini-capable adapter.

Initial model routing:

- Lightweight teaser copy and simple structured tasks: cost-efficient Flash Lite-class Gemini model, such as `gemini-3.1-flash-lite-preview` where available and quality is sufficient.
- Structured document parsing: start with a Flash Lite-class model for cost tests; promote to Flash-class model if extraction quality is insufficient.
- Paid report narrative and negotiation generation: Flash-class model, such as `gemini-3.5-flash` or current equivalent, when quality requires stronger synthesis.

Implementation must verify current model IDs before coding. Store model/provider metadata in report snapshots.

Use structured output schemas rather than manual JSON parsing.

Parsing uses `generateObject` from the AI SDK with Zod schemas — not `generateText` with `output` options.

Model IDs are centralized in `lib/ai/provider.ts` (e.g. `MODEL_PARSE_LITE`, `MODEL_NARRATIVE`).

## 10.1 Auth middleware

See [`ARCHITECTURE.md`](ARCHITECTURE.md) — `middleware.ts` protects `/dashboard`, `/workspace`, and `/report` with Supabase SSR cookie validation.

## 11. Trigger.dev Tasks

Blueprint: [`TRIGGER_TASKS.ts`](TRIGGER_TASKS.ts) and [`trigger.config.blueprint.ts`](trigger.config.blueprint.ts).

**Agent skills (read all six before Task 10):** `trigger-setup`, `trigger-config`, `trigger-tasks`, `trigger-agents`, `trigger-realtime`, `trigger-cost-savings` — see [`SKILLS.md`](SKILLS.md).

| Task ID | Pattern | Purpose |
|---------|---------|---------|
| `parse-offer-ephemeral` | Prompt chaining (`trigger-agents`) | Ephemeral PDF/text → structured fields; no raw persistence |
| `fetch-enrichment-category` | Parallel worker | One enrichment category; delegates to `lib/enrichment/providers.ts` |
| `run-full-enrichment` | Orchestrator-workers | `batch.triggerByTaskAndWait` across 10 categories |
| `generate-full-report` | Orchestrator + gates | Validate pass/quota → enrichment → math → narrative → persist; idempotent per `reportRunId` |
| `generate-negotiation-script` | AI generation | Negotiation email draft |
| `generate-ai-export` | AI export | PDF/table/brief from completed snapshot |
| `refresh-enrichment-cache` | `schedules.task` cron | Monthly Tier 1 government/bulk refresh |
| `refresh-company-scrapes` | `schedules.task` cron | Weekly Apify Glassdoor/Blind/Levels/Layoffs |

Realtime UX: `metadata` progress + `tags` (`user_{id}`, `report_{id}`) on report tasks; frontend subscribes per `trigger-realtime` (`runs.subscribeToRun`, public access tokens).

Task requirements (from `trigger-tasks` + `CONVENTIONS.md`):

- Use `@trigger.dev/sdk` with `schemaTask` for validated payloads.
- Use `idempotencyKeys` on `generate-full-report` triggers.
- Set `maxDuration` on long-running tasks (`trigger-cost-savings`).
- Check `result.ok` before accessing `result.output`.
- Never use `Promise.all` with `triggerAndWait()` or `wait.*`.
- Use `AbortTaskRunError` when enrichment fails — do not consume quota.
- Do not consume report quota until snapshot persistence succeeds.

Local automated tests mock Trigger.dev SDK and external providers. Dev tunnel smoke tests are optional/manual.

## 12. Testing Strategy

Implementation must follow TDD.

Required test categories:

- Unit tests for adjusted value math.
- Unit tests for offer field metadata validation.
- Unit tests for entitlement/quota calculation.
- Integration tests for server-mediated CRUD with user-scoped RLS.
- Integration tests proving service-role endpoints reject unauthorized input.
- Stripe webhook signature and idempotency tests.
- Report run success/failure quota tests.
- Trigger task tests with mocked SDK/providers.
- Deletion flow tests for hard delete and Auth user deletion boundary.
- Integration tests for report lifecycle and stale banner state (no Playwright/E2E in MVP).

## 13. Security and Audit

Minimal audit events should be stored without offer payloads.

Audit event examples:

- Checkout created.
- Entitlement activated.
- Report generation started/completed/failed.
- New Decision Pass purchased after quota exhaustion.
- Account deletion requested/completed.
- Privileged workflow failure.

Embedded warnings must appear near tax math, negotiation copy, and AI-generated report recommendations. The product is educational decision support, not tax, legal, or financial advice.

## 14. Deployment Notes

- Vercel hosts Next.js.
- Supabase secrets stay server-only.
- Stripe webhook secret stays server-only.
- AI provider keys stay server-only unless using platform-managed gateway auth.
- Trigger.dev environment variables must be synced/configured per environment.
- `npm run build` is required before deployment.

## 15. Intentional Exclusions

- No direct browser writes to product tables.
- No app-side storage of offer letters or raw extracted text.
- No subscription billing in v1.
- No user-derived public negotiation outcome pages in v1.
- No mobile workspace in v1.
- No custom admin UI in v1.
