# Agent Skills — Implementation Reference

**Path:** `.agents/skills/<skill-name>/SKILL.md`

Agents **must read the relevant skill file** before working in that domain. This catalog maps every installed skill to What's My Offer implementation work, plus recommended skills to add from [skills.sh](https://skills.sh/).

Also see [`README.md`](README.md) for execution workflow skills (superpowers).

---

## How to use skills

1. At session start: read `using-superpowers` (`.agents/skills/using-superpowers/SKILL.md`).
2. Before a task: check this table → read matching `SKILL.md` in full.
3. For Trigger.dev work: read **all six** Trigger skills (setup → config → tasks → agents → realtime → cost-savings).
4. Subagent implementers get skill **excerpts** pasted into their prompt, not the whole repo.

---

## Installed skills (repo: `.agents/skills/`)

### Execution & quality (superpowers)

| Skill | Use for WMO |
|-------|-------------|
| `using-superpowers` | Session start; how to find and invoke skills |
| `subagent-driven-development` | **Default implementation loop** — implementer + spec + quality review per plan task |
| `executing-plans` | Alternative: parallel session plan execution |
| `test-driven-development` | Red → green → refactor for every behavior change |
| `verification-before-completion` | Run tests/build before claiming done |
| `systematic-debugging` | Test failures, provider errors, quota bugs |
| `requesting-code-review` | Post-task review subagents |
| `receiving-code-review` | Evaluate review feedback before implementing |
| `writing-plans` | New feature plans (save under `docs/implementation/plans/`) |
| `executing-plans` | Batch plan execution |
| `finishing-a-development-branch` | Merge/PR options after all tasks pass |
| `using-git-worktrees` | Isolated feature branches |
| `dispatching-parallel-agents` | Independent tasks in parallel |
| `brainstorming` | New product/design exploration (before implementation) |
| `writing-skills` | Authoring new skills |

### Stack — data & backend

| Skill | Use for WMO |
|-------|-------------|
| `supabase` | Auth, SSR clients, RLS, migrations, MCP |
| `supabase-postgres-best-practices` | Schema design, indexes, query performance |
| `stripe-best-practices` | Checkout Sessions, webhooks, idempotent entitlements |
| `stripe-projects` | Provision Stripe via projects.dev when needed |

### Stack — Trigger.dev (read all six together)

| Skill | Use for WMO | Maps to blueprint |
|-------|-------------|-------------------|
| `trigger-setup` | `npx trigger init`, `trigger.config.ts`, `trigger/` dir | [`trigger.config.blueprint.ts`](trigger.config.blueprint.ts) |
| `trigger-config` | Build extensions, env sync, runtime, retries defaults | Same |
| `trigger-tasks` | `task`, `schemaTask`, queues, batch, cron, idempotency, metadata, tags | [`TRIGGER_TASKS.ts`](TRIGGER_TASKS.ts) |
| `trigger-agents` | Orchestrator-workers (enrichment fan-out), prompt chaining (parse → validate → persist), routing (model selection) | `run-full-enrichment`, `generate-full-report`, `parse-offer-ephemeral` |
| `trigger-realtime` | Report progress UI, `auth.createPublicToken`, React hooks, `runs.subscribeToRun` | Workspace report generation UX |
| `trigger-cost-savings` | `maxDuration`, machine sizing, debounce, cron frequency audit | Before production scale; MCP `list_runs` |

### Stack — AI

| Skill | Use for WMO |
|-------|-------------|
| `gemini-api-dev` | Model IDs, multimodal PDF parse, structured output |
| `gemini-interactions-api` | Text generation, chat, streaming (if migrating off raw AI SDK) |
| `gemini-live-api-dev` | Not v1 — real-time voice/video |
| `prompt-engineering-patterns` | Parse prompts, narrative tone, negotiation templates |

### Stack — frontend & platform

| Skill | Use for WMO |
|-------|-------------|
| `vercel-react-best-practices` | RSC, waterfalls, bundle size, Suspense — also `AGENTS.md` rules |
| `frontend-design` | Workspace UI, paywall, report dashboard |
| `nextjs-seo` | Marketing routes, metadata, sitemap, `llms.txt` |
| `agent-browser` | Optional manual QA — not MVP CI |

### Stack — testing

| Skill | Use for WMO |
|-------|-------------|
| `test-driven-development` | Unit/integration TDD gates |
| `playwright-best-practices` | **Post-MVP only** — not in initial implementation plan |

### Other

| Skill | Use for WMO |
|-------|-------------|
| `find-skills` | Discover/install additional skills from skills.sh |

---

## Recommended skills to install (not yet in repo)

High-value additions from `npx skills find` (verified install counts on skills.sh):

| Install command | Installs | Why |
|-----------------|----------|-----|
| `npx skills add antfu/skills@vitest -y` | ~22K | Vitest patterns (Task 1 harness) |
| ~~playwright-best-practices~~ | — | Installed but **out of MVP scope** |
| `npx skills add wshobson/agents@nextjs-app-router-patterns -y` | ~20K | App Router layouts, `(app)` route groups |
| `npx skills add sickn33/antigravity-awesome-skills@nextjs-supabase-auth -y` | ~5K | Supabase Auth + Next.js middleware |

