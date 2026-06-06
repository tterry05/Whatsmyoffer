# Implementation Agent — Start Here

**You are building What's My Offer (WMO)** from the marketing-site baseline into the full authenticated product. Architecture review is complete. Do not re-litigate product or infrastructure decisions unless the user explicitly asks.

This folder is the single source of truth for implementation. Read this file first, then follow the workflow below.

---

## Folder map

| Path | Purpose |
|------|---------|
| [`START_HERE.md`](START_HERE.md) | This guide — how to work |
| [`specs/2026-06-06-whats-my-offer-design.md`](specs/2026-06-06-whats-my-offer-design.md) | Locked product + technical spec |
| [`plans/2026-06-06-whats-my-offer-plan.md`](plans/2026-06-06-whats-my-offer-plan.md) | **Execution plan** — 12 TDD tasks, file paths, verification gates |
| [`PRD.md`](PRD.md) | Product requirements |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | Routes, data access, report lifecycle |
| [`CONVENTIONS.md`](CONVENTIONS.md) | Coding rules, Adjusted Value math, field metadata |
| [`TECHNICAL_DESIGN.md`](TECHNICAL_DESIGN.md) | Master technical design and diagrams |
| [`TESTING_FRAMEWORK.md`](TESTING_FRAMEWORK.md) | Vitest, MSW, Playwright, TDD gates |
| [`TRIGGER_TASKS.ts`](TRIGGER_TASKS.ts) | Trigger.dev task blueprint |
| [`schema/supabase-schema-migration.sql`](schema/supabase-schema-migration.sql) | Hybrid Postgres schema + RLS |
| [`schema/supabase-waitlist.sql`](schema/supabase-waitlist.sql) | Existing waitlist table (already in prod path) |
| [`archive/`](archive/) | Superseded drafts and completed architecture handoff |

Repo-wide agent rules (marketing site, demo math, commands): [`../../AGENTS.md`](../../AGENTS.md).

---

## Locked decisions (do not change without user approval)

- **Monetization:** `$29` one-time Decision Pass, 90 days, 5 paid full-report generations; top-ups for extra reruns.
- **Paywall:** Teaser uses cheap cached enrichment; full live enrichment only after payment + user-initiated generation.
- **Data access:** Server Actions / API routes for mutations. **Normal CRUD → user-scoped Supabase server client under RLS.** **Service role only** for Stripe webhooks, Trigger.dev, entitlements, hard delete.
- **Privacy:** No app persistence of offer letter files or raw extracted text.
- **Reports:** User-initiated paid snapshots; stale banner after edits; failed runs do not consume quota.
- **Auth:** Supabase Auth only. No admin UI in v1. No public SEO outcome pages in v1.
- **AI:** Provider abstraction (AI SDK); Gemini default; Flash Lite for teaser/parsing, stronger model for paid narratives.
- **Trigger testing:** Mock SDK/providers in automated tests; dev tunnel for manual smoke only.

---

## Read order (once, at session start)

1. This file (`START_HERE.md`)
2. [`specs/2026-06-06-whats-my-offer-design.md`](specs/2026-06-06-whats-my-offer-design.md) — skim for scope; refer back when ambiguous
3. [`plans/2026-06-06-whats-my-offer-plan.md`](plans/2026-06-06-whats-my-offer-plan.md) — read **Task list and File Structure Map only**; do not load every task step into context yet
4. [`CONVENTIONS.md`](CONVENTIONS.md) — data access and math rules
5. [`TESTING_FRAMEWORK.md`](TESTING_FRAMEWORK.md) — before writing any tests

Keep [`ARCHITECTURE.md`](ARCHITECTURE.md), [`TECHNICAL_DESIGN.md`](TECHNICAL_DESIGN.md), [`schema/supabase-schema-migration.sql`](schema/supabase-schema-migration.sql), and [`TRIGGER_TASKS.ts`](TRIGGER_TASKS.ts) as **lookup references** — open the relevant section when a task needs it.

---

## How to execute the plan

### Required skills

Invoke these from `.agents/skills/` before acting:

