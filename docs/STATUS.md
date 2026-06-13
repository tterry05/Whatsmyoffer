# Status

**Updated:** 2026-06-09

## Product snapshot

What's My Offer is a **pre-launch** Next.js 16 app: marketing site + authenticated workspace for comparing up to 6 US job offers (current job + 5 new), with teaser reports (free), Decision Pass checkout ($15 / 90 days / 10 full reports), Trigger.dev-backed full reports, negotiation scripts, and AI exports.

| Area | State |
|------|-------|
| Tests | **169 passing** (`npm test`) — component + unit coverage for new workspace primitives |
| Build | Turbopack compiles; `tsc` may fail on Stripe types in some environments (see troubleshooting) |
| Deploy | Vercel-ready once env vars and `NEXT_PUBLIC_SITE_URL` are set |
| Auth | Email/password + Google OAuth via Supabase; Resend SMTP for production mail |
| Pricing | `$15` one-time Decision Pass, 90 days, **10** full reports per pass |
| Workspace UI | **Map-first dashboard** — OfferSidebar + USA map + 8-category PrioritySliders wired; weighted adjusted value drives rankings |
| Enrichment | **10 categories**; live: API Ninjas, Apify, optional Finnhub; Phase 4 adds optional BLS + Walk Score + Census + CMS with seed fallbacks |
| Database | `supabase db push` required; includes report quota RPC (`20260607000000_report_quota_rpc.sql`) |

## Operator setup

**Start here:** [`docs/SETUP_GUIDE.md`](SETUP_GUIDE.md) — every API key, dashboard, webhook, and Trigger.dev env var in one checklist.

**API keys you must source today (no new providers were added in the audit work):**

| Service | Env var | Used for |
|---------|---------|----------|
| Supabase | `NEXT_PUBLIC_SUPABASE_*`, `SUPABASE_SERVICE_ROLE_KEY` | Auth, DB, RLS |
| Google AI Studio | `GOOGLE_GENERATIVE_AI_API_KEY` | Offer parsing, report narrative, negotiation, exports |
| API Ninjas | `API_NINJAS_KEY` | Live tax + cost-of-living (paid reports) |
| Apify | `APIFY_TOKEN` | Glassdoor, Blind, Levels.fyi, Layoffs.fyi scrapers |
| Stripe | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_DECISION_PASS_PRICE_ID` | Decision Pass checkout |
| Trigger.dev | `TRIGGER_SECRET_KEY`, `TRIGGER_PROJECT_REF` | Background jobs + cron |
| Finnhub | `FINNHUB_API_KEY` | Optional — company news; degrades gracefully if omitted |

Google OAuth and Resend are configured in **dashboards only** (not `.env`). See SETUP_GUIDE §1.6 and §3.

**Planned but not wired yet** (Phase 4 of audit spec): BLS, Walk Score, FBI Crime, EPA AirNow, Census ACS, CMS, NCES as live enrichment providers. Do **not** sign up for these until Phase 4 is implemented.

## Implementer docs

| Doc | Path |
|-----|------|
| Agent guide | [`docs/implementation/README.md`](implementation/README.md) |
| Product | [`docs/implementation/PRD.md`](implementation/PRD.md) |
| Architecture | [`docs/implementation/ARCHITECTURE.md`](implementation/ARCHITECTURE.md) |
| Enrichment (sources & runtime) | [`docs/implementation/ENRICHMENT_DATA.md`](implementation/ENRICHMENT_DATA.md) |
| Env reference | [`docs/implementation/ENV_VARS.md`](implementation/ENV_VARS.md) |
| Audit resolution spec | [`docs/superpowers/specs/2026-06-09-audit-resolution-workspace-redesign.md`](superpowers/specs/2026-06-09-audit-resolution-workspace-redesign.md) |
| Audit implementation plan | [`docs/superpowers/plans/2026-06-09-audit-resolution-workspace-redesign.md`](superpowers/plans/2026-06-09-audit-resolution-workspace-redesign.md) |

## Audit resolution (2026-06-09)

Work from commit `75f0e7b` ("code code code") through `HEAD`. Spec: [`2026-06-09-audit-resolution-workspace-redesign.md`](superpowers/specs/2026-06-09-audit-resolution-workspace-redesign.md).

| Phase | Goal | Status |
|-------|------|--------|
| **0** | Fix lucide-react SSR on SEO pages | **Done** — `components/seo/SeoIcons.tsx` client wrapper |
| **1** | Map-first workspace redesign | **Done** |
| **2** | 8-category priority weights + weighted math | **Done** |
| **3** | Gap fixes (password, reorder, teaser loading, StaleBanner test) | **Done** — includes `swap_offer_order` migration |
| **4** | Live enrichment API upgrades | **Done** — BLS, Census, Walk Score, CMS integrated with seed fallbacks; optional `BLS_API_KEY`, `WALK_SCORE_API_KEY` |

### Key decisions (unchanged)

- Repo is the full app (marketing + product).
- Server-mediated mutations; RLS for user CRUD; service role for webhooks, Trigger, cache.
- Offer letters and raw extracted text are not persisted.
- Full reports are paid snapshots; stale banner after workspace edits.
