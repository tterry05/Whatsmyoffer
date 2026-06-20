# Launch Checklist — E2E

Use this after pulling latest code. Founder vision: [`VISION.md`](VISION.md). Setup details: [`SETUP_GUIDE.md`](SETUP_GUIDE.md).

## 1. Database

```bash
supabase db reset
# or remote: supabase db push
```

Confirm migration `20260613120000_vision_rebuild.sql` applied (one workspace per user, 30+ offer columns).

## 2. Environment (`.env.local`)

Copy [`.env.example`](../.env.example). **All keys below are required** for paid full reports:

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_SITE_URL` | OAuth + checkout redirects |
| `NEXT_PUBLIC_SUPABASE_URL` / `SUPABASE_URL` | Database + auth |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client auth |
| `SUPABASE_SERVICE_ROLE_KEY` | Server + Trigger + cache |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Parse + narratives |
| `API_NINJAS_KEY` | Premium tax, housing, company financials, macro |
| `APIFY_TOKEN` | Company scrapers |
| `BLS_API_KEY` | Wages, unemployment, benefits |
| `FBI_CRIME_API_KEY` | Crime (api.data.gov) |
| `EPA_AIRNOW_API_KEY` | Air quality |
| `FINNHUB_API_KEY` | Company news |
| `GOOGLE_MAPS_API_KEY` | Commute distance matrix |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` / `STRIPE_DECISION_PASS_PRICE_ID` | Decision Pass |
| `TRIGGER_SECRET_KEY` / `TRIGGER_PROJECT_REF` | Background jobs |

**How to get each enrichment key:** [`SETUP_GUIDE.md` §5](SETUP_GUIDE.md#5-enrichment-api-keys).

**Excluded:** Walk Score (permanent).

Full reference: [`docs/implementation/ENV_VARS.md`](implementation/ENV_VARS.md)

## 3. Trigger.dev

1. Copy server env vars into Trigger.dev → Project → Environment Variables (same as `.env.local` server keys).
2. `npm run trigger:deploy`
3. Verify tasks: `generate-full-report`, `run-full-enrichment`, `refresh-enrichment-cache`, `refresh-company-scrapes`, `parse-offer-ephemeral`
4. **Prime tier-1 cache** (first time): run `refresh-enrichment-cache` — seeds BLS/FBI/EPA/KFF/NCES bulk data. **API Ninjas rows fill on first paid report** (cache-first; not bulk-loaded by cron).

Local dev: `npm run dev:local` (Next + Trigger worker + Stripe webhook).

## 4. Gemini

- Key from [Google AI Studio](https://aistudio.google.com/apikey)
- Models configured in `lib/ai/gemini.ts` / `lib/ai/provider.ts`

## 5. Verification commands

```bash
npm install --legacy-peer-deps
npm test
npm run build
npm run dev:local
```

## 6. E2E smoke (test@test.com)

1. Sign in → `/workspace` redirects to sole workspace
2. Add offer (all tabs) or parse offer letter → confirm `needs_review` fields
3. Set priorities → **Generate preview** (teaser: ranks + signals, no exact $)
4. Map: pin detail shows locked $; tooltip shows "Locked" without pass
5. Stripe checkout → Decision Pass active
6. **Generate full report** → `/report/[id]` renders snapshot
7. Edit offer → stale banner → rerun report
8. Negotiation script + AI export (if entitled)

9. Privacy UX: login shows trust strip; parse panel shows ephemeral notice; app nav has Privacy link; `/privacy` describes offer parsing; settings delete copy visible

## 7. Alignment status

When all steps pass: product is at **100% vision alignment** for v1 pre-launch scope.

## 8. Security hardening (pre-launch)

### App (code)
- [ ] All tasks in `docs/superpowers/plans/2026-06-13-security-hardening.md` complete
- [ ] `npm test && npm run build && npm run security:check` pass
- [ ] `npm audit --audit-level=high` passes
- [ ] Migration `20260607000000_report_quota_rpc.sql` applied (`reserve_full_report_run` exists)

### Hosted Supabase (manual)
- [ ] hCaptcha: `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` on Vercel; secret in Supabase dashboard (see SETUP_GUIDE §1.7)
- [ ] Hosted Supabase → Authentication → Password: min 8 chars, complexity enabled
- [ ] Hosted Supabase → Authentication → CAPTCHA: hCaptcha enabled
- [ ] Hosted Supabase → URL Configuration: redirect allowlist includes `{SITE_URL}/auth/callback`
- [ ] DB network restrictions configured (no open `0.0.0.0/0`)

### Production headers
- [ ] `curl -I https://YOUR_DOMAIN` shows X-Frame-Options, CSP, HSTS
- [ ] CSP enforcing (not Report-Only)

### Manual security smoke
- [ ] `/login?next=//evil.com` → lands on `/workspace` (same origin)
- [ ] Cross-origin POST to `/api/account/delete` returns 403
- [ ] Auth sign-up/sign-in works with CAPTCHA enabled