Already covered by installed skills (do not duplicate): `vercel-react-best-practices`, `supabase`, `stripe-best-practices`, all `triggerdotdev/skills@*`.

---

## Skill → implementation plan task map

| Plan task area | Skills (read in order) |
|----------------|------------------------|
| Task 1 Vitest harness | `test-driven-development`, `verification-before-completion` |
| Tasks 2–4 Supabase auth/schema | `supabase`, `supabase-postgres-best-practices` |
| Tasks 5–7 Offers/workspace CRUD | `vercel-react-best-practices`, `supabase` |
| Task 8 Stripe | `stripe-best-practices` |
| Task 9 Report lifecycle | `trigger-realtime`, `trigger-tasks`, `verification-before-completion` |
| Task 10 Trigger wrappers | **All 6 trigger skills**, `gemini-api-dev`, `trigger-agents` |
| Task 11 Hard delete | `supabase` |
| Task 12 verification gate | `verification-before-completion` (vitest + build only) |
| Enrichment providers | [`ENRICHMENT_DATA.md`](ENRICHMENT_DATA.md), `trigger-tasks`, `trigger-agents`, `gemini-api-dev` |
| Enrichment env / keys | [`ENV_VARS.md`](ENV_VARS.md), [`../SETUP_GUIDE.md`](../SETUP_GUIDE.md#5-enrichment-api-keys) — **never treat enrichment keys as optional** |
| Tax/COL math changes | [`CONVENTIONS.md`](CONVENTIONS.md) § Adjusted Value, `lib/math/adjusted-value.ts`, `lib/enrichment/resolve-offer-math-context.ts` |
| Marketing/demo edits | `nextjs-seo`, `vercel-react-best-practices` |
| Full build session | `subagent-driven-development`, `using-superpowers` |

---

## Trigger.dev skills ↔ blueprint alignment

| Skill concept | Where in WMO blueprint |
|---------------|------------------------|
| `schemaTask` + Zod | All task payloads in [`TRIGGER_TASKS.ts`](TRIGGER_TASKS.ts) |
| Queues (`wmo-enrichment`, `wmo-ai-generation`) | `enrichmentQueue`, `aiGenerationQueue` |
| Orchestrator-workers | `run-full-enrichment` → `batch.triggerByTaskAndWait` × 10 categories |
| Prompt chaining + gates | `parse-offer-ephemeral` → validate → user review before persist |
| Routing | Flash Lite parse/teaser vs Flash paid narrative (see `gemini-api-dev`) |
| `schedules.task` cron | `refresh-enrichment-cache` (monthly; Tier 1) + `refresh-company-scrapes` (weekly) |
| `metadata.set` progress | `generate-full-report` steps for realtime UI |
| `tags` (`user_{id}`, `report_{id}`) | Trigger options on report tasks for `trigger-realtime` |
| `idempotencyKeys` | `generate-full-report` keyed by `reportRunId` |
| `AbortTaskRunError` | Enrichment failure → no quota consumption |
| `maxDuration` | Long-running enrichment/report tasks |
| No `Promise.all` + wait | Documented in `CONVENTIONS.md`; use `batch.triggerByTaskAndWait` |
| Human-in-the-loop | Future: negotiation edit approval (`wait.forToken`) — not v1 required |
| Cost audit | `trigger-cost-savings` before scaling; enrichment queue concurrency = 5 |

Production task implementations: `trigger/offer-tasks.ts` + `trigger.config.ts`.

---

## Enrichment work — agent checklist

When touching enrichment, read [`ENRICHMENT_DATA.md`](ENRICHMENT_DATA.md) runtime table first.

1. **Registry:** Add new sources to `lib/enrichment/source-registry.ts` only when wired in `production-provider.ts` or `tier1-refresh.ts`.
2. **Keys:** New required keys → `lib/env.ts`, `.env.example`, `ENV_VARS.md`, `SETUP_GUIDE.md` §5.
3. **Math:** Tax/COL changes must flow through `calculateAdjustedValue`, `resolve-offer-math-context.ts`, `build-snapshot.ts`, and `offer-rankings.ts`.
4. **Teaser:** Must stay cache-only (`teaser-enrichment.ts`) — no live Tier 3 calls.
5. **Tests:** Mock providers; no live API in CI. Run `npm test` + `npm run build`.
6. **Deferred sources:** ZORI, Redfin, CareerOneStop, standalone WARN — document in ENRICHMENT_DATA + SETUP_GUIDE if status changes; do not mark "live" without code.

**Do not reintroduce:** `lib/enrichment/seeds/`, Walk Score, workspace-median salary benchmarks.

## Cursor / plugin skills (user-level)

These may also be available via Cursor plugins (same guidance as repo skills):

- `nextjs`, `shadcn`, `auth`, `ai-sdk`, `vercel-functions`, `verification` — Vercel plugin
- `supabase`, `stripe-best-practices` — marketplace plugins

Prefer **repo** `.agents/skills/` copies when both exist (pinned for this project).

---

## Updating this catalog

When adding a skill:

```bash
npx skills add <owner/repo@skill-name> -y
```

Then add a row to the tables above and wire any blueprint references in `TRIGGER_TASKS.ts`, `TECHNICAL_DESIGN.md`, or `README.md`.
