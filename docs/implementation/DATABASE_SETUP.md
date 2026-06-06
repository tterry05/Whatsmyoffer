# Database & Platform Setup

**Goal:** After the implementation plan (Tasks 1–12) is complete, you should only need to:

1. Apply Supabase migrations + seed data
2. Copy `.env.example` → `.env` and fill in keys
3. Deploy Trigger.dev scheduled jobs (cron)
4. Run the app

---

## Quick start (remote Supabase — recommended)

Your project ref is in the Supabase dashboard URL: `https://supabase.com/dashboard/project/<ref>`.

```bash
# 1. Install CLI (if needed): https://supabase.com/docs/guides/cli
supabase --version

# 2. Link this repo to your Supabase project
supabase login
supabase link --project-ref YOUR_PROJECT_REF

# 3. Push migrations to remote (creates all tables, RLS, triggers, baseline enrichment seed)
supabase db push

# 4. Environment
cp .env.example .env
# Fill in keys from sections below, then:
npm install --legacy-peer-deps
npm run dev
```

**Verify database:**

```bash
supabase migration list
# Dashboard → Table Editor: expect users, workspaces, offers, decision_passes, report_runs, enrichment_cache, etc.
```

---

## Quick start (local Supabase + Docker)

```bash
supabase start          # starts local Postgres, Auth, Studio on http://localhost:54323
supabase db reset       # applies migrations + supabase/seed.sql
cp .env.example .env
```

Set local values in `.env`:

```env
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<from supabase status output>
SUPABASE_SERVICE_ROLE_KEY=<from supabase status output>
```

---

## What the migrations create

| Migration | Contents |
|-----------|----------|
| `supabase/migrations/20260606181500_initial_schema.sql` | Full product schema: users, workspaces, offers, billing ledger, report runs, enrichment cache, RLS, auth sync triggers, **baseline teaser enrichment seed** (tax/COL for WA/TX/TN/FL, Seattle, NYC) |

| Seed file | When it runs |
|-----------|--------------|
| `supabase/seed.sql` | **Local only** — on `supabase db reset`. Extra `company_entities` + enrichment rows for dev. |

**Auth → `public.users`:** Signing up via Supabase Auth automatically inserts a row into `public.users` (trigger `on_auth_user_created`).

There is no seeded login user — create one via `/login` or Supabase Dashboard → Authentication → Users.

---

## Environment variables (copy checklist)

Get these into `.env` (local) and Vercel (production):

### Supabase

| Variable | Where to find it |
|----------|------------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Dashboard → Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Settings → API → `anon` or **publishable** key |
| `SUPABASE_URL` | Same as `NEXT_PUBLIC_SUPABASE_URL` (optional alias) |
| `SUPABASE_SERVICE_ROLE_KEY` | Settings → API → **service_role** secret (server only) |

### Stripe

1. Create products: **Decision Pass ($29)** and **Top-up ($9 / 3 runs)** in Stripe Dashboard.
2. Set `STRIPE_SECRET_KEY` (test or live).
3. Add webhook endpoint: `https://YOUR_DOMAIN/api/stripe/webhook` → events: `checkout.session.completed`.
4. Set `STRIPE_WEBHOOK_SECRET` from the webhook signing secret.

Local webhook forwarding:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

### Trigger.dev (background jobs + cron)

Scheduled enrichment refresh runs on **Trigger.dev**, not Supabase `pg_cron`.

| Schedule | Task ID | Cron (UTC) | Purpose |
|----------|---------|------------|---------|
| Monthly | `refresh-enrichment-cache` | `0 8 1 * *` | Tier 1 government/bulk → `enrichment_cache` |
| Weekly | `refresh-company-scrapes` | `0 6 * * 1` | Apify Glassdoor/Blind/Levels → `enrichment_cache` |

**Setup:**

```bash
# Install Trigger.dev (when ready to wire production tasks)
npm install @trigger.dev/sdk@latest @trigger.dev/build@latest

# Copy blueprints from docs/implementation/
#   trigger.config.blueprint.ts → trigger.config.ts
#   Extend trigger/offer-tasks.ts per TRIGGER_TASKS.ts

npx trigger login
npx trigger init   # links TRIGGER_PROJECT_REF
npx trigger dev    # local worker + dev secret
npx trigger deploy # production schedules go live after deploy
```

Set in `.env` / Vercel / Trigger.dev project env:

- `TRIGGER_SECRET_KEY`
- `TRIGGER_PROJECT_REF`
- `SUPABASE_SERVICE_ROLE_KEY` (tasks write `enrichment_cache`)
- `APIFY_TOKEN`, `API_NINJAS_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`

Blueprint implementations live in [`TRIGGER_TASKS.ts`](TRIGGER_TASKS.ts). Copy schedule tasks into `trigger/offer-tasks.ts` before first `trigger deploy`.

### Gemini / enrichment

| Variable | Used for |
|----------|----------|
| `GOOGLE_GENERATIVE_AI_API_KEY` | Ephemeral offer parsing, paid report narratives |
| `APIFY_TOKEN` | Company sentiment scrapers (weekly cron) |
| `API_NINJAS_KEY` | Live tax take-home estimates |

---

## End-to-end smoke test

After migrations + `.env` are set:

```bash
npm run dev
```

1. Open `http://localhost:3000/login` → sign up / sign in.
2. Confirm `public.users` row exists (Dashboard → Table Editor).
3. Create a workspace via server actions (workspace UI when built) or API.
4. Generate a **teaser** report — uses seeded `enrichment_cache` (no Trigger.dev required).
5. Test Stripe checkout (test mode) → webhook activates `decision_passes`.
6. Request a **full report** → requires Trigger.dev worker running (`npx trigger dev`).

**Automated verification:**

```bash
npx vitest run
npm run build
node scripts/verify-demo-math.mjs
```

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `Unauthorized` on API routes | Check `NEXT_PUBLIC_SUPABASE_ANON_KEY`; sign in first |
| RLS insert fails | User must own the workspace; use user-scoped client, not service role in browser |
| Webhook 400 signature | `STRIPE_WEBHOOK_SECRET` must match active Stripe CLI listener or dashboard endpoint |
| Teaser missing COL/tax | Run `supabase db push`; confirm `enrichment_cache` has seed rows |
| Full report stuck `queued` | Start Trigger.dev worker: `npx trigger dev` or deploy to cloud |
| Cron not running | Schedules activate only after `npx trigger deploy`; check Trigger.dev dashboard → Schedules |

---

## File map

```
supabase/
  config.toml              # Local dev ports, seed enabled
  migrations/
    20260606181500_initial_schema.sql
  seed.sql                 # Local dev extras (company_entities, more cache rows)

docs/implementation/schema/
  supabase-schema-migration.sql   # Source blueprint (keep in sync with migrations)
```

When changing schema: edit migration SQL → `supabase migration new <name>` → `supabase db push`.
