# What's My Offer — Agent Instructions

Welcome to the **What's My Offer (WMO)** codebase. WMO is a US job-offer comparison product that helps users compare current jobs and competing offers using **Adjusted Value** — a single normalized yearly number.

This document serves as the primary router and operational guide for any agentic or human developer working in this repository.

---

## 0. Pre-Launch Status

**This app is not launched. There are zero real users. There is zero real user data.**

Until the first external user signs up, these rules apply to ALL work:

- **No backward compatibility ever.** Break schemas, rename columns, drop tables, change APIs, delete code freely.
- **No migration code for old formats.** If the old data model is wrong, delete it and build the new one. No migrateOldX() functions.
- **Reset the database anytime.** supabase db reset is cheap. Test data is disposable.
- **Don't preserve dead code.** If it's being replaced, delete it. Git history remembers it.
- **This pre-launch window is indefinite.**

## 1. Core Product Concepts ("The Magic")

To work effectively here, you must understand the key logic that makes the product work:

*   **Adjusted Value Model:**
    Every offer is compared using: `gross + tax + COL + benefits + flex` adjustments. This produces a single, comparable yearly figure. **Tax and COL for all 50 states** come from enrichment cache (API Ninjas) via `totalEffectiveTaxRate` and `colIndex` — not legacy CA/NY/IL-only brackets. See `lib/math/adjusted-value.ts` and `lib/enrichment/resolve-offer-math-context.ts`. Core math rules: [CONVENTIONS.md](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/CONVENTIONS.md).
*   **Ephemeral Parsing Policy:**
    We do **not** persist uploaded offer letter files (PDFs) or raw extracted text in our application database. We ephemerally parse the data via Gemini / Trigger.dev, and only save structured fields once reviewed and validated by the user.
*   **Report Generation Lifecycle:**
    Full reports are paid, immutable snapshots. If a user edits their workspace inputs after generating a report, we do **not** auto-regenerate. Instead, we mark the existing report snapshot as stale and show a stale-input warning banner with a rerun CTA.

---

## 2. Architecture & Boundaries

*   **The Runtime Stack:**
    *   Next.js 16 App Router & React 19
    *   Tailwind CSS 4
    *   Supabase (Postgres Database, Auth, RLS, Edge Functions)
    *   Trigger.dev v3 (Durable background tasks)
    *   Stripe (Checkout Sessions & Webhooks)
    *   Gemini API (Parser & narrative generator)
*   **Data Access Boundary:**
    *   **Normal User CRUD:** Client submissions go to Server Actions or API routes, which use user-scoped Supabase client under RLS. Clients must never write directly to the database.
    *   **Privileged Workflows:** Stripe webhooks, Trigger.dev runner tasks, and hard-delete operations use a narrow, auditable Supabase service role key.

---

## 3. Navigation Router (Where to find what)

When working on a task, refer to these guides:

*   **Product Vision:** Refer to [VISION.md](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/VISION.md) — **source of truth** for product direction.
*   **App Status:** Refer to [STATUS.md](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/STATUS.md) for deployment state and known gaps.
*   **Operator setup (keys, deploy):** [SETUP_GUIDE.md](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/SETUP_GUIDE.md) — **§5** has step-by-step signup for every enrichment API key.
*   **Launch checklist:** [LAUNCH_CHECKLIST.md](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/LAUNCH_CHECKLIST.md) — E2E smoke before first real user.
*   **Developer Guide:** Start with [README.md](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/README.md) for the active task workflow.
*   **Coding & Math Conventions:** See [CONVENTIONS.md](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/CONVENTIONS.md).
*   **Architecture & Data Flow:** Detailed diagrams are in [ARCHITECTURE.md](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/ARCHITECTURE.md) and [TECHNICAL_DESIGN.md](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/TECHNICAL_DESIGN.md).
*   **Database Schema & setup:** See [schema/supabase-schema-migration.sql](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/schema/supabase-schema-migration.sql) and [DATABASE_SETUP.md](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/DATABASE_SETUP.md).
*   **Enrichment Data & Cache Strategy:** See [ENRICHMENT_DATA.md](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/ENRICHMENT_DATA.md). Registry: `lib/enrichment/source-registry.ts` (**29 sources**). API Ninjas: `lib/enrichment/sources/api-ninjas/`. Runtime: `lib/enrichment/production-provider.ts`. Tier-1 cron: `lib/enrichment/tier1-refresh.ts` (no API Ninjas bulk).
*   **App overview (diagrams):** [CURRENT_STATE.html](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/CURRENT_STATE.html)
*   **Environment variables:** [ENV_VARS.md](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/ENV_VARS.md) — **all enrichment keys are required** at launch (`lib/env.ts` throws if missing).
*   **Trigger.dev Blueprints:** Refer to [TRIGGER_TASKS.ts](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/TRIGGER_TASKS.ts).
*   **Stripe Products:** See [STRIPE_SETUP.md](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/STRIPE_SETUP.md).

