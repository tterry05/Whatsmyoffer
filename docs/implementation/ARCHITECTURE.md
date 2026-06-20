# Architecture

## Trajectory

This repository is the **full What's My Offer application** — marketing site and authenticated product in one repo.

| Phase | Scope | Status |
|-------|-------|--------|
| Marketing | Homepage, demo personas, SEO guides/compare pages, legal | **Shipped** — evolves with product ([`VISION.md`](../VISION.md)) |
| Core product | Supabase Auth, workspaces, offers, ephemeral parse, teaser reports | **Shipped** — single-workspace enforced |
| Monetization & reports | Decision Pass (Stripe), full reports (Trigger.dev), enrichment pipeline | **Shipped** — 29 sources, API Ninjas cache-first |
| Post-offer tools | Negotiation scripts, AI export, account deletion, stale report warnings | **Shipped** |
| Workspace UX v2 | Map-first dashboard, 8-category priority sliders, weighted adjusted value | **Partial** — map exists; not yet 10× landing ([`STATUS.md`](../STATUS.md)) |
| Enrichment v3 | 15–20+ sources, cron ingest, no Walk Score, no seed TS files | **Shipped** — see [`ENRICHMENT_DATA.md`](ENRICHMENT_DATA.md), [`CURRENT_STATE.html`](../CURRENT_STATE.html) |

## Runtime Stack

- Next.js 16 App Router and React 19.
- Tailwind CSS 4 and existing design tokens.
- Supabase Auth and Postgres.
- Trigger.dev v3 for durable background tasks.
- Stripe Checkout Sessions for the one-time Decision Pass.
- AI SDK/provider abstraction with Gemini as the initial model family.
- Vercel hosting.

## Route Boundaries

```text
app/
  (marketing)/
    page.tsx
    privacy/page.tsx
    terms/page.tsx
  (app)/
    login/page.tsx
    layout.tsx
    workspace/page.tsx
    workspace/[workspaceId]/page.tsx
    workspace/actions.ts
    report/[reportRunId]/page.tsx
    settings/page.tsx
  proxy.ts
  api/
    stripe/checkout/route.ts
    stripe/webhook/route.ts
    parse-offer/route.ts
    reports/generate/route.ts
    negotiation/generate/route.ts
    exports/generate/route.ts
    account/delete/route.ts
```

Public marketing pages remain mostly Server Components. Workspace pages use Server Components for initial data and client islands only for forms, sliders, maps, and other browser-only interactions.

## Auth middleware

`proxy.ts` at the repo root protects authenticated product routes using `@supabase/ssr` (Next.js 16 convention; replaces the older `middleware.ts` name).

| Setting | Value |
|---------|-------|
| **Matcher** | `/workspace/:path*`, `/report/:path*`, `/settings/:path*`, `/login` |
| **Session** | `createServerClient` with cookie get/set on request/response |
| **Validation** | `supabase.auth.getUser()` — reject stale JWTs |
| **Unauthenticated** | Redirect to `/login?next={pathname}` |
| **Authenticated on `/login`** | Redirect to `/workspace` (or `?next=` target) |

Marketing routes (`/`, `/privacy`, `/terms`) and API routes remain outside the matcher. API routes validate auth per-handler (Server Actions inherit session from cookies).

## Marketing and product surfaces

Landing and authenticated product live in one repo and **co-evolve** per [`VISION.md`](../VISION.md). The landing map is a **tease**; the workspace map is the **primary product surface** at 10× depth.

| Landing (tease) | Product (real) |
|-----------------|----------------|
| Persona demo map, marketing sections | `app/(app)/` map-first workspace, report, negotiate |
| `InteractivePersonaMap`, `UsOfferMap` patterns | `WorkspaceOfferMap` + expanded drill-down |
| Demo personas in `lib/data.ts` | User offers from Supabase |

Users may land on the demo, sign in, and enter a single workspace for their decision journey.

## Data Access Boundary

The app uses **server-mediated mutations**. Browser components do not write directly to Supabase for product data.

Normal user-owned CRUD:

- Browser submits to Server Actions or API routes.
- Server validates the request and business rules.
- Server uses a user-scoped Supabase server client.
- RLS remains active as defense in depth.

Privileged workflows:

- Stripe webhooks.
- Trigger.dev enrichment/report tasks.
- Entitlement ledger maintenance.
- Account hard deletion.
- Operational support jobs.

Privileged workflows may use the Supabase service role key, but each service-role path must be narrow, auditable, and unavailable to arbitrary client input.

## Data Model

The storage model is hybrid:

- Relational columns for identity, ownership, access, report state, core offer fields, and lookup-heavy values.
- Versioned JSONB for flexible offer field metadata, parse provenance, enrichment payloads, and report snapshots.
- RLS on every exposed public table.
- Explicit grants for exposed tables.

