# Environment Variables

**Last updated:** 2026-06-13

All secrets are server-only. Never prefix secrets with `NEXT_PUBLIC_`.

**Setup:** [`../SETUP_GUIDE.md`](../SETUP_GUIDE.md) (key signup walkthroughs in §5) · [`../LAUNCH_CHECKLIST.md`](../LAUNCH_CHECKLIST.md)

## Required

| Variable | Scope | Source | Used by |
|----------|-------|--------|---------|
| `NEXT_PUBLIC_SITE_URL` | Client + server | Your domain | Checkout, OAuth, SEO |
| `NEXT_PUBLIC_SUPABASE_URL` | Client + server | Supabase | Auth, RLS |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client + server | Supabase | SSR auth |
| `SUPABASE_URL` | Server | Same as public URL | Server client |
| `SUPABASE_SERVICE_ROLE_KEY` | Server | Supabase (secret) | Webhooks, Trigger, cache |
| `STRIPE_SECRET_KEY` | Server | Stripe Dashboard | Checkout |
| `STRIPE_WEBHOOK_SECRET` | Server | Stripe webhook | `api/stripe/webhook` |
| `STRIPE_DECISION_PASS_PRICE_ID` | Server | Stripe catalog | $15 Decision Pass |
| `TRIGGER_SECRET_KEY` | Server | Trigger.dev | Task dispatch |
| `TRIGGER_PROJECT_REF` | Server | Trigger.dev | `trigger.config.ts` |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Server | Google AI Studio | Gemini |
| `APIFY_TOKEN` | Server | Apify | Company scrapers |
| `API_NINJAS_KEY` | Server | API Ninjas | Tax + COL |
| `BLS_API_KEY` | Server | BLS | OEWS wages, unemployment, benefits |
| `FBI_CRIME_API_KEY` | Server | api.data.gov | QoL crime signals |
| `EPA_AIRNOW_API_KEY` | Server | EPA | Air quality |
| `FINNHUB_API_KEY` | Server | Finnhub | Company news |
| `GOOGLE_MAPS_API_KEY` | Server | Google Cloud | Commute distance matrix |

## Optional enrichment

None for paid reports — all enrichment keys above are required at launch.

**Excluded:** `WALK_SCORE_API_KEY` (permanent).

Census ACS and CMS Provider Data require no keys.

## Trigger.dev workers

Copy into Trigger.dev → Environment Variables (Production + Dev):

- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_SUPABASE_URL`
- `GOOGLE_GENERATIVE_AI_API_KEY`
- `API_NINJAS_KEY`
- `APIFY_TOKEN`
- `BLS_API_KEY`
- `FBI_CRIME_API_KEY`
- `EPA_AIRNOW_API_KEY`
- `FINNHUB_API_KEY`
- `GOOGLE_MAPS_API_KEY`

## Local development

```bash
cp .env.example .env.local
npm run dev:local   # Next + Trigger + Stripe webhook
```

## Validation

`lib/env.ts` validates required vars at runtime (throws `ConfigurationError` if missing). Test runtime (`vitest`) uses `test-*` placeholders.
