# What's My Offer — Product Vision (Source of Truth)

**Updated:** 2026-06-14  
**Interactive overview:** [`docs/CURRENT_STATE.html`](CURRENT_STATE.html) (vision vs reality, diagrams)

---

## 1. What We Are Building

What's My Offer helps US professionals in an active job decision compare their **current job + up to 5 competing offers** and decide with confidence. Users pay because we pull **15–20+ external data sources**, normalize them with deterministic math, and synthesize actionable insight with LLM inference — not because we show a salary spreadsheet.

**The magic:** Outside data + deep user context + Adjusted Value math + AI narrative = a decision users trust enough to pay for.

**Launch pricing:** **$15** one-time Decision Pass (50% off $30 standard), **90 days** access, **10** full report generations. No top-ups — exhausted users purchase a new pass or email support for edge cases.

---

## 2. Target User

- Mid-market professionals (~$60k–$300k TC), IC through senior manager.
- US-only v1.
- **Desktop required** for the authenticated workspace (responsive landing is fine).
- **One user → one workspace** in v1 (one decision journey). Multi-workspace "recruiter mode" is a future paid subscription — out of scope now.

---

## 3. Core Experience Principles

### 3.1 Map-first workspace (10× landing)

The **USA map is the primary first view** of the workspace — not a sidebar widget below forms.

- Landing page map = **tease** (persona demo, marketing polish).
- Workspace map = **the real product** — 10× the depth, interactivity, and narrative quality of landing.
- Map shows where offers sit geographically, rank, adjusted value signals, and drill-down breakdowns.
- Landing and product may share components, but **nothing is frozen** — both evolve together.

### 3.2 Teaser / paywall (CheckMyVibe-style trust, not full value)

Reference pattern: products like CheckMyVibe show **enough to prove competence** (issue counts, severity, categories) but **lock the actionable depth** (fix prompts, full breakdown, narrative) behind payment.

**Free teaser should:**
- Prove we understand their offers (map, relative ranking, signal *categories*).
- Build trust ("they clearly have real data behind this").
- **Not** deliver the full dollar story or action plan.

**Free teaser should NOT:**
- Show exact Adjusted Value dollar amounts for all offers (or full cross-offer gap analysis).
- Render full enrichment narratives, negotiation targets, hidden-value callouts, or risk-flag detail.
- Feel like the user "got their money's worth" without paying.

**Paid full report unlocks:**
- Exact Adjusted Values and head-to-head gaps.
- Full live enrichment synthesis (15–20+ sources).
- AI narrative, risk flags, hidden value, negotiation targets, next steps.
- Export and negotiation tooling.

### 3.3 Deep field capture (columns over JSONB)

**Minimize JSONB blob storage.** Most offer and user-context fields belong in **typed Postgres columns** — including fields users wouldn't think to enter (commute assumptions, housing intent, car costs, neighborhood preferences, etc.).

- JSONB is reserved for: parse provenance metadata, enrichment snapshots attached to report runs, and truly extensible provider payloads — **not** as a dump for core offer fields.
- **LLM parse aggressively** from offer letters, then **user confirms everything** before save.
- LLM may **infer** fields users wouldn't state (e.g. "Chicago office → ~60 min round-trip commute") as `needs_review` — never silently coerce to known.
- Unknown ≠ zero. `0` only when explicit.

### 3.4 Enrichment is the product

- Target **15–20+ external sources**, not 10 categories with seed fallbacks.
- **Walk Score is permanently excluded** — expensive, awkward licensing, not worth it.
- **API cost policy:** Free/open government data + **pay-per-use/on-demand** APIs only. No $100/mo SaaS subscriptions we might not use. Paid report generation triggers on-demand calls; cron jobs bulk-seed free Tier-1 data into `enrichment_cache`.
- Hard-fail categories abort report without quota; degraded categories continue with `unknown` fields.
- LLM synthesizes concatenated enrichment into plain-English insight — users pay for interpretation, not raw API JSON.

### 3.5 Reports are snapshots

- Full reports are **user-initiated**, not auto-regenerated on edit.
- When workspace inputs change after a completed report, show **stale-input UX** on workspace and report pages with rerun CTA.
- Quota consumed only on successful completion. Teaser is free.

### 3.6 Auth

- Login required for workspace.
- Email/password + Google OAuth.
- **Forgot password** and **change password** must work (settings + Supabase reset flow).

---

## 4. Adjusted Value

Base formula:

```text
adjusted = grossPackage + tax + COL + benefits + flexCommute + categoryAdjustments
```

Priority weights (8 categories) modulate how non-comp components affect ranking when user sets preferences. Weights apply in workspace ranking; teaser may show unweighted or partial signals per paywall policy (§3.2).

---

## 5. User Journey (v1)

1. **Land** on marketing site → interactive demo map (tease).
2. **Sign up / log in** (required).
3. **Enter single workspace** — current job (Offer 0) + up to 5 offers.
4. **Parse + confirm** — LLM extracts/infers fields; user reviews all.
5. **Teaser** — map-first preview with trust-building, paywalled depth.
6. **Decision Pass** — $15 checkout.
7. **Full report** — live enrichment fan-out, snapshot, rich report UI.
8. **Negotiate / export** — does not consume report quota.
9. **Complete journey** — optional promote accepted offer; hard delete available.

---

## 6. Enrichment Source Strategy

See [`docs/implementation/ENRICHMENT_DATA.md`](implementation/ENRICHMENT_DATA.md) for provider registry. Direction:

| Tier | Strategy | Examples |
|------|----------|----------|
| **Tier 1** | Free bulk → `enrichment_cache` via monthly cron | BLS, Census ACS, IRS tables, FBI crime, EPA AirNow, CMS, NCES, FEMA NRI, KFF |
| **Tier 2** | Pay-per-use scrapers, weekly + cache miss | Apify: Glassdoor, Blind, Levels.fyi, Layoffs.fyi |
| **Tier 3** | On-demand at paid report only (cache-first, TTL in `enrichment_cache`) | API Ninjas premium (tax, housing, earnings, macro), Finnhub news, Google Maps commute |

**Excluded permanently:** Walk Score, fixed-monthly enrichment SaaS we cannot meter to paying users.

---

## 7. Technical Boundaries (unchanged)

- Next.js 16, React 19, Supabase, Trigger.dev, Stripe, Gemini, Vercel.
- Server-mediated mutations; RLS on user data; service role for webhooks, Trigger, enrichment cache.
- Ephemeral offer letter parsing — no persisted PDFs or raw extracted text.
- No user-derived public SEO pages in v1.

---

## 8. Explicit Non-Goals (v1)

- Multiple workspaces per user (recruiter mode later).
- Subscription billing / report top-ups.
- Mobile workspace (desktop required).
- International offers.
- Walk Score or similar expensive location APIs.

---

## 9. Documentation Map

| Doc | Role |
|-----|------|
| **This file** | Product vision — source of truth |
| [`CURRENT_STATE.html`](CURRENT_STATE.html) | Human-readable app overview + vision gap analysis (diagrams) |
| [`STATUS.md`](STATUS.md) | Honest shipped vs gap state |
| [`audits/2026-06-13-vision-alignment-gap-register.md`](audits/2026-06-13-vision-alignment-gap-register.md) | Code vs vision gaps with evidence |
| [`implementation/PRD.md`](implementation/PRD.md) | Detailed requirements (must align with vision) |
| [`implementation/ARCHITECTURE.md`](implementation/ARCHITECTURE.md) | System architecture |
| [`implementation/ENRICHMENT_DATA.md`](implementation/ENRICHMENT_DATA.md) | Provider registry |
