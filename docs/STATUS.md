# Status

**Updated:** 2026-06-13  
**Vision source of truth:** [`docs/VISION.md`](VISION.md)  
**Launch checklist:** [`docs/LAUNCH_CHECKLIST.md`](LAUNCH_CHECKLIST.md)

---

## Product snapshot

What's My Offer is a **pre-launch** Next.js 16 app: marketing site + authenticated workspace for comparing up to 6 US job offers, teaser preview (free), Decision Pass ($15 / 90 days / 10 reports), Trigger.dev reports, negotiation, AI exports.

**Alignment with founder vision: ~95%** (code complete; operator must configure all keys + run checklist).

| Area | State |
|------|-------|
| Tests | 175 passing — run `npm test` before deploy |
| Build | Run `npm run build` before deploy |
| Auth | Email/password + Google; forgot + change password |
| Pricing | $15 Decision Pass, 90 days, 10 reports |
| Workspace | One per user; `/workspace` auto-redirect |
| Workspace UI | Map-first layout, pin detail panel, $ locked without pass |
| Teaser | Paywalled preview (no exact $) |
| Field storage | 30+ columns; tabbed OfferForm |
| Enrichment | 20-source registry; cache-first runtime; tier1 cron |
| Tax/COL math | API Ninjas rates in rankings + reports (all states) |
| Commute | Google Distance Matrix when addresses provided |
| Full report UI | FullReportViewer + stale rerun CTA |
| Parse + confirm | Gemini parse; gate save on needs_review |

**Not wired as separate live modules (v1):** ZORI, Redfin, CareerOneStop, standalone WARN — see [`SETUP_GUIDE.md` § enrichment sources not wired](SETUP_GUIDE.md#enrichment-sources-not-wired-and-why).

---

## Operator setup

**Start here:** [`docs/LAUNCH_CHECKLIST.md`](LAUNCH_CHECKLIST.md) → [`docs/SETUP_GUIDE.md`](SETUP_GUIDE.md)

| Service | Env var | Used for |
|---------|---------|----------|
| Supabase | `NEXT_PUBLIC_SUPABASE_*`, `SUPABASE_SERVICE_ROLE_KEY` | Auth, DB, RLS |
| Google AI Studio | `GOOGLE_GENERATIVE_AI_API_KEY` | Parse, narrative |
| API Ninjas | `API_NINJAS_KEY` | Tax + COL (all states) |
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
- Teaser = enrichment cache only (run tier1 cron to populate).
- Full reports = paid immutable snapshots; stale after edits.
- No fixed-monthly enrichment SaaS subscriptions.
