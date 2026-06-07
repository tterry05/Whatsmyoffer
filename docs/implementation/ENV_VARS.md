# Environment Variables

**Last updated:** 2026-06-06

All secrets are server-only. Never prefix secrets with `NEXT_PUBLIC_`.

| Variable | Scope | Required | Source | Used by |
|----------|-------|----------|--------|---------|
| `NEXT_PUBLIC_SITE_URL` | Client + server | Yes | Your domain | Checkout redirects, OAuth callbacks, SEO |
| `NEXT_PUBLIC_SUPABASE_URL` | Client + server | Yes | Supabase project settings | Auth, RLS client |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client + server | Yes | Supabase project settings | User-scoped Supabase SSR, Google OAuth |
| `SUPABASE_URL` | Server only | Optional alias | Same as public URL | Server Supabase client |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Yes | Supabase project settings | Webhooks, Trigger.dev, `enrichment_cache`, hard delete |
| `STRIPE_SECRET_KEY` | Server only | Yes | [Stripe Dashboard](https://dashboard.stripe.com/acct_1TWP6SKFBNAOpMA0/apikeys) | Checkout session creation |
| `STRIPE_WEBHOOK_SECRET` | Server only | Yes | Stripe webhook endpoint | `api/stripe/webhook` signature verification |
| `STRIPE_DECISION_PASS_PRICE_ID` | Server only | Yes | [`STRIPE_SETUP.md`](STRIPE_SETUP.md) | $15 Decision Pass Checkout (10 full reports) |
| `TRIGGER_SECRET_KEY` | Server only | Yes | Trigger.dev project | Task triggers from API routes |
| `TRIGGER_PROJECT_REF` | Server only | Yes | Trigger.dev project | `trigger.config.ts` |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Server only | Yes | Google AI Studio | Gemini offer parsing |
| `APIFY_TOKEN` | Server only | Yes | Apify console | Company sentiment scrapers |
| `API_NINJAS_KEY` | Server only | Yes | API Ninjas | Live tax + COL enrichment |
| `GOOGLE_MAPS_API_KEY` | Server only | When commute enabled | Google Cloud | Geocoding + Distance Matrix |
| `WALKSCORE_API_KEY` | Server only | Optional | Walk Score | QoL when address provided |
| `FINNHUB_API_KEY` | Server only | Optional | Finnhub | Company news (free tier) |

**Google OAuth** is configured in the Supabase dashboard (not via `.env`). See [`GOOGLE_OAUTH_SETUP.md`](GOOGLE_OAUTH_SETUP.md).

**Auth email (Resend)** is configured as Supabase custom SMTP (not via `.env`). See [`RESEND_SETUP.md`](RESEND_SETUP.md).

## Local development

Copy `.env.example` → `.env` and follow [`DATABASE_SETUP.md`](DATABASE_SETUP.md).

`NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_URL` should be the same project URL.

Stripe CLI forwards webhooks:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Trigger.dev local dev requires `npm run trigger:dev` with `TRIGGER_SECRET_KEY` from the dev environment.

## Vercel deployment

Set all server-only variables in the Vercel project (Production + Preview). Do not expose service role or Stripe secret to preview branches shared publicly without access control.

## Validation

`lib/env.ts` validates required vars at runtime on the server using Zod. Missing keys throw `ConfigurationError` with the variable name.
