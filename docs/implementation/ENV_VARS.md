# Environment Variables

**Last updated:** 2026-06-14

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
| `API_NINJAS_KEY` | Server | API Ninjas (premium) | Tax calculator, property/sales tax, mortgage, earnings, insider, macro, air, hospitals, zip |
| `BLS_API_KEY` | Server | BLS | OEWS wages, unemployment, benefits |
| `FBI_CRIME_API_KEY` | Server | api.data.gov | QoL crime signals |
| `EPA_AIRNOW_API_KEY` | Server | EPA | Air quality |
| `FINNHUB_API_KEY` | Server | Finnhub | Company news |
| `GOOGLE_MAPS_API_KEY` | Server | Google Cloud | Commute distance matrix |

## Optional enrichment

None for paid reports — all enrichment keys above are required at launch.

**Excluded:** `WALK_SCORE_API_KEY` (permanent).

Census ACS and CMS Provider Data require no keys.

## Optional runtime

| Variable | Scope | Default | Used by |
|----------|-------|---------|---------|
| `LOG_LEVEL` | Server + Trigger workers | `debug` (dev), `info` (production) | `lib/logging/logger.ts`  filters JSON log verbosity |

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
- `LOG_LEVEL` (optional)

## Local development

```bash
cp .env.example .env.local
npm run dev:local   # Next + Trigger + Stripe webhook
```

## Validation

`lib/env.ts` validates required vars at runtime (throws `ConfigurationError` if missing). Test runtime (`vitest`) uses `test-*` placeholders.

## Launch hardening (optional local, required production)

| Variable | Scope | Source | Used by |
|----------|-------|--------|---------|
| `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` | Client + server | [hCaptcha dashboard](https://dashboard.hcaptcha.com/) → Sites → Sitekey | Login/sign-up widget (`HcaptchaWidget`) |
| `HCAPTCHA_SECRET` | Server (Supabase only) | Same dashboard → Secret | Supabase Auth CAPTCHA verification (hosted dashboard + `supabase/config.toml`) |

**Where each key goes:**
- `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` → `.env.local`, **Vercel** (required for widget to render)
- `HCAPTCHA_SECRET` → **Supabase Dashboard** → Authentication → Attack Protection → CAPTCHA secret (not Next.js `lib/env.ts`)

**Local dev:** Leave both unset and keep `[auth.captcha] enabled = false` in `supabase/config.toml` — auth works without CAPTCHA. For local CAPTCHA testing, use [hCaptcha test keys](https://docs.hcaptcha.com/#test-keys).

**Never** prefix `SUPABASE_SERVICE_ROLE_KEY` with `NEXT_PUBLIC_`. The anon key is the only Supabase key safe for client bundles.

Signup walkthrough: [`SETUP_GUIDE.md` §1.7](../SETUP_GUIDE.md#17-hcaptcha-auth-captcha).