---

## 4. Agent Skills & Superpowers Protocol

All agents must follow the **Superpowers protocol** when operating in this repository:
THE AGENT MUST LOOK AT ALL SKILLS, IF ANY ARE USEFUL AT ALL AND WOULD PROVIDE ATLEAST 10% BENEFIT TO WORK, THE SKILL MUST BE READ AND USED.

1.  **Instruction Priority:**
    1.  *User Explicit Rules* (CLAUDE.md, GEMINI.md, AGENTS.md, direct requests) — Highest priority.
    2.  *Superpowers Skills* — Override default system behavior.
    3.  *Default System Prompt* — Lowest priority.
2.  **Strict Skill Check:**
    You **must** search the skills catalog in [SKILLS.md](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/SKILLS.md) and invoke matching skills under `.agents/skills/<name>/SKILL.md` before taking action.
3.  **Core Process Skills:**
    *   [using-superpowers](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/.agents/skills/using-superpowers/SKILL.md): Read at session start.
    *   [subagent-driven-development](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/.agents/skills/subagent-driven-development/SKILL.md): Launch one fresh subagent per plan task with multi-stage reviews.
    *   [test-driven-development](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/.agents/skills/test-driven-development/SKILL.md): Write failing tests, verify failure, write minimal implementation, verify pass.
    *   [verification-before-completion](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/.agents/skills/verification-before-completion/SKILL.md): Run build and tests before claiming success.
    *   [systematic-debugging](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/.agents/skills/systematic-debugging/SKILL.md): Use when encountering bugs or test failures.

---

## 5. Command Quick-Reference

### RTK (Rust Token Killer)
To save dev-operation tokens, use the global `rtk` proxy wrapper:
```bash
rtk gain              # Show token savings analytics
rtk gain --history    # Show command usage history with savings
rtk discover          # Analyze history for missed optimization opportunities
rtk proxy <cmd>       # Execute raw command without filtering (debug only)
```
*Note: Git status, logs, and other commands are automatically proxied via the Claude Code hook.*

### Standard Projects Commands
```bash
npm install --legacy-peer-deps   # Resolve peer conflicts
npm run dev                      # Run dev server locally
npm run build                    # Build production bundle (required before deploy)
npm run lint                     # Run linter
npx vitest run                   # Run automated tests
```

---

## 6. Enrichment (agent code map)

**Policy:** Cache-first reads; live APIs on paid-report cache miss. Teaser = cache only (no Tier 3 live calls). Walk Score is **permanently excluded**.

| Concern | Path |
|---------|------|
| Source registry (29 ids) | `lib/enrichment/source-registry.ts` |
| API Ninjas (cache-first) | `lib/enrichment/sources/api-ninjas/` |
| Paid-report provider | `lib/enrichment/production-provider.ts` |
| Teaser (cache-only) | `lib/enrichment/teaser-enrichment.ts` |
| Cache read/write | `lib/enrichment/cache.ts`, `lib/enrichment/cache-keys.ts` |
| Tier-1 monthly ingest | `lib/enrichment/tier1-refresh.ts` → Trigger `refresh-enrichment-cache` |
| Tax/COL for rankings | `lib/enrichment/resolve-offer-math-context.ts` → workspace page + `offer-rankings.ts` |
| Report snapshot math | `lib/reports/build-snapshot.ts` (`resolveAdjustedValue` uses enrichment tax + COL) |
| Commute auto-fill | `lib/enrichment/providers/google-maps.ts` → `app/(app)/workspace/actions.ts` |
| Salary fallback chain | Apify Levels → BLS OEWS → Census ACS proxy (`bls-oews.ts`, `census-acs.ts`) |
| Company health extras | Apify + `lib/enrichment/providers/sec-edgar.ts` |

**Required env vars (also on Trigger.dev):** `API_NINJAS_KEY`, `APIFY_TOKEN`, `BLS_API_KEY`, `FBI_CRIME_API_KEY`, `EPA_AIRNOW_API_KEY`, `FINNHUB_API_KEY`, `GOOGLE_MAPS_API_KEY`. Signup: [SETUP_GUIDE.md §5](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/SETUP_GUIDE.md#5-enrichment-api-keys).

**Deferred v1 (do not claim as live without implementing):** ZORI, Redfin, CareerOneStop, standalone WARN ingest — see [SETUP_GUIDE.md § enrichment sources not wired](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/SETUP_GUIDE.md#enrichment-sources-not-wired-and-why). Reason is engineering priority / overlap, not monthly SaaS cost.

**Before first paid report in a new environment:** run Trigger task `refresh-enrichment-cache` once to prime **tier-1 gov/bulk** rows in `enrichment_cache`. API Ninjas rows populate on first paid report per location/ticker (cache-first).

---

## 7. Verification gate (required before claiming done)

```bash
npm test
npm run build
```

Manual smoke: [LAUNCH_CHECKLIST.md](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/LAUNCH_CHECKLIST.md) §6.
