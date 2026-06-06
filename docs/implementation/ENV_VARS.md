# Environment Variables

**Status:** Locked for v1 implementation  
**Last updated:** 2026-06-06

All secrets are server-only. Never prefix secrets with `NEXT_PUBLIC_`.

| Variable | Scope | Required | Source | Used by |
|----------|-------|----------|--------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Client + server | Yes | Supabase project settings | Auth, RLS client |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client + server | Yes | Supabase project settings | User-scoped Supabase SSR |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Yes | Supabase project settings | Webhooks, Trigger.dev, `enrichment_cache`, hard delete |
| `STRIPE_SECRET_KEY` | Server only | Yes | Stripe Dashboard | Checkout session creation |
| `STRIPE_WEBHOOK_SECRET` | Server only | Yes | Stripe webhook endpoint | `api/stripe/webhook` signature verification |
| `STRIPE_DECISION_PASS_PRICE_ID` | Server only | Yes | Stripe product/price | $29 Decision Pass Checkout |
| `STRIPE_TOPUP_PRICE_ID` | Server only | Yes | Stripe product/price | $9 top-up (3 extra full reports) |
| `TRIGGER_SECRET_KEY` | Server only | Yes | Trigger.dev project | Task triggers from API routes |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Server only | Yes | Google AI Studio | Gemini via AI SDK (`lib/ai/provider.ts`) |
| `APIFY_TOKEN` | Server only | Yes | Apify console | Glassdoor/Blind/Levels/Layoffs scrapers |
| `API_NINJAS_KEY` | Server only | Yes | API Ninjas | Live tax take-home estimates |
| `GOOGLE_MAPS_API_KEY` | Server only | When commute enabled | Google Cloud | Geocoding + Distance Matrix |
| `WALKSCORE_API_KEY` | Server only | Optional | Walk Score | QoL when address provided |
| `FINNHUB_API_KEY` | Server only | Optional | Finnhub | Company news (free tier) |

## Local development

Copy `.env.example` → `.env` and follow [`DATABASE_SETUP.md`](DATABASE_SETUP.md) for migrations, seed data, and cron setup.

`NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_URL` should be the same project URL. `SUPABASE_URL` is an optional server alias; if omitted, the app falls back to `NEXT_PUBLIC_SUPABASE_URL`.

Stripe CLI forwards webhooks:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Trigger.dev local dev requires `npx trigger dev` with `TRIGGER_SECRET_KEY` from the dev environment.

## Vercel deployment

Set all server-only variables in the Vercel project (Production + Preview). Do not expose service role or Stripe secret to preview branches shared publicly without access control.

## Validation

`lib/env.ts` (create in Task 5) should validate required vars at module load on the server using Zod. Fail fast in CI/build when required keys are missing.
