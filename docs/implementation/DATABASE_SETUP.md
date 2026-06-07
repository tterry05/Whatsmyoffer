# Database & Platform Setup

> **Operators:** For the full step-by-step setup (Stripe, Trigger, OAuth, API keys, Vercel), use **[`docs/SETUP_GUIDE.md`](../SETUP_GUIDE.md)**. This doc is the database-focused supplement.

**Goal:** After migrations, environment variables, Trigger.dev, and external provider keys are configured, the app runs end-to-end with no placeholder data paths.

---

## Quick start (remote Supabase — recommended)

Your project ref is in the Supabase dashboard URL: `https://supabase.com/dashboard/project/<ref>`.

```bash
# 1. Install CLI (if needed): https://supabase.com/docs/guides/cli
supabase --version

# 2. Link this repo to your Supabase project
supabase login
supabase link --project-ref YOUR_PROJECT_REF

# 3. Push migrations to remote (schema + RLS only — no seed rows)
supabase db push

# 4. Environment
cp .env.example .env
# Fill in every required key from sections below, then:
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
supabase db reset       # applies migrations only (seed disabled)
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
| `supabase/migrations/20260606181500_initial_schema.sql` | Full product schema: users, workspaces, offers, billing ledger, report runs, enrichment cache, RLS, auth sync triggers |
| `supabase/migrations/20260606210000_remove_seed_enrichment.sql` | Deletes any legacy `provider = 'seed'` rows from remote databases |

`enrichment_cache` starts **empty**. It is populated by:

1. **Trigger.dev** `refresh-enrichment-cache` (monthly cron) — tax, COL, salary benchmarks, benefits, local economy for active offer locations
2. **On-demand live providers** during paid reports — API Ninjas (tax/COL) and Apify (company health) on cache miss

**Auth → `public.users`:** Signing up via Supabase Auth automatically inserts a row into `public.users` (trigger `on_auth_user_created`).

There is no seeded login user — create one via `/login` or Supabase Dashboard → Authentication → Users.

---

## Environment variables (copy checklist)

Get these into `.env` (local) and Vercel (production). **All listed keys are required** unless marked optional.

### Supabase

| Variable | Where to find it |
|----------|------------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Dashboard → Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Settings → API → `anon` or **publishable** key |
| `SUPABASE_URL` | Same as `NEXT_PUBLIC_SUPABASE_URL` (optional alias) |
| `SUPABASE_SERVICE_ROLE_KEY` | Settings → API → **service_role** secret (server only) |

### Stripe

1. Decision Pass is **$15** (launch; 50% off $30) with **10** full report runs per purchase — see [`STRIPE_SETUP.md`](STRIPE_SETUP.md) for the configured Price ID.
2. Set `STRIPE_SECRET_KEY` (test or live).
3. Add webhook endpoint: `https://YOUR_DOMAIN/api/stripe/webhook` → events: `checkout.session.completed`.
4. Set `STRIPE_WEBHOOK_SECRET` from the webhook signing secret.

Local webhook forwarding:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

### Trigger.dev (background jobs + cron)

| Schedule | Task ID | Cron (UTC) | Purpose |
|----------|---------|------------|---------|
| Monthly | `refresh-enrichment-cache` | `0 6 1 * *` | Tier 1 cache refresh → `enrichment_cache` |
| On demand | `generate-full-report` | — | Paid report enrichment + snapshot persistence |

**Setup:**

```bash
npm install --legacy-peer-deps
npx trigger login
# Set TRIGGER_PROJECT_REF in .env from Trigger.dev dashboard
npm run trigger:dev    # local worker
npm run trigger:deploy # production schedules + tasks
```

Set in `.env` / Vercel / Trigger.dev project env:

- `TRIGGER_SECRET_KEY`
- `TRIGGER_PROJECT_REF`
- `SUPABASE_SERVICE_ROLE_KEY`
- `APIFY_TOKEN`, `API_NINJAS_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`

### Gemini / enrichment

| Variable | Used for |
|----------|----------|
| `GOOGLE_GENERATIVE_AI_API_KEY` | Ephemeral offer parsing (Gemini structured output) |
| `APIFY_TOKEN` | Company sentiment scrapers (on-demand + future weekly cron) |
| `API_NINJAS_KEY` | Live tax + cost-of-living enrichment |

---

## End-to-end smoke test

After migrations + `.env` + Trigger.dev worker are set:

```bash
npm run dev
# In a second terminal:
npm run trigger:dev
```

1. Open `http://localhost:3000/login` → sign up / sign in.
2. Confirm `public.users` row exists (Dashboard → Table Editor).
3. Create a workspace and offers.
4. Generate a **teaser** report — uses offer math only (no enrichment cache required).
5. Run `refresh-enrichment-cache` once from Trigger.dev dashboard (or wait for monthly cron) before first **full report** if offers lack tax/COL cache rows.
6. Test Stripe checkout (test mode) → webhook activates `decision_passes`.
7. Request a **full report** → dispatches `generate-full-report` to Trigger.dev.

**Automated verification:**

```bash
npm test
npm run build
node scripts/verify-demo-math.mjs
```

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `Missing required environment variable` | Fill the named key in `.env` and restart |
| `Unauthorized` on API routes | Check `NEXT_PUBLIC_SUPABASE_ANON_KEY`; sign in first |
| RLS insert fails | User must own the workspace; use user-scoped client, not service role in browser |
| Webhook 400 signature | `STRIPE_WEBHOOK_SECRET` must match active Stripe CLI listener or dashboard endpoint |
| Full report fails enrichment | Run `refresh-enrichment-cache` task; confirm `API_NINJAS_KEY` and `APIFY_TOKEN` |
| Full report stuck `queued` | Start Trigger.dev worker: `npm run trigger:dev` or deploy to cloud |
| Cron not running | Schedules activate only after `npm run trigger:deploy`; check Trigger.dev dashboard → Schedules |

---

## File map

```
supabase/
  config.toml              # Local dev ports (seed disabled)
  migrations/
    20260606181500_initial_schema.sql
    20260606210000_remove_seed_enrichment.sql
  seed.sql                 # Intentionally empty

trigger/
  generate-full-report.ts
  refresh-enrichment-cache.ts
  offer-tasks.ts

docs/implementation/schema/
  supabase-schema-migration.sql   # Source blueprint (keep in sync with migrations)
```

When changing schema: edit migration SQL → `supabase migration new <name>` → `supabase db push`.
