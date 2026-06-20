# Status

**Updated:** 2026-06-14  
**Vision source of truth:** [`docs/VISION.md`](VISION.md)  
**Interactive overview:** [`docs/CURRENT_STATE.html`](CURRENT_STATE.html)  
**Launch checklist:** [`docs/LAUNCH_CHECKLIST.md`](LAUNCH_CHECKLIST.md)

---

## Product snapshot

What's My Offer is a **pre-launch** Next.js 16 app: marketing site + authenticated workspace for comparing up to 6 US job offers, teaser preview (free), Decision Pass ($15 / 90 days / 10 reports), Trigger.dev reports, negotiation, AI exports.

**Alignment with founder vision: ~92%** (core product built; operator setup + a few UX/enrichment polish items remain).

| Area | State |
|------|-------|
| Tests | **239** passing — run `npm test` before deploy |
| Build | `npm run build` passes |
| Auth | Email/password + Google; forgot + change password |
| Pricing | $15 Decision Pass, 90 days, 10 reports |
| Workspace | One per user; `/workspace` auto-redirect |
| Workspace UI | Map-first layout, pin detail panel, $ locked without pass |
| Teaser | Paywalled preview (cache-only enrichment, no live API Ninjas) |
| Field storage | 30+ columns; tabbed OfferForm |
| Enrichment | **29-source** registry; cache-first API Ninjas premium layer |
| Tax math | API Ninjas income tax calculator (per-offer salary, FICA + state) |
| COL / housing | API Ninjas property tax + sales tax + mortgage; `colIndex` proxy |
| Commute | Google Distance Matrix when addresses provided |
| Company health | Apify + SEC EDGAR + API Ninjas earnings & insider (public cos) |
| Trigger.dev | `node-22` runtime, 8 tasks, monthly tier-1 cron (no API Ninjas bulk) |
| Full report UI | FullReportViewer + stale rerun CTA |
| Parse + confirm | Gemini parse; gate save on `needs_review` |

**Not wired (v1 deferred):** ZORI, Redfin, BEA RPP bulk ingest, CareerOneStop, standalone WARN, paycheck withholding UI, Trigger Realtime progress bar, GitHub Actions deploy — see [`CURRENT_STATE.html`](CURRENT_STATE.html).

---

## Operator setup

**Start here:** [`docs/LAUNCH_CHECKLIST.md`](LAUNCH_CHECKLIST.md) → [`docs/SETUP_GUIDE.md`](SETUP_GUIDE.md)

| Service | Env var | Used for |
|---------|---------|----------|
| Supabase | `NEXT_PUBLIC_SUPABASE_*`, `SUPABASE_SERVICE_ROLE_KEY` | Auth, DB, RLS |
| Google AI Studio | `GOOGLE_GENERATIVE_AI_API_KEY` | Parse, narrative |
| API Ninjas (**premium**) | `API_NINJAS_KEY` | Tax, housing, earnings, macro, QoL fallback, hospitals |
| Apify | `APIFY_TOKEN` | Glassdoor, Blind, Levels, Layoffs |
| BLS | `BLS_API_KEY` | OEWS, unemployment, benefits |
| FBI / EPA | `FBI_CRIME_API_KEY`, `EPA_AIRNOW_API_KEY` | QoL crime + air |
| Finnhub | `FINNHUB_API_KEY` | Company news |
| Google Maps | `GOOGLE_MAPS_API_KEY` | Commute |
| Stripe | `STRIPE_*` | Decision Pass |
| Trigger.dev | `TRIGGER_SECRET_KEY`, `TRIGGER_PROJECT_REF` | Jobs + cron |

**Key signup walkthrough:** [`SETUP_GUIDE.md` §5](SETUP_GUIDE.md#5-enrichment-api-keys).

**Excluded:** Walk Score.

---

## Key decisions

- One workspace per user (v1); recruiter multi-workspace is future.
- Column-first offer storage; `field_values` deprecated on write.
- Teaser = enrichment cache only (tier-1 cron primes gov/bulk data; API Ninjas fills on first paid report).
- API Ninjas: **live-on-report, cache-first** — tier-1 cron does **not** bulk-call API Ninjas (100k/mo budget).
- Full reports = paid immutable snapshots; stale after edits.
- API Ninjas premium subscription (~100k req/mo) is the one paid enrichment API at launch.
