# [Feature Name] — Gemini Implementation Prompt

> **For you (human):** Copy everything below the `---` line into a **fresh** Gemini 3.5 Flash session (Antigravity / Gemini CLI).  
> **Saved by Cursor:** `docs/gemini/plans/YYYY-MM-DD-<feature-slug>.md`  
> **Phase:** [A only | A of 2 | B of 2 — assumes Phase A done]

---

# IMPLEMENTATION PROMPT — START COPY HERE

You are implementing **[Feature Name]** in the **What's My Offer** codebase.

## Model & session rules

- **Model:** `gemini-3.5-flash` (or `gemini-3-flash-preview`)
- **Work from:** repository root
- **Execute ONE task at a time.** Finish verification for the current task before starting the next.
- **After each task:** Report status (`DONE` | `DONE_WITH_CONCERNS` | `BLOCKED`) with files changed and test output.
- **Do NOT skip steps.** Do NOT batch tasks. Do NOT refactor unrelated code.
- **If blocked:** Stop and describe what you need. Do not guess.

## Tools (Gemini CLI)

| Action | Tool |
|--------|------|
| Read files | `read_file` |
| Edit files | `replace` |
| Run commands | `run_shell_command` |
| Load skills | `activate_skill` |
| Subagent for one task | `@generalist` with full task text inline |

## Skills to activate at session start

Activate these skills before Task 1:

1. `test-driven-development` — red → green → refactor for behavior changes
2. `verification-before-completion` — run commands before claiming pass
3. `[domain skill]` — e.g. `supabase`, `trigger-tasks`, `gemini-api-dev` (only if relevant)

## Goal

[One sentence]

## Architecture (locked — do not redesign)

[2–4 sentences. Decisions are final unless BLOCKED.]

## Tech stack

[Next.js 16, React 19, Supabase, Trigger.dev, etc. — only what this feature touches]

## Embedded repo context

[Paste the minimum excerpts Gemini needs — product rules, math conventions, RLS patterns, env vars. Do NOT say "read AGENTS.md" without also pasting key bullets.]

### DO NOT MODIFY

- `app/(marketing)/` and demo map components (frozen marketing surface)
- [other explicit exclusions]

### Key files that already exist

| File | Role |
|------|------|
| `path/to/file.ts` | [what it does] |

## File map for this feature

| Action | Path |
|--------|------|
| Create | `...` |
| Modify | `...` |
| Delete | `...` |

## Verification commands (project standard)

```bash
npx vitest run [specific test path]   # task-level
npm run lint                          # before claiming done
npm run build                         # final gate
```

---

## Task 1: [Name]

**Files:**
- Create: `exact/path.ts`
- Modify: `exact/other.ts` (around lines X–Y)
- Test: `tests/unit/.../file.test.ts`

**Context:** [Why this task exists, 1–3 sentences]

- [ ] **Step 1: Write the failing test**

```typescript
// paste complete test
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
npx vitest run tests/path/to.test.ts
```

Expected: FAIL with `[exact error message or pattern]`

- [ ] **Step 3: Write minimal implementation**

```typescript
// paste complete implementation or precise edit instructions
```

- [ ] **Step 4: Run test — expect PASS**

```bash
npx vitest run tests/path/to.test.ts
```

Expected: PASS (0 failures)

- [ ] **Step 5: Commit**

```bash
git add [files]
git commit -m "feat(scope): short description"
```

**STOP.** Report Task 1 status before continuing to Task 2.

---

## Task 2: [Name]

[Repeat structure — full code every time, never "similar to Task 1"]

---

## Final verification (after last task)

```bash
npx vitest run
npm run lint
npm run build
```

Report full output summary. Do not claim success without running these.

## Definition of done

- [ ] All tasks completed with PASS verification
- [ ] No changes outside file map (unless reported as DONE_WITH_CONCERNS)
- [ ] No secrets committed
- [ ] [Feature-specific acceptance criteria]

# END COPY
