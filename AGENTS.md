# What's My Offer — Agent Instructions

Agent-agnostic guide for any coding assistant working in this repository.

## What this is

**What's My Offer (WMO)** is a US job-offer comparison product. Users compare their current job and competing offers using **Adjusted Value** — one yearly number after taxes, cost of living, benefits, and work-structure trade-offs.

| | |
|---|---|
| **Repo** | This folder (`prototypes/landing`) is the git root and will grow into the full application |
| **Phase** | Public marketing site today → authenticated workspace, offer input, live report, negotiation loop per PRD |
| **PRD** | `docs/implementation/PRD.md` — source of truth for product scope and flows |
| **Implementation** | `docs/implementation/START_HERE.md` — full app build guide and execution plan |
| **Skills catalog** | `docs/implementation/SKILLS.md` — all agent skills for implementation |
| **Stack** | Next.js 16 App Router, React 19, TypeScript, Tailwind 4, Vercel, Supabase, Stripe, Trigger.dev, Gemini |
| **Domain** | `whatsmyoffer.com` (`NEXT_PUBLIC_SITE_URL`) |

The authenticated product is built **alongside** the existing marketing site — not on top of it. **The landing page and interactive demo are frozen forever.** Do not modify marketing routes, demo personas, map pins, `lib/data.ts`, `lib/map-data.ts`, `UsOfferMap.tsx`, or demo copy unless the user explicitly requests a marketing change.

New product work lives under `app/(app)/`, new APIs, and new `lib/` modules. Preserve Adjusted Value math patterns in the **product** codebase; the demo remains a fixed reference showcase.

## Read first

1. `.agents/skills/using-superpowers/SKILL.md` — how to find and use skills (always)
2. `docs/implementation/START_HERE.md` — how to build the full app (if implementing product features)
3. `docs/implementation/SKILLS.md` — which skills apply to which work
4. `docs/implementation/PRD.md` — what we are building toward
5. `docs/implementation/ARCHITECTURE.md` — layout and planned evolution
6. `docs/implementation/CONVENTIONS.md` — coding, data, and SEO rules
7. `docs/DEMO_DATA_AUDIT.md` — demo number credibility audit (required before marketing)

## Agent skills (`.agents/skills/`)

**Read `docs/implementation/SKILLS.md` for the full catalog.** Before domain work, read the matching `SKILL.md` file.

### Always

| Skill | When |
|-------|------|
| `using-superpowers` | Start of every session |
| `verification-before-completion` | Before claiming work is done |
| `systematic-debugging` | Bugs and test failures |

### Full app implementation

| Skill | When |
|-------|------|
| `subagent-driven-development` | Executing the 12-task plan (default) |
| `test-driven-development` | Any new behavior |
| `requesting-code-review` / `receiving-code-review` | After each plan task |
| `writing-plans` / `executing-plans` | New features beyond the current plan |
| `finishing-a-development-branch` | When all tasks pass |

### Stack (read before touching that layer)

| Layer | Skills |
|-------|--------|
| Supabase / Postgres | `supabase`, `supabase-postgres-best-practices` |
| Stripe | `stripe-best-practices`, `stripe-projects` |
| Trigger.dev | **`trigger-setup`, `trigger-config`, `trigger-tasks`, `trigger-agents`, `trigger-realtime`, `trigger-cost-savings`** — read all six together; blueprints in `docs/implementation/TRIGGER_TASKS.ts` |
| Gemini / AI | `gemini-api-dev`, `gemini-interactions-api`, `prompt-engineering-patterns` |
| Next.js / React | `vercel-react-best-practices` (+ workspace `AGENTS.md` React rules) |
| Enrichment data | `docs/implementation/ENRICHMENT_DATA.md` |
| Workspace UI | `frontend-design` |
| Marketing SEO | `nextjs-seo` |
| Manual QA (post-MVP optional) | `agent-browser` — not required for MVP; no Playwright CI |

### Discover more skills

```bash
npx skills find <query>   # e.g. supabase, vitest, nextjs
```

See `.agents/skills/find-skills/SKILL.md`. Prefer official sources (vercel-labs, supabase, stripe, triggerdotdev, google-gemini) with high install counts on [skills.sh](https://skills.sh/).

## Current codebase (phase 1)

Marketing homepage with interactive demo map, static negotiation/AI previews, waitlist API stub, and legal pages.

```
app/           routes, metadata, api/waitlist
components/    page sections; client islands for map + forms
lib/           personas, map profiles, SEO helpers, demo copy
public/        llms.txt
```

**Home flow:** Navbar → Hero → Persona map → How it works → Negotiation demo → AI export demo → FAQ → Waitlist → Footer.

Phase 2+ (per PRD) adds auth, workspace, offer parsing, reports, and negotiation under `app/(app)/` **without changing** the existing marketing homepage or demo.

## Persistent product rules

- **Brand:** "What's My Offer" in user-facing copy (domain may be `whatsmyoffer.app`)
- **Adjusted Value:** `gross + tax + COL + benefits + flex` — see `docs/implementation/CONVENTIONS.md`
- **US-only** in v1
- **Not financial advice** — modeled estimates; say so in copy
- **No scroll-snap / full-viewport section layouts**
- **Minimal edits** — match existing style; no unrelated refactors

## Commands

```bash
npm install --legacy-peer-deps   # react-simple-maps peer conflict
npm run dev
npm run build                    # required before deploy
npm run lint
npx vercel --prod
```

## Before finishing work

- `npm run build` and `npm run lint` pass
- If offer/map/copy numbers changed: reconcile per `docs/implementation/CONVENTIONS.md` and verify math passes
- If routes or metadata changed: update sitemap and `public/llms.txt`

## Status

See `docs/STATUS.md` for current deploy state and open items.