Key domain groups:

- `users` extends Supabase Auth users — **one workspace per user in v1**.
- `offers` stores core offer identity and normalized report fields.
- `offer_field_values` or versioned JSONB stores field state, value, source, confidence, and review state.
- `decision_passes` records paid access windows.
- `report_runs` records teaser and paid full report attempts and completed snapshots.
- `enrichment_cache` and `company_entities` store backend-only provider payloads and scraper ID resolution.
- `processed_stripe_events` deduplicates webhook handling.
- `audit_events` stores minimal security/product events without offer payloads.

## Monetization and Entitlements

The product uses a one-time `$15` Decision Pass (launch; 50% off $30).

- Pass duration: 90 days.
- Default paid full-report generations: **10** per user pass.
- Teaser report does not consume quota.
- Failed full report generation does not consume quota.
- When quota is exhausted, the user purchases a new Decision Pass — no separate top-up product.

Stripe Checkout creates a local pending entitlement/checkout record before redirect. Signed webhooks reconcile the ledger and activate access. Access should be derived from active entitlements rather than a single mutable boolean on `users`.

## Report Lifecycle

Reports are not automatically regenerated after every edit.

```mermaid
flowchart TD
    Inputs[Workspace Inputs] --> Teaser[Free Teaser]
    Teaser --> Paywall[Decision Pass]
    Paywall --> Generate[User Starts Full Report]
    Generate --> Enrich[Full Live Enrichment]
    Enrich --> Snapshot[Persist Report Snapshot]
    Inputs --> Dirty[Inputs Changed]
    Dirty --> Banner[Stale Report Banner]
    Banner --> Generate
```

Paid report runs:

- Capture the workspace input version.
- Run full live enrichment.
- Generate deterministic math and AI narrative.
- Store a snapshot with model/provider metadata.
- Count against quota only after successful completion.

If inputs change after a report, the last report remains visible with a clear stale-input banner and rerun CTA.

## Offer Parsing

Offer parsing is ephemeral from our application's perspective.

- API receives pasted text or uploaded PDF/object.
- API passes it to the configured AI/provider parser.
- Our app does not persist the source file or raw extracted text.
- Provider-side temporary document processing and standard retention are acceptable if disclosed.
- Parsed structured output is saved only after validation/review.

Every parsed field includes:

- Value.
- State: `known`, `unknown`, or `needs_review`.
- Source: manual, parsed, enriched, or system.
- Confidence.
- Last reviewed timestamp when applicable.

## Enrichment

V1 launches with full live enrichment for paid report generation. Teaser views use cached/basic enrichment to control cost.

Provider classes should isolate each enrichment source:

- Tax.
- Cost of living.
- Salary benchmarks.
- Benefits benchmarks.
- Company health.
- News/macro.
- Local economy.
- Quality of life.
- Healthcare access.
- Schools/family signals.

Hard-fail enrichment categories abort the report run without consuming quota. Degraded categories continue with unknown fields (see `ENRICHMENT_DATA.md` §11).

## Trigger.dev Responsibilities

Blueprint: [`TRIGGER_TASKS.ts`](TRIGGER_TASKS.ts). Config: [`trigger.config.blueprint.ts`](trigger.config.blueprint.ts). Skills: [`SKILLS.md`](SKILLS.md) (all six `trigger-*` skills).

Trigger.dev handles durable, expensive, or retryable work:

- Ephemeral offer parsing (`parse-offer-ephemeral`).
- Enrichment fan-out/fan-in (`run-full-enrichment` → `fetch-enrichment-category` × 10).
- Paid full report orchestration (`generate-full-report` — idempotent per report run).
- Negotiation script generation (`generate-negotiation-script`).
- AI export generation (`generate-ai-export`).
- Scheduled enrichment cache refresh (`refresh-enrichment-cache` — monthly Tier 1).
- Weekly company sentiment scrapes (`refresh-company-scrapes` — Apify Glassdoor/Blind/Levels/Layoffs).
- `enrichment_cache` is not user-readable; only service role + Trigger.dev.

Report progress UI uses `trigger-realtime` (metadata + tags on runs). Trigger.dev tests mock the SDK and providers. Dev tunnel is manual smoke only.

## Rendering and Performance

- Server Components by default.
- Client islands only for interactive state.
- Avoid server waterfalls by starting independent data fetches early.
- Use `next/dynamic({ ssr: false })` for browser-only map components.
- Minimize RSC props crossing into client components.
- Keep AI/provider and Stripe SDK code out of client bundles.

## Current Demo Model

The current demo data remains useful as seed/fixture data:

```text
Persona (lib/data.ts)
  pins, stack, signals, summary

PinProfile (lib/map-data.ts)
  grossPackage + adjustments[] -> adjusted value
```

Future workspace data should replace demo personas behind auth without breaking the marketing demo.
