# Platform Setup Guide

**One document for everything you configure outside the codebase** — API keys, dashboards, webhooks, OAuth, and deployment.

Use this checklist in order. Each section ends with the exact `.env` variables to copy.

**Templates:** [`.env.example`](../.env.example) · **Variable reference:** [`docs/implementation/ENV_VARS.md`](implementation/ENV_VARS.md) · **Product status:** [`STATUS.md`](STATUS.md)

---

## API keys inventory (what you need today)

**Last updated:** 2026-06-13. All enrichment keys below are **required** for paid full reports — the app fails fast at startup if any are missing (`lib/env.ts`). Copy the same server keys into **Vercel** and **Trigger.dev** (workers do not inherit Vercel env).

### Required in `.env.local` / Vercel / Trigger.dev

| Variable | Service | Sign up | Used by |
|----------|---------|---------|---------|
| `NEXT_PUBLIC_SITE_URL` | Your domain | Vercel / DNS | Checkout redirects, OAuth, SEO |
| `NEXT_PUBLIC_SUPABASE_URL` | [Supabase](https://supabase.com) | Project → Settings → API | Auth, database, RLS |
| `SUPABASE_URL` | Same as above | Same value as public URL | Server Supabase client |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase | Project → Settings → API | Browser + SSR auth |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase | Project → Settings → API (secret) | Webhooks, Trigger tasks, enrichment cache |
| `GOOGLE_GENERATIVE_AI_API_KEY` | [Google AI Studio](https://aistudio.google.com/apikey) | Create API key | Offer parsing, report narratives, negotiation |
| `API_NINJAS_KEY` | [API Ninjas](https://api-ninjas.com/) | Dashboard → API Key | Live **tax** + **cost of living** (all states) |
| `APIFY_TOKEN` | [Apify](https://console.apify.com/) | Settings → Integrations → API tokens | Glassdoor, Blind, Levels.fyi, Layoffs.fyi |
| `BLS_API_KEY` | [BLS Public Data API](https://www.bls.gov/developers/) | [Free registration](https://data.bls.gov/registrationEngine/) | OEWS wages, unemployment, benefits incidence |
| `FBI_CRIME_API_KEY` | [api.data.gov](https://api.data.gov/) | [Free signup](https://api.data.gov/signup/) | State crime summaries (QoL) |
| `EPA_AIRNOW_API_KEY` | [AirNow](https://docs.airnowapi.org/) | [Request key](https://docs.airnowapi.org/account/request/) | City air quality (QoL) |
| `FINNHUB_API_KEY` | [Finnhub](https://finnhub.io/) | [Register](https://finnhub.io/register) → Dashboard | Company news (`news_macro`) |
| `GOOGLE_MAPS_API_KEY` | [Google Cloud](https://console.cloud.google.com/) | Enable APIs + create key ([§5.7](#57-google-maps-commute)) | Commute distance matrix when home/office addresses set |
| `STRIPE_SECRET_KEY` | [Stripe](https://dashboard.stripe.com) | Developers → API keys | Decision Pass Checkout |
| `STRIPE_WEBHOOK_SECRET` | Stripe | Webhook endpoint signing secret | `POST /api/stripe/webhook` |
| `STRIPE_DECISION_PASS_PRICE_ID` | Stripe | Product catalog → Price ID | $15 one-time pass |
| `TRIGGER_SECRET_KEY` | [Trigger.dev](https://cloud.trigger.dev) | Project → API Keys (dev vs prod) | Background tasks from Next.js |
| `TRIGGER_PROJECT_REF` | Trigger.dev | Project settings (`proj_...`) | `trigger.config.ts` |

**No API key needed:** US Census ACS, CMS Provider Data, SEC EDGAR, OpenStreetMap Nominatim geocoding, KFF/Commonwealth/NCES reference ingest (bulk data in tier-1 cron).

**Permanently excluded:** Walk Score.

### Dashboard-only (not in `.env`)

| What | Where |
|------|-------|
| Google OAuth client ID + secret | Google Cloud Console → Supabase → Providers → Google |
| Resend SMTP password | Resend API key pasted into Supabase → Authentication → SMTP Settings |
| hCaptcha secret (`HCAPTCHA_SECRET`) | hCaptcha dashboard → Secret; paste into Supabase → Authentication → Attack Protection → CAPTCHA |

### hCaptcha (also in `.env.local` / Vercel)

| `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` | [hCaptcha](https://www.hcaptcha.com/) | [Dashboard](https://dashboard.hcaptcha.com/) → Sites | Login/sign-up widget (Vercel + `.env.local`) |

### Apify actors used by Trigger.dev

Paid reports and weekly company refresh call these actors via `APIFY_TOKEN`:

| Actor | Purpose |
|-------|---------|
| `silentflow/glassdoor-scraper-ppe` | Glassdoor ratings & sentiment |
| `maximedupre/teamblind-reviews-scraper` | Team Blind reviews |
| `consummate_mandala/levels-fyi-salary-scraper` | Levels.fyi compensation |
| `apify/layoffs-fyi-scraper` | Layoff events |

### Trigger.dev cloud environment variables

Copy the **same server keys** into Trigger.dev → Project → **Environment Variables** (Production and Dev as needed). Workers run outside Vercel and do not inherit Vercel env automatically.

| Variable | Required |
|----------|----------|
| `SUPABASE_SERVICE_ROLE_KEY` | Yes |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Yes (full report narratives) |
| `API_NINJAS_KEY` | Yes |
| `APIFY_TOKEN` | Yes |
| `BLS_API_KEY` | Yes |
| `FBI_CRIME_API_KEY` | Yes |
| `EPA_AIRNOW_API_KEY` | Yes |
| `FINNHUB_API_KEY` | Yes |
| `GOOGLE_MAPS_API_KEY` | Yes |

After `npm run trigger:deploy`, confirm these tasks exist:

| Task / schedule | ID | Purpose |
|-----------------|-----|---------|
| Full report | `generate-full-report` | Paid report pipeline |
| Enrichment batch | `run-full-enrichment` | Parallel 10-category workers |
| Per-category fetch | `fetch-enrichment-category` | Single category worker |
| Monthly cron | `refresh-enrichment-cache` | Tier-1 cache refresh (`0 6 1 * *` UTC) |
| Weekly cron | `refresh-company-scrapes` | Apify company refresh |
| Ephemeral parse | `parse-offer-ephemeral` | Background offer-letter parse |
| Negotiation | `generate-negotiation-script` | Negotiation draft |
| AI export | `generate-ai-export` | Export content generation |

---

## Recommended order

| Step | Service | Why this order |
|------|---------|----------------|
| 1 | [Supabase](#1-supabase-database--auth) | Database, auth, and API keys everything else depends on |
| 1b | [Resend](#16-resend-auth-email-via-supabase-smtp) | Production sign-up confirmation + password reset (dashboard only) |
| 1c | [hCaptcha](#17-hcaptcha-auth-captcha) | Auth CAPTCHA (required for production launch) |
| 2 | [Local `.env`](#2-local-environment-file) | Unblocks `npm run dev` |
| 3 | [Google OAuth](#3-google-oauth-sign-in) | Login (optional but expected in prod) |
| 4 | [Google Gemini](#4-google-gemini-ai) | Offer parsing and report narratives |
| 5 | [Enrichment API keys](#5-enrichment-api-keys) | Tax, COL, labor, QoL, commute, company scrapers |
| 6 | [Stripe](#6-stripe-payments) | Decision Pass checkout |
| 7 | [Trigger.dev](#7-triggerdev-background-jobs) | Full report generation + cron |
| 8 | [Vercel](#8-vercel-deployment) | Production hosting |
| 9 | [Smoke test](#9-end-to-end-verification) | Confirm it all works |

Optional later: none — all enrichment keys are required before launch.

---

## 1. Supabase (database + auth)

### 1.1 Create or open your project

1. Go to [supabase.com/dashboard](https://supabase.com/dashboard).
2. **New project** (or open existing).
3. Choose a region close to your users (e.g. `us-east-1`).
4. Set a strong database password and save it in a password manager.
5. Note your **project ref** from the URL:  
   `https://supabase.com/dashboard/project/<PROJECT_REF>`

### 1.2 Copy API keys

1. Dashboard → **Project Settings** (gear) → **API**.
2. Copy into a scratch pad:

| Dashboard field | `.env` variable |
|-----------------|-----------------|
| Project URL | `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_URL` (same value) |
| `anon` / publishable key | `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| `service_role` secret | `SUPABASE_SERVICE_ROLE_KEY` |

**Never** put `SUPABASE_SERVICE_ROLE_KEY` in the browser or commit it to git.

### 1.3 Apply database migrations

From the repo root (requires [Supabase CLI](https://supabase.com/docs/guides/cli)):

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

Confirm in Dashboard → **Table Editor** that you see tables such as `users`, `workspaces`, `offers`, `decision_passes`, `report_runs`, `enrichment_cache`.

**Important:** Migration `20260607000000_report_quota_rpc.sql` adds atomic report quota functions. Full report generation fails without it.

### 1.4 Email/password auth (default)

1. Dashboard → **Authentication** → **Providers** → **Email**.
2. Leave **Enable Email provider** on.
3. Leave **Confirm email** enabled if you want the sign-up flow the app expects (login page tells users to check email after sign-up).
4. **Production:** configure [Resend SMTP (§1.6)](#16-resend-auth-email-via-supabase-smtp). Supabase’s built-in mailer is rate-limited and only suitable for quick tests.

### 1.4b Password requirements (match the app)

The app enforces password rules on **sign-up** and **password reset** in [`lib/auth/password-policy.ts`](../lib/auth/password-policy.ts) (client + server actions). Configure Supabase Auth to enforce the same rules at the identity layer so weak passwords are rejected even if someone bypasses the UI.

Dashboard → **Authentication** → **Sign In / Providers** → **Email** (or **Authentication** → **Auth Settings** / **Password**, depending on your dashboard version):

| Setting | Value |
|---------|-------|
| **Minimum password length** | `8` |
| **Required characters** | Enable **lowercase**, **uppercase**, and **symbols** (digits optional; enabling them is fine and matches Supabase’s strongest preset) |

Allowed symbols in Supabase match standard punctuation, e.g. `! @ # $ % ^ & * ( ) _ + - =`.

**Optional (Pro plan and above):** enable **Leaked password protection** (Have I Been Pwned) under Auth settings.

After saving, test:

1. `/login` → **Sign up** with `short1!` → should fail (too short / missing uppercase).
2. `/login/forgot-password` → reset flow with `abcdefgh!` → should fail (no uppercase).
3. `Abcdef1!` → should succeed.

Reference: [Supabase password security](https://supabase.com/docs/guides/auth/password-security).

### 1.5 URL configuration (required for OAuth + redirects)

Dashboard → **Authentication** → **URL Configuration**:

| Field | Local dev | Production |
|-------|-----------|------------|
| **Site URL** | `http://localhost:3000` | Your canonical production origin — e.g. `https://www.whatsmyoffer.com` if DNS serves `www` |
| **Redirect URLs** | `http://localhost:3000/auth/callback` | Every production origin + `/auth/callback` (see below) |

Add **every** origin you use, one redirect URL per line:

```
http://localhost:3000/auth/callback
https://whatsmyoffer.com/auth/callback
https://www.whatsmyoffer.com/auth/callback
https://whatsmyoffer.app/auth/callback
```

If `redirectTo` is missing from this list, Supabase ignores your app’s callback and sends users to **Site URL** with `?code=` on `/` — e.g. `https://www.whatsmyoffer.com/?code=...` instead of `/auth/callback`. Fix the allowlist; do not patch around it in app code.

PKCE OAuth flow (per [Supabase Google OAuth docs](https://supabase.com/docs/guides/auth/social-login/auth-google)):

1. Client calls `signInWithOAuth({ redirectTo: '<origin>/auth/callback?next=...' })` ([`app/(app)/login/page.tsx`](../app/(app)/login/page.tsx)).
2. Supabase → Google → Supabase → your allowlisted `/auth/callback`.
3. [`app/auth/callback/route.ts`](../app/auth/callback/route.ts) runs `exchangeCodeForSession(code)` and redirects to `next`.
4. [`proxy.ts`](../proxy.ts) refreshes the session cookie on subsequent requests (Next.js 16 proxy convention).

### 1.6 Resend (auth email via Supabase SMTP)

**No application code or `.env` changes.** Supabase Auth sends sign-up confirmation, password reset, and magic-link emails through SMTP. The Next.js app already points sign-up redirects at `/auth/callback` ([`app/(app)/login/page.tsx`](../app/(app)/login/page.tsx)); you only configure Resend + Supabase dashboards.

#### Why Resend

Supabase’s default mailer is fine for quick tests but **not for production** (low rate limits, deliverability issues). Resend replaces it as custom SMTP.

#### 1.6.1 Resend account + domain

1. Sign up at [resend.com](https://resend.com).
2. **Domains** → **Add domain** → enter your sending domain (e.g. `whatsmyoffer.com`).
3. Resend shows DNS records (SPF, DKIM, etc.). Add them in your DNS provider (same place as Vercel domain DNS).
4. Wait until Resend shows the domain as **Verified** (can take a few minutes to 48 hours).

Pick a sender address on that domain, e.g. `noreply@whatsmyoffer.com` or `auth@whatsmyoffer.com`.

#### 1.6.2 Resend API key (used as SMTP password)

1. Resend → **API Keys** → **Create API Key**.
2. Name it e.g. `supabase-smtp`.
3. Permission: **Sending access** is enough if the key is scoped to your verified domain; use **Full access** if you hit “domain not verified” errors with a restricted key.
4. Copy the key (`re_...`) — you paste this into Supabase as the SMTP password, **not** into `.env`.

#### 1.6.3 Enable custom SMTP in Supabase

1. Supabase Dashboard → **Authentication** → **SMTP Settings** (under **Emails** / **Notifications**, depending on UI version).
2. Toggle **Enable custom SMTP** on.
3. Enter:

| Field | Value |
|-------|-------|
| **Sender email** | `noreply@yourdomain.com` (must be on your verified Resend domain) |
| **Sender name** | `What's My Offer` |
| **Host** | `smtp.resend.com` (no trailing spaces) |
| **Port** | `465` |
| **Username** | `resend` |
| **Password** | Your Resend API key (`re_...`) |

4. **Save**.

Official reference: [Resend — Send with Supabase SMTP](https://resend.com/docs/send-with-supabase-smtp).

#### 1.6.4 Raise Supabase email rate limits

After enabling custom SMTP, Supabase often caps outbound auth email around **30/hour** until you change it.

1. **Authentication** → **Rate Limits**.
2. Increase **Email sent** (e.g. `100` or higher for production traffic).
3. Save.

#### 1.6.5 Email templates (optional branding)

**Authentication** → **Email Templates**:

| Template | Used when |
|----------|-----------|
| **Confirm signup** | Email/password sign-up ([login page](../app/(app)/login/page.tsx) shows “check your email”) |
| **Reset password** | Forgot-password flow at `/login/forgot-password` |
| **Magic link** | Magic-link sign-in (if enabled) |

Set the confirmation link redirect to your app — Supabase uses **Site URL** and **Redirect URLs** from [§1.5](#15-url-configuration-required-for-oauth--redirects). Confirm links should land on your domain; the app’s sign-up flow uses `emailRedirectTo: …/auth/callback?next=…`.

**Password reset flow (built in):**

1. User opens `/login` → **Forgot password?** → `/login/forgot-password`.
2. App calls `resetPasswordForEmail` with `redirectTo: …/auth/callback?next=/login/reset-password`.
3. User clicks the email link → `/auth/callback` exchanges the code for a session → `/login/reset-password`.
4. User sets a new password → redirected to `/workspace`.

No extra redirect URLs beyond `/auth/callback` ([§1.5](#15-url-configuration-required-for-oauth--redirects)) are required — the `next` query param is handled in-app.

You can edit subject/body HTML in the dashboard; no repo changes.

#### 1.6.6 Test

1. Ensure [§1.5](#15-url-configuration-required-for-oauth--redirects) redirect URLs include `http://localhost:3000/auth/callback` (local) and production `/auth/callback`.
2. `npm run dev` → `/login` → **Sign up** with a real inbox you control.
3. Confirm:
   - Resend dashboard → **Logs** shows the message as delivered (or bounced with a clear reason).
   - Inbox receives “Confirm your signup” (or your custom template).
   - Clicking the link returns to the app and completes sign-in.
4. Supabase **Authentication** → **Users** — user moves from unconfirmed to confirmed after clicking the link.
5. **Password reset:** `/login/forgot-password` → enter the same email → inbox receives reset email → link opens `/login/reset-password` → set a new password → lands in `/workspace`.

#### Resend troubleshooting

| Symptom | Fix |
|---------|-----|
| `Error sending confirmation mail` | Domain not verified in Resend; fix DNS and wait for verification |
| Resend log: domain not verified | Use sender address on verified domain; recreate API key with correct domain scope |
| Emails stop after ~30/hour | Raise **Rate Limits** in Supabase ([§1.6.4](#164-raise-supabase-email-rate-limits)) |
| Confirmation link goes to wrong site | Fix Supabase **Site URL** + **Redirect URLs** ([§1.5](#15-url-configuration-required-for-oauth--redirects)) |
| Link opens but `auth_callback_failed` | Add that exact callback URL to Supabase redirect allow list |
| Nothing in Resend logs | SMTP host typo (trailing space), wrong port, or custom SMTP not saved |

**Not required in this repo:** `RESEND_API_KEY` in `.env` / Vercel — unless you later add app-sent transactional email outside Supabase Auth.

---

### 1.7 hCaptcha (auth CAPTCHA)

Protects sign-up and sign-in from automated abuse. Required for production launch.

#### 1.7.1 Create hCaptcha account and site

1. Sign up at [hcaptcha.com](https://www.hcaptcha.com/).
2. Open [dashboard.hcaptcha.com](https://dashboard.hcaptcha.com/) → **Sites** → **New site**.
3. **Hostname:** add `localhost` (local testing), your production domain (e.g. `whatsmyoffer.com`), and Vercel preview domain if you test previews.
4. Copy **Sitekey** → this is `NEXT_PUBLIC_HCAPTCHA_SITE_KEY`.
5. Copy **Secret** → this is `HCAPTCHA_SECRET` (server-only).

**Test keys (local only):** [hCaptcha test keys](https://docs.hcaptcha.com/#test-keys) — sitekey `10000000-ffff-ffff-ffff-000000000001`, secret `0x0000000000000000000000000000000000000000`.

#### 1.7.2 Configure Next.js (client widget)

Add to `.env.local` and **Vercel → Project → Environment Variables**:

```bash
NEXT_PUBLIC_HCAPTCHA_SITE_KEY=your-sitekey
```

Restart `npm run dev` after changing. The login page renders `HcaptchaWidget` only when this var is set.

#### 1.7.3 Configure Supabase (server verification)

**Hosted (production):**

1. Supabase Dashboard → **Authentication** → **Attack Protection** (or **Settings** → **CAPTCHA**).
2. Enable **hCaptcha**.
3. Paste **Secret key** (`HCAPTCHA_SECRET`) — not the sitekey.
4. Save.

**Local (`supabase start`):**

1. Add to `supabase/.env` or shell env: `HCAPTCHA_SECRET=your-secret` (or test secret).
2. In `supabase/config.toml`, set `[auth.captcha] enabled = true` only when testing CAPTCHA locally.
3. Default repo config keeps `enabled = false` so local auth works without keys.

#### 1.7.4 Verify

1. Set `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` in `.env.local`.
2. Open `/login` — hCaptcha checkbox should appear.
3. Sign up — confirmation email should send; Supabase rejects missing/invalid `captchaToken` when CAPTCHA is enabled.

| Symptom | Fix |
|---------|-----|
| Widget missing | Set `NEXT_PUBLIC_HCAPTCHA_SITE_KEY`; restart dev server |
| `captcha verification failed` | Secret in Supabase must match sitekey pair; check hostname allowlist in hCaptcha dashboard |
| Local auth broken after enabling | Set `enabled = false` in `config.toml` or add test keys |

---

## 2. Local environment file

**Use `.env.local` for local development.** Next.js loads it automatically and it overrides `.env`. This is the right place for test Stripe price IDs (`STRIPE_DECISION_PASS_PRICE_ID`) and the Stripe CLI webhook secret while developing.

```bash
cp .env.example .env.local
```

Fill in keys as you complete each section below. Minimum to boot the marketing site + login UI:

```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# Auth CAPTCHA (optional local — required production)
NEXT_PUBLIC_HCAPTCHA_SITE_KEY=
# HCAPTCHA_SECRET goes in Supabase dashboard, not here
```

Then:

```bash
npm install --legacy-peer-deps
npm run dev:local
```

`dev:local` starts **Next.js**, **Trigger.dev worker**, and **Stripe webhook forwarding** in one terminal. Prerequisites: `stripe login` once, `npx trigger.dev login` once.

PowerShell alternative: `.\scripts\dev-local.ps1`

Without Stripe CLI: `npm run dev:local:no-stripe`

Open [http://localhost:3000](http://localhost:3000).

---

## 3. Google OAuth (sign-in)

Google OAuth is configured in **Supabase**, not in `.env`. You need a Google Cloud OAuth client.

### 3.1 Google Cloud Console

1. [console.cloud.google.com](https://console.cloud.google.com/) → select or create a project.
2. **APIs & Services** → **OAuth consent screen** → configure (External is fine for a public app) → add your email as test user if still in “Testing”.
3. **APIs & Services** → **Credentials** → **Create credentials** → **OAuth client ID**.
4. Application type: **Web application**.
5. **Authorized redirect URIs** — add exactly one URI (Supabase’s callback, not your Next.js URL):

   ```
   https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback
   ```

   Example: `https://kxhuxzhdnzwelikhxgza.supabase.co/auth/v1/callback`

6. Copy **Client ID** and **Client secret**.

### 3.2 Enable Google in Supabase

1. Supabase Dashboard → **Authentication** → **Providers** → **Google**.
2. Toggle **Enable**.
3. Paste Client ID + Client secret → **Save**.

### 3.3 Test

1. `npm run dev` → [http://localhost:3000/login](http://localhost:3000/login)
2. Click **Continue with Google**.
3. You should land on `/workspace`.
4. Dashboard → **Table Editor** → `users` — confirm a row was created (trigger from initial migration).

### Troubleshooting

| Symptom | Fix |
|---------|-----|
| `redirect_uri_mismatch` (Google) | Redirect URI in Google Console must be `https://<ref>.supabase.co/auth/v1/callback` only |
| `auth_callback_failed` on return | Add `http://localhost:3000/auth/callback` to Supabase **Redirect URLs** |
| User in Auth but not in `public.users` | Re-run migrations; check `on_auth_user_created` trigger exists |

---

## 4. Google Gemini (AI)

Used for ephemeral offer parsing, report narratives, negotiation scripts, and exports.

### 4.1 Get an API key

1. [aistudio.google.com/apikey](https://aistudio.google.com/apikey) (Google AI Studio).
2. **Create API key** → restrict to your Google Cloud project if prompted.
3. Add to `.env`:

```env
GOOGLE_GENERATIVE_AI_API_KEY=AIza...
```

### 4.2 Test

Sign in → workspace → paste offer text into parse flow (or call `POST /api/parse-offer` while authenticated). A missing/invalid key throws at runtime when the route runs.

---

## 5. Enrichment API keys

Paid full reports call **29 registered sources** (see [`implementation/ENRICHMENT_DATA.md`](implementation/ENRICHMENT_DATA.md)). Every key in this section is required — missing keys throw `ConfigurationError` at runtime.

**Also copy all keys below into Trigger.dev** → Project → Environment Variables (Production + Dev).

### 5.1 API Ninjas (premium enrichment hub)

1. [api-ninjas.com](https://api-ninjas.com/) → sign up → **upgrade to premium** (~100k requests/mo).
2. Dashboard → **API Key** → copy.
3. Add to `.env.local` and Trigger.dev worker env:

```env
API_NINJAS_KEY=...
```

**Used for (cache-first on paid reports):**

| Endpoint family | Enrichment use |
|-----------------|----------------|
| Income tax calculator | Personalized tax + FICA per offer salary |
| Property tax + sales tax + mortgage rate | Housing / COL composite |
| Earnings + insider trading | Public company health |
| Inflation + interest rates | Macro context in news category |
| Air quality + hospitals | QoL / healthcare fallbacks |
| Zip / geocoding | Location normalization |

**Cost policy:** Live calls only on paid report cache miss. Tier-1 cron (`refresh-enrichment-cache`) does **not** bulk-call API Ninjas. TTLs in `lib/enrichment/sources/api-ninjas/ttl.ts`.

**Code:** `lib/enrichment/sources/api-ninjas/`

### 5.2 Apify (company intelligence)

1. [console.apify.com](https://console.apify.com/) → sign up.
2. **Settings** → **Integrations** → **API tokens** → Create token.
3. Add to `.env.local`:

```env
APIFY_TOKEN=apify_api_...
```

**Cost:** Pay-per-event (~$0.02–0.08 per company scrape). Apify Free tier includes $5/mo platform credit for dev smoke tests. See [Apify actors](#apify-actors-used-by-triggerdev).

### 5.3 BLS (wages, unemployment, benefits)

1. Go to [BLS Public Data API registration](https://data.bls.gov/registrationEngine/).
2. Complete the form (name, email, organization). BLS emails you a **registration key** within a few minutes.
3. Add to `.env.local`:

```env
BLS_API_KEY=your_bls_registration_key
```

**Used for:** State unemployment (`local_economy`), employee benefits incidence (`benefits_benchmark`), national OEWS mean wage fallback when Levels.fyi has no samples (`salary_benchmark`).

**Cost:** Free. Rate limits apply — tier-1 cron batches requests.

### 5.4 FBI Crime Data (api.data.gov)

1. [api.data.gov/signup](https://api.data.gov/signup/) → create account.
2. After email verification, sign in → **Account** → copy your **API key**.
3. Add to `.env.local`:

```env
FBI_CRIME_API_KEY=...
```

**Used for:** State violent crime rate in `quality_of_life` enrichment.

**Cost:** Free (api.data.gov shared key works for FBI Crime Data Explorer endpoints).

### 5.5 EPA AirNow (air quality)

1. Read [AirNow API overview](https://docs.airnowapi.org/).
2. [Request an API key](https://docs.airnowapi.org/account/request/) — fill out the form with your email and use case (“job offer comparison app, city air quality signals”).
3. EPA emails you the key (usually within 1–2 business days).
4. Add to `.env.local`:

```env
EPA_AIRNOW_API_KEY=...
```

**Used for:** City AQI and category in `quality_of_life`.

**Cost:** Free.

### 5.6 Finnhub (company news)

1. [finnhub.io/register](https://finnhub.io/register) → create account.
2. Dashboard → copy **API Key**.
3. Add to `.env.local`:

```env
FINNHUB_API_KEY=...
```

**Used for:** `news_macro` — recent company headlines and sentiment flags in paid reports.

**Cost:** Free tier (60 calls/min). Sufficient for pre-launch volume.

### 5.7 Google Maps (commute)

Commute auto-fill runs when a user enters **home address** and **office address** on an offer (Distance Matrix API).

1. [Google Cloud Console](https://console.cloud.google.com/) → select or create a project.
2. **APIs & Services** → **Library** → enable:
   - **Distance Matrix API**
   - **Geocoding API** (recommended if you expand address normalization later)
3. **APIs & Services** → **Credentials** → **Create credentials** → **API key**.
4. **Restrict key** (recommended):
   - Application restrictions: **IP addresses** (Vercel egress / your server) or none for local dev only
   - API restrictions: Distance Matrix API + Geocoding API only
5. **Billing:** Google Maps Platform requires a billing account. New accounts get **$200/month free credit** — commute calls are cheap at low volume (~$5 per 1,000 Distance Matrix elements after free tier).
6. Add to `.env.local`:

```env
GOOGLE_MAPS_API_KEY=AIza...
```

**Cost:** Pay-per-use after free credit. Typical pre-launch spend: **$0–25/mo** unless you have heavy address volume.

### 5.8 Prime the enrichment cache (first full report)

Tier-1 location data is populated by the Trigger task `refresh-enrichment-cache` (monthly cron). Before your first full report in a new environment:

1. Complete [§7 Trigger.dev](#7-triggerdev-background-jobs) with all enrichment keys set on Trigger.dev.
2. Run **`refresh-enrichment-cache` once** from the Trigger.dev dashboard (Tasks → `refresh-enrichment-cache` → Test run), **or**
3. Rely on on-demand API Ninjas fetches on first paid report (slower, more API spend).

Recommended: always run manual tier-1 refresh once after deploy.

---

## 6. Stripe (payments)

Product model: **$15 one-time Decision Pass**, 90 days, **10** full report runs. No subscriptions or top-ups.

### 6.1 Choose test vs live mode

| Mode | When to use | Keys |
|------|-------------|------|
| **Test** | Local dev, safe card testing | `sk_test_...`, test Price IDs |
| **Live** | Production charges real money | `sk_live_...`, live Price IDs |

**This repo’s documented Price ID is live mode** (see [`STRIPE_SETUP.md`](implementation/STRIPE_SETUP.md)). For local dev, create matching products in **test mode** or use Stripe’s test cards with live keys only if you accept real charges.

### 6.2 Create product & price (if not already done)

1. [dashboard.stripe.com](https://dashboard.stripe.com) → toggle **Test mode** (top right) for dev.
2. **Product catalog** → **Add product**.
   - Name: `What's My Offer - Decision Pass`
   - Description: 90 days, 10 full reports
3. Add a **one-time** price: **$15.00 USD**.
4. Copy the **Price ID** (`price_...`).

Existing live-mode IDs (account `acct_1TWP6SKFBNAOpMA0`):

| Item | Price ID |
|------|----------|
| Decision Pass | `price_1TfQIgKFBNAOpMA0GJfONfRt` |

```env
STRIPE_DECISION_PASS_PRICE_ID=price_...
```

### 6.3 API secret key

1. **Developers** → **API keys**.
2. Reveal **Secret key** → `.env`:

```env
STRIPE_SECRET_KEY=sk_test_...   # or sk_live_...
```

### 6.4 Webhook — production

1. **Developers** → **Webhooks** → **Add endpoint**.
2. Endpoint URL:

   ```
   https://YOUR_DOMAIN/api/stripe/webhook
   ```

   Example: `https://whatsmyoffer.com/api/stripe/webhook`

3. **Select events** (minimum):

   - `checkout.session.completed` — activates Decision Pass after payment
   - `checkout.session.expired` — marks pending checkout expired
   - `charge.refunded` — suspends pass on refund
   - `payment_intent.payment_failed` — suspends pass on failed payment

4. After creating the endpoint, open it → **Signing secret** → `.env`:

```env
STRIPE_WEBHOOK_SECRET=whsec_...
```

5. In **Vercel**, set the same `STRIPE_WEBHOOK_SECRET` for Production (each endpoint has its own secret).

### 6.5 Webhook — local development

Install [Stripe CLI](https://stripe.com/docs/stripe-cli):

```bash
stripe login
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

The CLI prints a **webhook signing secret** (`whsec_...`). Put **that** in `.env.local` as `STRIPE_WEBHOOK_SECRET` while the listener is your active endpoint (it differs from the dashboard production secret).

When using `npm run dev:local`, `stripe listen` runs automatically — copy the printed `whsec_...` into `.env.local` and restart if the secret changes.

### 6.6 Test checkout flow

1. Sign in at `/login`.
2. Open a workspace → purchase Decision Pass (or `POST /api/stripe/checkout` with `{ "purpose": "decision_pass", "workspaceId": "..." }`).
3. Stripe test card: `4242 4242 4242 4242`, any future expiry, any CVC.
4. After payment, verify:
   - Stripe CLI or dashboard shows `checkout.session.completed` delivered.
   - Supabase **Table Editor** → `decision_passes` → new row, `status: active`, `amount_paid_cents: 1500`, `report_limit: 10`.

---

## 7. Trigger.dev (background jobs)

Handles full report generation, enrichment batches, negotiation/export generation, and scheduled cache refresh. See [API keys inventory](#api-keys-inventory-what-you-need-today) for the complete env var list and task IDs.

### 7.1 Create a Trigger.dev project

1. [cloud.trigger.dev](https://cloud.trigger.dev) → sign up / log in.
2. **New project** → name it (e.g. `whatsmyoffer`).
3. Note **Project ref** (`proj_...`) from project settings.

```env
TRIGGER_PROJECT_REF=proj_...
```

### 7.2 API keys

1. Project → **API Keys** (or **Dev** vs **Prod** environments).
2. Copy **Secret key** for the environment you’re using:

```env
TRIGGER_SECRET_KEY=tr_dev_...    # local dev
# TRIGGER_SECRET_KEY=tr_prod_... # production deploy
```

`trigger.config.ts` reads `TRIGGER_PROJECT_REF` from the environment.

### 7.3 Environment variables on Trigger.dev (production workers)

In Trigger.dev dashboard → your project → **Environment Variables** (Production + Dev), set every row from [Trigger.dev cloud environment variables](#triggerdev-cloud-environment-variables) above. `TRIGGER_SECRET_KEY` is often auto-injected per environment; add the Supabase + enrichment + Gemini keys manually.

### 7.4 Local development

One command (recommended):

```bash
npx trigger.dev login   # once
stripe login        # once
npm run dev:local
```

Or two terminals: `npm run dev` + `npm run trigger:dev`.

Without the Trigger worker, full reports stay `queued`.

### 7.5 Deploy tasks to production

```bash
npm run trigger:deploy
```

Uses the `trigger.dev` CLI (not `npx trigger` — that package does not exist). Pin matches `@trigger.dev/sdk` in `package.json`.

After deploy, check the Trigger dashboard for all tasks listed in [Trigger.dev cloud environment variables](#triggerdev-cloud-environment-variables). Schedules only run in cloud after `trigger:deploy`.

---

## 8. Vercel (deployment)

### 8.1 Connect repository

1. [vercel.com](https://vercel.com) → **Add New** → **Project** → import this Git repo.
2. Framework preset: **Next.js** (auto-detected).
3. Build command: `npm run build` (default).

### 8.2 Environment variables

**Project Settings** → **Environment Variables** → add **every** key from [`.env.example`](../.env.example) for **Production** (and Preview if you test PRs).

Critical production values:

```env
NEXT_PUBLIC_SITE_URL=https://whatsmyoffer.com
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...          # from Stripe *production* webhook endpoint
STRIPE_DECISION_PASS_PRICE_ID=price_...
TRIGGER_SECRET_KEY=tr_prod_...
TRIGGER_PROJECT_REF=proj_...
GOOGLE_GENERATIVE_AI_API_KEY=...
APIFY_TOKEN=...
API_NINJAS_KEY=...
BLS_API_KEY=...
FBI_CRIME_API_KEY=...
EPA_AIRNOW_API_KEY=...
FINNHUB_API_KEY=...
GOOGLE_MAPS_API_KEY=...
NEXT_PUBLIC_HCAPTCHA_SITE_KEY=...    # required when CAPTCHA enabled in production
```

Redeploy after changing env vars.

### 8.3 Custom domain

1. **Settings** → **Domains** → add `whatsmyoffer.com` (and `www` if needed).
2. Update DNS per Vercel instructions.
3. Update Supabase **Site URL** and **Redirect URLs** to the production domain.
4. Update Google OAuth authorized domains if using restricted consent screen.
5. Update Stripe webhook URL to production domain.

### 8.4 Post-deploy

```bash
npm run trigger:deploy   # from your machine, with prod Trigger credentials
```

Confirm Stripe production webhook deliveries succeed (Developers → Webhooks → endpoint → recent events).

---

## Enrichment sources not wired (and why)

Some sources appear in the research catalog ([`ENRICHMENT_DATA.md`](implementation/ENRICHMENT_DATA.md)) but are **not** separate live modules in v1. This is **not** primarily a monthly SaaS cost decision — most are free. The reasons are engineering priority and overlap with what you already have:

| Source | Status | Why not a separate live module |
|--------|--------|--------------------------------|
| **Zillow ZORI** / **Redfin** | Not wired | Free bulk CSV; need ingest pipeline. **API Ninjas housing bundle** (property tax, sales tax, mortgage) covers housing pressure for v1. |
| **BEA RPP** | Not wired | Free government metro COL index; would improve `colIndex` vs property-tax proxy. |
| **CareerOneStop** (DOL) | Not wired | Separate DOL API credentials (user ID + token) beyond `BLS_API_KEY`. **BLS OEWS national mean** + **Census ACS** median income are the salary fallback when Levels.fyi has no samples. |
| **WARN layoff filings** | Not wired as standalone | **Apify Layoffs.fyi** already supplies layoff events in `company_health`. A WARN ingest would duplicate signal for extra engineering. |
| **Walk Score** | Permanently excluded | Product decision in [`VISION.md`](VISION.md) — not used. |
| **NCES / Commonwealth / CMS** (per-metro live) | Reference ingest only | Tier-1 cron writes state-level proxy payloads from bulk reference data, not live per-district API calls. Good enough for v1 family/healthcare signals. |

**When to add them:** After launch, if users report weak COL/schools signals in specific metros, ZORI ingest and NCES live lookups are the highest ROI — still $0 data cost, mostly build time.

---

### Log sanitization (API keys in URLs)

Several enrichment providers require API keys in query strings (Finnhub, EPA AirNow, FBI Crime, Google Distance Matrix). These calls are server-side only over HTTPS. Ensure production log pipelines (Vercel, Supabase, Trigger.dev) do **not** log full request URLs with query strings. Google Distance Matrix does not support header-based API keys — query param is required.

---

## Production security (hosted Supabase)

### Authentication
1. **Dashboard → Authentication → Providers → Email**
   - Minimum password length: **8**
   - Password requirements: **lower_upper_letters_digits_symbols**
2. **Dashboard → Authentication → Attack Protection → CAPTCHA**
   - Enable hCaptcha; set secret from `HCAPTCHA_SECRET`
   - Add `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` to Vercel env
3. **Dashboard → Authentication → URL Configuration**
   - Site URL: `{NEXT_PUBLIC_SITE_URL}`
   - Redirect URLs: `{NEXT_PUBLIC_SITE_URL}/auth/callback`, `{NEXT_PUBLIC_SITE_URL}/auth/callback/**`
4. **Session cookies:** confirm `SameSite=Lax` minimum (Strict preferred if OAuth allows)

### Database network restrictions
1. **Dashboard → Project Settings → Database → Network Restrictions**
2. Allow only Vercel deployment egress IPs + developer static IPs
3. Block `0.0.0.0/0` in production

---

## 9. End-to-end verification

Run locally:

```bash
npm test
npx tsc --noEmit
npm run lint
npm run build
```

Manual checklist:

- [ ] `/login` — email sign-up and sign-in work
- [ ] `/login` — sign-up confirmation email arrives (Resend + Supabase SMTP, [§1.6](#16-resend-auth-email-via-supabase-smtp))
- [ ] `/login` — Google OAuth works (if configured)
- [ ] Create workspace + offers
- [ ] Teaser report generates (no Trigger required)
- [ ] `npm run trigger:dev` running → full report completes (requires Decision Pass + enrichment keys)
- [ ] Stripe checkout → webhook → `decision_passes` row
- [ ] Production: Vercel deploy loads `/workspace` after auth
- [ ] Production: Trigger dashboard shows successful `generate-full-report` runs

---

## Complete `.env` checklist

Copy this table and check off each variable:

| Variable | Section |
|----------|---------|
| `NEXT_PUBLIC_SITE_URL` | [§2](#2-local-environment-file) / [§8](#8-vercel-deployment) |
| `NEXT_PUBLIC_SUPABASE_URL` | [§1](#1-supabase-database--auth) |
| `SUPABASE_URL` | [§1](#1-supabase-database--auth) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | [§1](#1-supabase-database--auth) |
| `SUPABASE_SERVICE_ROLE_KEY` | [§1](#1-supabase-database--auth) |
| `GOOGLE_GENERATIVE_AI_API_KEY` | [§4](#4-google-gemini-ai) |
| `API_NINJAS_KEY` | [§5.1](#51-api-ninjas-tax--cost-of-living) |
| `APIFY_TOKEN` | [§5.2](#52-apify-company-intelligence) |
| `BLS_API_KEY` | [§5.3](#53-bls-wages-unemployment-benefits) |
| `FBI_CRIME_API_KEY` | [§5.4](#54-fbi-crime-data-apidatagov) |
| `EPA_AIRNOW_API_KEY` | [§5.5](#55-epa-airnow-air-quality) |
| `FINNHUB_API_KEY` | [§5.6](#56-finnhub-company-news) |
| `GOOGLE_MAPS_API_KEY` | [§5.7](#57-google-maps-commute) |
| `STRIPE_SECRET_KEY` | [§6](#6-stripe-payments) |
| `STRIPE_WEBHOOK_SECRET` | [§6](#6-stripe-payments) |
| `STRIPE_DECISION_PASS_PRICE_ID` | [§6](#6-stripe-payments) |
| `TRIGGER_SECRET_KEY` | [§7](#7-triggerdev-background-jobs) |
| `TRIGGER_PROJECT_REF` | [§7](#7-triggerdev-background-jobs) |

**Local file:** use `.env.local` ([§2](#2-local-environment-file)). **Not in env files:** Google OAuth → Supabase dashboard ([§3](#3-google-oauth-sign-in)); Resend → Supabase SMTP password ([§1.6](#16-resend-auth-email-via-supabase-smtp)).

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| `Missing required environment variable: X` | `.env.local` incomplete | Add variable; restart `npm run dev:local` |
| `Unauthorized` on API routes | Not signed in or wrong anon key | Sign in; verify `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| Google `redirect_uri_mismatch` | Wrong URI in Google Console | Use `https://<ref>.supabase.co/auth/v1/callback` |
| `auth_callback_failed` | Supabase redirect URLs | Add `https://yourdomain/auth/callback` |
| `Error sending confirmation mail` | Resend SMTP / domain | [§1.6](#16-resend-auth-email-via-supabase-smtp) — verify domain, API key in SMTP password |
| Auth emails stop after ~30/hour | Supabase rate limit | Authentication → Rate Limits → increase email cap |
| Webhook 400 signature | Wrong `STRIPE_WEBHOOK_SECRET` | Local: use CLI `stripe listen` secret; prod: use dashboard endpoint secret |
| Checkout works, no Decision Pass | Webhook not received | Check Stripe webhook logs; verify URL and events |
| Full report stuck `queued` | Trigger worker offline | Run `npm run trigger:dev` or deploy Trigger |
| Full report fails immediately | Quota RPC missing | `supabase db push` (migration `20260607000000_report_quota_rpc`) |
| Enrichment hard fail | Missing any enrichment key or empty cache | Set all keys in [§5](#5-enrichment-api-keys); run `refresh-enrichment-cache` on Trigger.dev |
| Trigger task env error | Vars not on Trigger.dev | Set service role + API keys in Trigger project env |

---

## Related docs (deep dives)

| Doc | Contents |
|-----|----------|
| [`implementation/DATABASE_SETUP.md`](implementation/DATABASE_SETUP.md) | Migrations, local Docker Supabase, schema map |
| [`implementation/STRIPE_SETUP.md`](implementation/STRIPE_SETUP.md) | Existing live Price IDs for this Stripe account |
| [`implementation/GOOGLE_OAUTH_SETUP.md`](implementation/GOOGLE_OAUTH_SETUP.md) | OAuth-only quick reference |
| [`implementation/RESEND_SETUP.md`](implementation/RESEND_SETUP.md) | Resend + Supabase SMTP quick reference |
| [`implementation/ENV_VARS.md`](implementation/ENV_VARS.md) | Variable scope and code references |
| [`STATUS.md`](STATUS.md) | Current product implementation status |
