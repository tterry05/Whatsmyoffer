# Conventions

## Code

- TypeScript strict.
- Functional React components.
- Server Components by default.
- Client components only for state, effects, browser APIs, forms, maps, sliders, and interactive report controls.
- Tailwind plus existing design tokens.
- No CSS-in-JS.
- Direct imports; avoid barrel files.
- Small diffs; no drive-by refactors.

## Data Access

Product data writes are server-mediated.

Use this default path:

1. Client component submits to a Server Action or API route.
2. Server validates auth, input shape, business rules, and entitlement state.
3. Server uses a user-scoped Supabase server client.
4. RLS remains active.

Use the service role only for privileged workflows:

- Stripe webhook reconciliation.
- Decision Pass entitlement ledger maintenance.
- Trigger.dev report/enrichment tasks.
- Reads and writes to `enrichment_cache` (users never query this table).
- Teaser enrichment lookups (server computes derived metrics; do not expose raw cache rows to the client).
- Permanent account deletion.
- Operational jobs that cannot run under a user session.

Never expose service role keys to browser code. Never use `NEXT_PUBLIC_` for secrets.

## Supabase and RLS

- Enable RLS on every table in exposed schemas.
- Keep policies scoped to ownership and access model.
- Prefer `(select auth.uid())` in RLS policies for cached evaluation.
- Add indexes for all foreign keys used in RLS joins.
- Normal app CRUD should still pass through RLS, even when called from backend code.
- Service-role paths must perform explicit app-level authorization before mutation.
- Do not put `security definer` functions in exposed schemas.
- If views are exposed, use `security_invoker = true` where supported.

## Offer Field Storage

**Column-first (2026-06-13):** Core and extended offer fields belong in typed Postgres columns. Use JSONB only for parse provenance on report runs, enrichment snapshots, and provider payloads — not as the primary store for business fields.

`lib/offers/field-schema.ts` validates offer input at the application boundary. Field metadata (`known` / `unknown` / `needs_review`) applies to every field whether column or overlay.

Offer values must distinguish missing, unknown, and zero.

Field state:

- `known`: value is usable.
- `unknown`: value is not known and should not be treated as zero.
- `needs_review`: parsed/enriched value needs user confirmation.

Field source:

- `manual`.
- `parsed`.
- `enriched`.
- `system`.

Field metadata should include confidence when produced by AI or enrichment providers.

## Offer Letter Privacy

Our application does not persist uploaded offer files or raw extracted text.

Allowed flow:

1. Backend API receives pasted text or uploaded file/object.
2. Backend passes the content to the configured provider for parsing.
3. Backend receives structured output.
4. Backend discards source input.
5. Backend stores only structured field values and metadata after validation/review.

Provider-side temporary processing and standard provider retention are acceptable only when disclosed in privacy copy.

## Decision Pass and Report Quota

- The paid product is a `$15` one-time Decision Pass (launch; 50% off $30).
- Pass duration is 90 days.
- Paid full-report generation quota is tracked per user pass.
- Default quota is **10** completed full reports per pass.
- Free teaser reports do not count.
- Failed full-report attempts do not count.
- When quota is exhausted, purchase a new Decision Pass — no separate top-up product.
- AI export (`run_kind = 'ai_export'`) and negotiation drafts do **not** consume full-report quota.
- Access should be derived from entitlement records, not a single user boolean.

## Report Snapshots

Full reports are user-initiated snapshots.

- Do not automatically run full report generation after every edit.
- Persist report input version, enrichment version, model metadata, and output.
- If workspace inputs change after a report, keep the report visible but show a stale-input banner and rerun CTA.
- Do not consume quota until a full report completes successfully.

## Enrichment

