# Code quality review mission: What's My Offer — full implementation pass

You are performing a **read-only code quality review** in the style of Cursor Bugbot, GitHub Code Review, or a senior staff engineer PR review. Do **not** fix code, commit, or deploy. Your deliverable is a single markdown file saved to:

`docs/implementation/CODE_REVIEW_ROUND_1.md`

The product owner will give that report to another agent for remediation. Be harsh, specific, and evidence-based.

## Context

**Repo:** What's My Offer — Next.js 16 App Router SaaS  
**Workspace:** `C:\Users\tommy\OneDrive\Desktop\Whatsmyoffer`  
**Stack:** Next.js 16, React 19, TypeScript, Tailwind 4, Supabase, Stripe, Trigger.dev, Gemini, Vitest  

Read first for conventions:
- `docs/implementation/CONVENTIONS.md`
- `docs/implementation/ARCHITECTURE.md`
- `docs/implementation/TECHNICAL_DESIGN.md`
- `.agents/skills/vercel-react-best-practices/AGENTS.md` (React/Next performance & security patterns)

Optional prior audit (do not repeat verbatim — go deeper on code quality): `docs/implementation/AUDIT_ROUND_2.md`

## Scope — review EVERY file in these paths

Use `git ls-files` plus scan for untracked files. Review **every file** under:

### Application core (mandatory — read each file fully)
```
app/(app)/**/*
app/api/**/*
app/auth/**/*
proxy.ts
```

### Libraries (mandatory — read each file fully)
```
lib/account/**/*
lib/ai/**/*
lib/billing/**/*
lib/enrichment/**/*
lib/math/**/*
lib/offers/**/*
lib/reports/**/*
lib/supabase/**/*
lib/trigger/**/*
lib/workspace/**/*
lib/env.ts
lib/ai-exports.ts
```

### Trigger.dev tasks (mandatory)
```
trigger/**/*
trigger.config.ts
```

### Workspace UI components (mandatory)
```
components/workspace/**/*
```

### Tests (review for quality, not just coverage)
```
tests/**/*
vitest.config.ts
```

### Database (review SQL quality & security)
```
supabase/migrations/**/*
supabase/seed.sql
```

**Out of scope:** Marketing components (`components/Navbar.tsx`, landing sections, guides/compare content), `.agents/`, `docs/` prose (except noting doc-code mismatch when you see it in code comments), `node_modules/`.

## Review dimensions (apply to every file)

For each file, evaluate:

### 1. Correctness & bugs
- Logic errors, off-by-one, race conditions, stale closures
- Wrong Supabase column names, missing `.eq("user_id", user.id)` ownership checks
- Quota/billing edge cases (double consume, consume on failure, expired pass)
- Enrichment hard-fail vs degraded handling
- Type unsafety (`as any`, incorrect casts, nullable mishandling)

### 2. Security
- Auth missing inside server actions / API routes (Server Actions are public endpoints)
- IDOR: can user A access user B's workspace/report/pass by guessing UUIDs?
- Service role leakage to client bundles or user-scoped paths
- Stripe webhook signature verification
- Input validation (Zod or equivalent) on all mutations
- Secrets in client code, logged PII, raw offer text persistence

### 3. Architecture & consistency
- Trigger tasks exist but API routes bypass `lib/trigger/dispatch.ts` (dead code paths)
- Duplicated logic between `trigger/offer-tasks.ts` and `trigger/run-full-enrichment.ts`
- `lib/ai-exports.ts` vs `lib/ai/ai-export.ts` naming confusion
- In-process `Promise.all` enrichment vs Trigger batch in production
- Missing idempotency keys where blueprint specifies them

### 4. Performance (Vercel/React best practices)
- Waterfalls (sequential await where parallel possible)
- Barrel imports, heavy client bundles
- Missing `React.cache()` for repeated server fetches in one request
- RSC boundary over-serialization
- Unbounded loops / N+1 Supabase queries

### 5. Error handling & UX
- Silent failures, swallowed errors, generic 500s
- User-visible error messages vs internal leaks
- Loading/pending states, report polling
- Failed Trigger jobs leaving report runs stuck in `queued`/`running`

### 6. Maintainability
- Dead code, unused exports, empty directories
- Magic strings (model IDs, cache keys, status enums)
- Functions too long (>80 lines), god files
- Missing types, inconsistent naming
- Comments that lie or describe removed behavior

### 7. Tests
- Tests that mock so much they don't test behavior
- Missing tests for critical paths (billing, auth, enrichment orchestration)
- Type errors in test files (`npx tsc --noEmit`)
- Flaky patterns (timers, shared mutable mock state)

## Commands to run (cite output)

```bash
npm test
npm run build
npm run lint
npx tsc --noEmit
```

Optionally:
```bash
git ls-files app lib trigger components/workspace tests supabase proxy.ts vitest.config.ts
```

## Output format for `CODE_REVIEW_ROUND_1.md`

```markdown
# Code Quality Review — Round 1
**Date:** YYYY-MM-DD
**Reviewer:** [agent name/model]
**Files reviewed:** N
**Overall grade:** A | B | C | D | F

## Executive summary
(4–8 sentences: top themes, security posture, biggest refactor needs)

## Verification commands
| Command | Result |
|---------|--------|

## Summary by severity
| Severity | Count |
|----------|-------|
| Critical | |
| High | |
| Medium | |
| Low | |
| Nit | |

## Findings

### Critical (security bug or data loss — fix immediately)
| ID | File | Lines | Category | Issue | Suggestion |
|----|------|-------|----------|-------|------------|

### High
(same table)

### Medium
(same table)

### Low / Nit
(same table)

## File-by-file notes
For EVERY file in scope, use this template (skip marketing-only files):

### `path/to/file.ts`
- **Grade:** A/B/C/D/F
- **Summary:** one line
- **Issues:** bullet list with line refs, or "None significant"

## Cross-cutting themes
Numbered list: duplication, auth patterns, error handling, etc.

## Dead code & orphans
Files/exports/routes/tasks that appear unused.

## Test quality assessment
What's well tested, what's theater, what's missing.

## Recommended fix order
Numbered priority list for remediation agent.

## Positive highlights
5–10 things done well (with file evidence) — brief, not filler.
```

## Rules

1. **Read every in-scope file** — do not sample. If the repo is large, work directory-by-directory and track count in the report header.
2. **Line references required** — `path:line` or line ranges for every finding.
3. **No false praise** — "Positive highlights" must cite real patterns, not "uses TypeScript."
4. **Distinguish** bug vs smell vs style vs missing test.
5. **Do not implement fixes** — review only.
6. **Compare API routes to Trigger tasks** — flag when a Trigger task exists but the production API path never calls `dispatch*`.
7. **Compare server actions to PRD** — flag missing auth, missing validation, missing ownership checks.
8. **Flag paywall bypass** — any paid feature callable without active Decision Pass server-side.
9. Be as thorough as Bugbot: assume this ships to production tomorrow.

When done, confirm the output file path and state: files reviewed count, critical/high counts, overall grade.
