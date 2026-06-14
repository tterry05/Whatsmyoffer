# [Feature Name] — External Implementation Prompt

> **For you (human):** Copy everything below the `---` line into a **fresh** session with your **implementation model** (DeepSeek, Gemini, etc.).  
> **Saved by Cursor (planning model):** `docs/plans/YYYY-MM-DD-<feature-slug>.md`  
> **Implementation model:** [deepseek | gemini-3.5-flash | …]  
> **Phase:** [single | A of 2 | B of 2 — assumes Phase A done]

---

# IMPLEMENTATION PROMPT — START COPY HERE

You are implementing **[Feature Name]** in the **What's My Offer** codebase.

## Model & session rules

- **Implementation model:** [MODEL NAME]
- **Work from:** repository root
- **Execute ONE task at a time.** Finish verification for the current task before starting the next.
- **After each task:** Report status (`DONE` | `DONE_WITH_CONCERNS` | `BLOCKED`) with files changed and command output.
- **Do NOT skip steps.** Do NOT batch tasks. Do NOT refactor unrelated code.
- **If blocked:** Stop and describe what you need. Do not guess.

## Tools

[Paste the tool table for the target implementation model from `references/implementation-model-tools.md`]

## Skills / rules to apply at session start

[List 2–4 skills if the runtime supports them; otherwise paste inline rule bullets]

1. `test-driven-development` — red → green → refactor (skip for audit-only prompts)
2. `verification-before-completion` — run commands before claiming pass
3. `[domain skill]` — only if relevant and available in this runtime

## Goal

[One sentence]

## Architecture (locked — do not redesign)

[2–4 sentences. Decisions are final unless BLOCKED.]

## Tech stack

[Only what this feature touches]

## Embedded repo context

[Paste minimum excerpts — product rules, math, RLS, env vars. Do NOT say "read AGENTS.md" without key bullets.]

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