- Target **15–20+ external sources** per [`VISION.md`](../VISION.md). **20 registered** in `lib/enrichment/source-registry.ts`. **Walk Score is permanently excluded.**
- **All enrichment API keys are required** at launch — see [`ENV_VARS.md`](ENV_VARS.md) and [`SETUP_GUIDE.md`](../SETUP_GUIDE.md#5-enrichment-api-keys).
- API cost: free/open data + pay-per-use/on-demand only — no fixed monthly enrichment SaaS.
- **Tax drag:** `location.totalEffectiveTaxRate` from API Ninjas cache/enrichment is **required** for non-zero tax drag. No legacy state brackets. Workspace rankings read cache via `resolve-offer-math-context.ts`; run `refresh-enrichment-cache` before first use.
- **COL:** Prefer `location.colIndex` from API Ninjas cache (workspace rankings merge via `resolve-offer-math-context.ts`).
- `enrichment_cache` is **backend-only** (service role). Users never read raw cache rows.
- Teaser uses cheap cached/basic enrichment via server-side service-role reads.
- Paid full report uses live enrichment orchestrated by Trigger.dev.
- Company sentiment (Glassdoor, Blind, Levels.fyi) comes from **Apify scrapers** on a schedule and on cache miss — not Gemini web fetch.
- Hard-fail category failures abort the report without consuming quota; degraded categories continue (ENRICHMENT_DATA.md §11).
- Capture provider name, version, fetched timestamp, and confidence/quality metadata where available.
- Keep provider integrations behind narrow interfaces so sources can change without rewriting report logic.
- Locked provider registry: [`ENRICHMENT_DATA.md`](ENRICHMENT_DATA.md) §11.

## AI

- Use an AI SDK/provider abstraction rather than direct provider SDK calls in product code unless a provider feature requires an adapter.
- Gemini is the initial model family.
- Use cost-efficient Flash Lite-class models for high-frequency lightweight work when quality is sufficient.
- Use stronger Flash-class models for paid narratives and negotiation synthesis when needed.
- Use structured output schemas for parsing and report objects.
- Record provider/model metadata on paid report snapshots.
- AI output is decision support, not tax, legal, or financial advice.

## Trigger.dev

- Use `@trigger.dev/sdk`.
- Export tasks from `trigger/`.
- Check `result.ok` before reading `result.output`.
- Do not use `Promise.all` with `triggerAndWait()` or `wait.*` calls.
- Make tasks idempotent.
- Mock Trigger.dev SDK and external providers in local automated tests.
- Use Trigger.dev dev tunnel for manual smoke tests only.

## Adjusted Value

```text
adjusted = grossPackage + tax + COL + benefits + flexCommute
```

The row labeled "Tax drag (modeled)" is a purchasing-power delta, not total income tax.

When changing offer math:

1. Every rendered adjusted value must reconcile with component adjustments.
2. Demo map pins, breakdown panel, and static copy must stay aligned.
3. Unit tests must cover deterministic math.
4. Report snapshots must record the formula/input version used.

## Map (`UsOfferMap`)

- Do not use `react-simple-maps` `Marker`; use `useMapContext` and manual `<g transform>`.
- Null-guard projections.
- Skip pins that fall off-map.
- Coordinates live in `lib/city-coordinates.ts`.
- Nudges must stay on land.
- Pins show adjusted value from stack, not headline gross.

## Marketing and demo

Landing and product co-evolve per [`VISION.md`](../VISION.md). The landing map teases; the workspace map is the primary product surface at greater depth.

- Shared components (`UsOfferMap`, rank themes, `SignalBadge`) may be reused and extended in workspace.
- Product routes (`app/(app)/`, workspace APIs, enrichment, billing) own authenticated UX.
- Persona picker on landing shows name, role, and offer count; no dollar amounts in picker.

## SEO

- Use `pageMetadata()` and `safeJsonLd()` from `lib/seo.ts`.
- No fake `SearchAction` schema.
- Sitemap includes public routes only.
- No user-derived public negotiation outcome pages in v1.
- Keep `public/llms.txt` current.
- Set `NEXT_PUBLIC_SITE_URL` in production.

## Deploy

- Vercel.
- `npm run build` must pass before deployment.
