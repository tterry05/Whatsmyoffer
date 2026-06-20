# What's My Offer

US job-offer comparison app that ranks offers by **Adjusted Value** — total compensation after taxes, cost of living, benefits, commute, and enrichment signals (company health, local economy, quality of life, and more).

The public marketing site and authenticated product live in one Next.js repo: visitors see the demo on `/`, signed-in users manage workspaces at `/workspace`, generate paid reports, run negotiation drafts, and export AI summaries.

**Production:** [whatsmyoffer.app](https://whatsmyoffer.app)

---

## Features

| Area | What it does |
|------|----------------|
| **Workspace** | Create a decision workspace, add up to 6 offers (including current job), set priorities, view teaser enrichment |
| **Adjusted value** | Server-side math for tax drag, COL, benefits, commute, and equity |
| **Full reports** | Paid snapshot reports with rankings, per-offer breakdown, enrichment, and Gemini narrative |
| **Enrichment** | 10 categories — **29 sources**: API Ninjas premium (cache-first), Apify, Finnhub, BLS, Census, FBI, EPA, SEC, Google Maps |
| **Decision Pass** | $15 one-time Stripe checkout → 90 days, 10 full report runs |
| **AI tools** | Ephemeral offer-letter parse, negotiation script, report export (Gemini) |
| **Account** | Supabase Auth (email + Google), settings, hard delete with audit trail |

Offer letter text is parsed ephemerally and **not** stored in the database.

---

## Tech stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS 4
- **Database & auth:** Supabase (Postgres + RLS)
- **Payments:** Stripe Checkout + webhooks
- **Background jobs:** Trigger.dev v3 (enrichment batches, report generation)
- **AI:** Google Gemini (`@google/genai`)
- **Hosting:** Vercel

---

## Prerequisites

- Node.js 20+
- npm
- Accounts and keys for the services below — **start here:** [`docs/SETUP_GUIDE.md`](docs/SETUP_GUIDE.md) (step-by-step Supabase, Stripe, Trigger.dev, Google OAuth, API keys, Vercel)
- Supabase CLI for migrations (`supabase db push`)

---

## Quick start

```bash
git clone <repo-url>
cd Whatsmyoffer
npm install --legacy-peer-deps
cp .env.example .env.local   # fill using docs/SETUP_GUIDE.md
npm run dev:local            # Next.js + Trigger.dev + Stripe webhooks
```

Open [http://localhost:3000](http://localhost:3000). Product routes: `/login`, `/workspace`, `/settings`.

`dev:local` needs `stripe login` and `npx trigger login` once. PowerShell: `.\scripts\dev-local.ps1`

---

## Environment variables

Create `.env.local` in the project root (local dev; overrides `.env`). Required for the full product:

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL (default `https://whatsmyoffer.app`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key (browser + user-scoped server) |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role (Trigger tasks, webhooks, privileged cache writes) |
| `STRIPE_SECRET_KEY` | Stripe API |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signature verification |
| `STRIPE_DECISION_PASS_PRICE_ID` | Stripe Price ID for the Decision Pass |
| `TRIGGER_SECRET_KEY` | Trigger.dev dev/prod secret |
| `TRIGGER_PROJECT_REF` | Trigger project ref (also in `trigger.config.ts`) |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Gemini (parse, narrative, negotiation, export) |
| `API_NINJAS_KEY` | Premium: tax, housing, earnings, macro (cache-first) |
| `APIFY_TOKEN` | Company intelligence scrapers |
| `BLS_API_KEY` | Wages, unemployment, benefits benchmarks |
| `FBI_CRIME_API_KEY` | Crime signals (api.data.gov) |
| `EPA_AIRNOW_API_KEY` | Air quality |
| `FINNHUB_API_KEY` | Company news |
| `GOOGLE_MAPS_API_KEY` | Commute distance matrix |

Optional (degraded features without them): none at launch — Finnhub and all enrichment keys are required for paid reports.

See [`docs/implementation/ENV_VARS.md`](docs/implementation/ENV_VARS.md). Full app overview: [`docs/CURRENT_STATE.html`](docs/CURRENT_STATE.html).

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Next.js dev server |
| `npm run build` | Production build |
| `npm run start` | Serve production build locally |
| `npm run lint` | ESLint |
| `npm test` | Vitest (unit + integration) |
| `npm run test:watch` | Vitest watch mode |
| `npm run trigger:dev` | Trigger.dev local worker |
| `npm run trigger:deploy` | Deploy Trigger tasks |

---

## Project structure

```text
app/
  (marketing)/          # Public homepage, guides, compare pages
  (app)/                # Authenticated app: login, workspace, report, settings
  api/                  # Stripe, reports, parse, negotiation, export, delete
  auth/callback/        # Supabase OAuth callback
components/             # Marketing + workspace UI
lib/
  ai/                   # Gemini providers, parse, narrative, negotiation, export
  billing/              # Decision Pass, Stripe ledger, quota RPC helpers
  enrichment/           # Providers, Apify scrapers, cache, orchestration
  math/                 # Adjusted value engine
  reports/              # Snapshot builder, stale-state helpers
  supabase/             # Server/admin/browser clients
  trigger/              # Dispatch helpers for Trigger.dev
trigger/                # Trigger.dev task definitions
supabase/migrations/    # Postgres schema + RLS
tests/                  # Vitest unit and integration tests
proxy.ts                # Auth gate for /workspace, /report, /settings, /login
```

---

## Database

Schema and RLS live under [`supabase/migrations/`](supabase/migrations/). Apply to your Supabase project:

```bash
supabase link --project-ref <your-ref>
supabase db push
```

See [`docs/implementation/DATABASE_SETUP.md`](docs/implementation/DATABASE_SETUP.md) for the full flow.

**Important:** After pulling, ensure migration `20260607000000_report_quota_rpc.sql` is applied — full report generation depends on the `reserve_full_report_run` RPC.

---

## Testing

```bash
npm test
npx tsc --noEmit
npm run lint
npm run build
```

Integration tests mock Supabase and external APIs; they do not require a live database. Strategy and scope: [`docs/implementation/TESTING_FRAMEWORK.md`](docs/implementation/TESTING_FRAMEWORK.md).

---

## Deployment

### Vercel (Next.js)

1. Connect the repo to Vercel.
2. Set all required env vars for Production (and Preview if needed).
3. Set `NEXT_PUBLIC_SITE_URL` to your production domain.
4. Deploy — `npm run build` runs automatically.

```bash
npx vercel --prod
```

### Trigger.dev

Deploy tasks after env is configured on Trigger.dev:

```bash
npm run trigger:deploy
```

### Stripe webhooks

Point Stripe webhooks to `https://<your-domain>/api/stripe/webhook` and set `STRIPE_WEBHOOK_SECRET` in Vercel.

---

## Documentation

| Doc | Description |
|-----|-------------|
| **[`docs/SETUP_GUIDE.md`](docs/SETUP_GUIDE.md)** | **Start here — full platform setup (API keys, webhooks, OAuth)** |
| [`docs/implementation/PRD.md`](docs/implementation/PRD.md) | Product requirements |
| [`docs/implementation/ARCHITECTURE.md`](docs/implementation/ARCHITECTURE.md) | Routes, auth, data boundaries |
| [`docs/implementation/CONVENTIONS.md`](docs/implementation/CONVENTIONS.md) | Code and data conventions |
| [`docs/implementation/ENRICHMENT_DATA.md`](docs/implementation/ENRICHMENT_DATA.md) | Enrichment categories and providers |
| [`docs/STATUS.md`](docs/STATUS.md) | Current implementation status |
| [`docs/prompts/`](docs/prompts/) | Agent prompts (audits, logging, reviews) |
| [`AGENTS.md`](AGENTS.md) | Instructions for coding agents |

**For AI agents implementing features:** start at [`docs/implementation/README.md`](docs/implementation/README.md).

---

## Security notes

- User-scoped Supabase client + RLS for normal CRUD; service role only for webhooks, Trigger workers, and privileged cache writes.
- Server Actions and API routes authenticate per-request — do not rely on middleware alone for mutations.
- Do not log offer letter text, compensation details, or API secrets (see [`docs/prompts/LOGGING_IMPLEMENTATION_PROMPT.md`](docs/prompts/LOGGING_IMPLEMENTATION_PROMPT.md)).

---

## License

Private — all rights reserved unless otherwise noted in the repository.
