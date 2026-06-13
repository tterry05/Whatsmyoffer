# Environment Variables

**Last updated:** 2026-06-09

All secrets are server-only. Never prefix secrets with `NEXT_PUBLIC_`.

**Setup walkthrough:** [`../SETUP_GUIDE.md`](../SETUP_GUIDE.md) (includes Trigger.dev cloud copy list and Apify actor inventory).

## Required

| Variable | Scope | Source | Used by |
|----------|-------|--------|---------|
| `NEXT_PUBLIC_SITE_URL` | Client + server | Your domain | Checkout redirects, OAuth callbacks, SEO |
| `NEXT_PUBLIC_SUPABASE_URL` | Client + server | Supabase project settings | Auth, RLS client |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client + server | Supabase project settings | User-scoped Supabase SSR, Google OAuth |
| `SUPABASE_URL` | Server only | Same as public URL | Server Supabase client (`lib/supabase/server.ts`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Supabase project settings | Webhooks, Trigger.dev, `enrichment_cache`, hard delete |
| `STRIPE_SECRET_KEY` | Server only | [Stripe Dashboard](https://dashboard.stripe.com/acct_1TWP6SKFBNAOpMA0/apikeys) | Checkout session creation |
| `STRIPE_WEBHOOK_SECRET` | Server only | Stripe webhook endpoint | `api/stripe/webhook` signature verification |
| `STRIPE_DECISION_PASS_PRICE_ID` | Server only | [`STRIPE_SETUP.md`](STRIPE_SETUP.md) | $15 Decision Pass Checkout (10 full reports) |
| `TRIGGER_SECRET_KEY` | Server only | Trigger.dev project | Task triggers from API routes (`lib/trigger/dispatch.ts`) |
| `TRIGGER_PROJECT_REF` | Server only | Trigger.dev project | `trigger.config.ts` |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Server only | [Google AI Studio](https://aistudio.google.com/apikey) | Gemini: parsing, narratives, negotiation, exports |
| `APIFY_TOKEN` | Server only | [Apify console](https://console.apify.com/) | Glassdoor, Blind, Levels.fyi, Layoffs.fyi (`lib/enrichment/scrapers/apify.ts`) |
| `API_NINJAS_KEY` | Server only | [API Ninjas](https://api-ninjas.com/) | Live tax + COL (`lib/enrichment/api-ninjas.ts`) |

## Optional

| Variable | Scope | Source | Used by |
|----------|-------|--------|---------|
| `FINNHUB_API_KEY` | Server only | [Finnhub](https://finnhub.io/) | Company news (`news_macro`); skipped if unset |
| `GOOGLE_MAPS_API_KEY` | Server only | Google Cloud | Declared in `lib/env.ts` but **not called** yet (planned commute/geocoding) |

## Not in `.env` (dashboard configuration)

| Integration | Doc |
|-------------|-----|
| Google OAuth (Supabase provider) | [`GOOGLE_OAUTH_SETUP.md`](GOOGLE_OAUTH_SETUP.md) · [`SETUP_GUIDE.md`](../SETUP_GUIDE.md#3-google-oauth-sign-in) |
| Resend SMTP (Supabase auth email) | [`RESEND_SETUP.md`](RESEND_SETUP.md) · [`SETUP_GUIDE.md`](../SETUP_GUIDE.md#16-resend-auth-email-via-supabase-smtp) |

## Trigger.dev workers

Trigger.dev runs in a separate runtime. Copy these into the Trigger.dev project environment (Production + Dev):

- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_SUPABASE_URL`
- `GOOGLE_GENERATIVE_AI_API_KEY`
- `API_NINJAS_KEY`
- `APIFY_TOKEN`
- `FINNHUB_API_KEY` (optional)

Vercel env vars are **not** automatically available to Trigger workers.

## Optional enrichment (Phase 4)

| Variable | Used by |
|----------|---------|
| `BLS_API_KEY` | `lib/enrichment/providers/bls.ts` — unemployment + benefits incidence |
| `WALK_SCORE_API_KEY` | `lib/enrichment/providers/walk-score.ts` — QoL scores |

Census ACS and CMS Provider Data require no API keys. Without BLS/Walk Score keys, enrichment falls back to seed data.

## Local development

Copy `.env.example` → `.env.local`. `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_URL` should match.

```bash
npm run dev:local   # Next.js + Trigger worker + Stripe webhook forward
```

Stripe CLI webhook secret goes in `.env.local` as `STRIPE_WEBHOOK_SECRET` while `stripe listen` is active.

## Vercel deployment

Set all required variables for Production (and Preview if testing PRs). Never expose `SUPABASE_SERVICE_ROLE_KEY` or Stripe secrets on public preview branches without access control.

## Validation

`lib/env.ts` validates required vars at runtime on the server. Missing keys throw `ConfigurationError` with the variable name. Optional keys return `undefined` when unset.