| Skill | When |
|-------|------|
| `subagent-driven-development` | **Default** — one fresh subagent per plan task |
| `test-driven-development` | Every task that adds behavior |
| `verification-before-completion` | Before claiming any task or milestone is done |
| `requesting-code-review` | After each task (via review subagents) |
| `systematic-debugging` | On any test failure or unexpected behavior |
| `supabase` | Schema, RLS, auth integration |
| `stripe-best-practices` | Checkout, webhooks, entitlements |
| `trigger-tasks` | Background jobs |
| `vercel-react-best-practices` | React/Next.js components and data fetching |

### Per-task loop (subagent-driven development)

For **each** task in [`plans/2026-06-06-whats-my-offer-plan.md`](plans/2026-06-06-whats-my-offer-plan.md):

1. **Coordinator (you)** reads only the current task section. Copy the **full task text** into the implementer prompt — do not make the subagent read the whole plan file.
2. **Dispatch implementer subagent** using `.agents/skills/subagent-driven-development/implementer-prompt.md`.
   - Paste: task description, acceptance criteria, file paths, relevant convention snippets.
   - Do **not** pass your session history or unrelated tasks.
3. **Implementer** follows TDD where the task specifies red → green → refactor.
4. **Dispatch spec reviewer** (`.agents/skills/subagent-driven-development/spec-reviewer-prompt.md`) — confirms implementation matches the task and spec.
5. **Dispatch code quality reviewer** (`.agents/skills/subagent-driven-development/code-quality-reviewer-prompt.md`) — conventions, security, performance.
6. Fix any Critical/Important findings before moving on.
7. **Verify** with the exact commands in the task (Vitest, lint, build). Evidence before assertions.
8. Mark the task checkbox complete in the plan file.
9. **Only commit when the user asks** — the plan may say "commit"; follow user rule: no commits unless explicitly requested.

Execute tasks **in order** unless the plan notes a safe parallel split. Do not skip ahead without completing verification gates.

### Context management

- **One task in working memory** — coordinator holds the plan index; implementers get one task only.
- **Precise subagent briefs** — include file paths, types, and test commands; exclude narrative from prior tasks.
- **Lookup, don't preload** — schema and Trigger blueprint are large; grep or read sections on demand.
- **Preserve marketing site** — extend the repo; do not break existing routes, demo math, or SEO. Run `node scripts/verify-demo-math.mjs` if compensation data changes.
- **Minimize diff scope** — match existing code style; no drive-by refactors.

### Verification gates (every task)

```bash
npx vitest run <relevant-test-path>   # task-specific tests first
npm run lint                          # may fail on unrelated .agents/skills scripts; scope lint to changed files if needed
npm run build                         # before milestones and at end
```

Do not claim success without command output showing pass.

### When blocked

Stop and ask the user only when:

- A task requirement contradicts the spec (genuine doc bug)
- External credentials or services are missing (Supabase project, Stripe keys, Trigger.dev)
- A security or billing decision is not covered by the docs

Do not stop for routine progress check-ins between tasks.

---

## Entry point

**Start at Task 1: Test Harness** in [`plans/2026-06-06-whats-my-offer-plan.md`](plans/2026-06-06-whats-my-offer-plan.md).

Progress through Tasks 1–12 in order. After all tasks pass verification, use `finishing-a-development-branch` skill for merge/PR options.

---

## Copy-paste prompt for a new agent session

Give the next agent this message (adjust task number if resuming):

```
Implement What's My Offer per docs/implementation/START_HERE.md.

Read START_HERE.md first, then the spec and plan file structure. Execute the implementation plan using subagent-driven-development: one fresh subagent per task with spec review and code quality review after each task.

Start at Task 1 in docs/implementation/plans/2026-06-06-whats-my-offer-plan.md unless I say otherwise.

Rules:
- Follow locked decisions in START_HERE.md; do not redesign architecture.
- TDD per TESTING_FRAMEWORK.md.
- Normal CRUD via user-scoped Supabase + RLS; service role only for privileged paths.
- Verify with tests/build before claiming done.
- Do not git commit unless I ask.
- Preserve the existing marketing site and demo math.
```

---

## Status

Architecture rewrite: **complete** (see [`archive/AGENT_HANDOFF.md`](archive/AGENT_HANDOFF.md) for historical context).

Application implementation: **not started** — Task 1 is the entry point.
