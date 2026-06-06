# What's My Offer Master Design

**Date:** 2026-06-06  
**Status:** Approved architecture decisions captured  
**Scope:** Product, database, payments, AI, Trigger.dev, and testing design for the authenticated WMO app.

---

## Goal

Build What's My Offer as a desktop-first decision workspace where a user compares their current job and up to five competing offers, unlocks a paid Decision Pass, and generates quota-limited full report snapshots with live enrichment and AI decision support.

## Product Contract

The paid product is a `$29` one-time Decision Pass:

- 90-day access window.
- 5 completed paid full-report generations per pass.
- Failed generations do not consume quota.
- Free teaser reports do not consume quota.
- Extra reruns can be sold as top-ups: **$9 for 3 additional full report generations**.
- Pass expiry prompts the user to export or delete data.

The report is not automatically regenerated on every edit. A completed report remains visible after input edits with a clear stale-input banner and rerun CTA.

No user-derived public negotiation outcome pages ship in v1.

## Architecture

```mermaid
flowchart TD
    Browser[Browser] --> Actions[Next Server Actions and API Routes]
    Actions --> UserClient[User-Scoped Supabase Client]
    UserClient --> RLS[Postgres RLS]
    RLS --> DB[(Supabase Postgres)]

    Actions --> Stripe[Stripe Checkout]
    Stripe --> Webhook[Signed Webhook]
    Webhook --> AdminClient[Service Role Client]
    AdminClient --> DB

    Actions --> Trigger[Trigger.dev]
    Trigger --> Providers[Enrichment and AI Providers]
    Trigger --> AdminClient
```

The browser does not write directly to product tables. Normal user mutations are server-mediated and use a user-scoped Supabase server client so RLS remains active. Service role is reserved for privileged workflows: Stripe webhook reconciliation, Trigger.dev report/enrichment writes, entitlement maintenance, and permanent deletion.

## Data Design

Use a hybrid schema:

- Relational columns for ownership, workspace identity, offer identity, billing, report runs, and core values.
- Versioned JSONB for flexible offer field metadata, parse provenance, enrichment payloads, and report snapshots.

Core tables:

- `users`
- `workspaces`
- `offers`
- `stripe_checkout_sessions`
- `decision_passes`
- `decision_pass_topups`
- `report_runs`
- `enrichment_cache` (backend-only; service role — users never SELECT)
- `audit_events`
- `waitlist_signups`

Every exposed table has RLS enabled. Normal user CRUD policies use `auth.uid()`. Privileged service-role code must still perform explicit app-level authorization.

## Offer Fields

Offer values must distinguish zero from unknown.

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

`0` is valid only when the offer or user explicitly says zero.

## Offer Parsing

Our application never persists source offer letters or raw extracted text.

Allowed flow:

1. Backend API receives pasted text or PDF/object.
2. Backend sends it to the configured AI/provider parser.
3. Provider returns structured output.
4. Backend discards source input.
5. User reviews and confirms parsed fields.
6. Backend stores structured field values and metadata.

Provider-side temporary document processing and standard retention are acceptable when disclosed in privacy copy.

## Report Flow

```mermaid
stateDiagram-v2
    [*] --> Inputs
    Inputs --> Teaser
    Teaser --> Paywall
    Paywall --> PaidGeneration
    PaidGeneration --> Completed
    PaidGeneration --> Failed
    Completed --> Stale: user edits inputs
    Stale --> PaidGeneration: user reruns
```

Full report generation:

- Requires active Decision Pass and remaining quota.
- Runs full live enrichment only after paid generation starts.
- Persists a snapshot with input version, enrichment metadata, model metadata, and output.
- Consumes quota only after successful snapshot persistence.
- Leaves quota unchanged on failure.

## Enrichment

V1 launches with full live enrichment for paid reports:

- Tax.
- Cost of living.
- Salary benchmarking.
- Benefits benchmarking.
- Company health.
- News/macro.
- Local economy.
- Quality of life.
- Healthcare access.
- Schools/family signals.

Teaser uses cheap cached/basic enrichment to control cost.

## AI

Use a provider abstraction through AI SDK-compatible interfaces. Gemini is the initial model family.

Model routing guidance:

- Use a Flash Lite-class model for teaser copy and high-frequency structured tasks when quality is sufficient.
- Use a stronger Flash-class model for paid narrative synthesis and negotiation drafts.
- Verify current model IDs before implementation.
- Store provider/model metadata on report snapshots.
- Use structured output schemas for parsing and report objects.

AI output must be framed as educational decision support, not tax, legal, or financial advice.

## Trigger.dev

Blueprint: [`../TRIGGER_TASKS.ts`](../TRIGGER_TASKS.ts), config: [`../trigger.config.blueprint.ts`](../trigger.config.blueprint.ts).

Skills: read all six Trigger.dev skills in [`../SKILLS.md`](../SKILLS.md) before implementation.

| Task | Role |
|------|------|
| `parse-offer-ephemeral` | Ephemeral parse; structured output only |
| `fetch-enrichment-category` | Per-category enrichment worker |
| `run-full-enrichment` | Fan-out/fan-in across 10 categories |
| `generate-full-report` | Paid snapshot orchestration; idempotent per report run |
| `generate-negotiation-script` | Negotiation draft |
| `generate-ai-export` | Export artifacts from snapshot |
| `refresh-enrichment-cache` | Monthly cron for Tier 1 government/bulk seeds |
| `refresh-company-scrapes` | Weekly Apify Glassdoor/Blind/Levels/Layoffs |

Report UI progress uses `trigger-realtime` (metadata + tags on runs). Cost tuning uses `trigger-cost-savings` before scale.

Automated tests mock Trigger.dev SDK and external providers. Dev tunnel testing is manual smoke testing only.

## Testing

Implementation must follow TDD.

Required coverage:

- Adjusted value math reconciliation.
- Offer field metadata and unknown-vs-zero handling.
- Server-mediated CRUD with user-scoped RLS.
- Service-role boundary tests.
- Stripe entitlement ledger and webhook idempotency.
- Report quota success/failure behavior.
- Stale report banner after input edits.
- Ephemeral parsing behavior.
- Hard deletion and Auth user deletion.
- Trigger.dev tasks with mocked SDK/providers.

## Non-Goals

- Playwright or E2E test suite in MVP (unit + integration only).
- Modifying the public marketing homepage or interactive demo map after the product ships — frozen forever.
- Direct browser writes to product tables.
- Subscription billing in v1.
- App-side storage of raw offer letters or raw extracted text.
- Public SEO pages generated from user negotiation data in v1.
- Mobile workspace in v1.
- Custom admin UI in v1.
