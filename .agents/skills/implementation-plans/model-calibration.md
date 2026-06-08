# Implementation Model — Prompt Calibration

Use when writing prompts **for an external agent to execute**, not for Cursor (planning model).

## Universal rules (all implementation models)

1. **Self-contained** — Assume no Cursor chat history.
2. **One task at a time** — End each task with `STOP. Report status before Task N+1.`
3. **No placeholders** — Show actual code, tests, commands, expected output.
4. **Embedded context** — Paste excerpts; don't say "read CONVENTIONS.md" alone.
5. **Explicit boundaries** — Files to touch + **DO NOT TOUCH**.
6. **Verification gates** — Command + PASS criteria after each task.
7. **Escalation** — Stop with `BLOCKED` rather than guess.

## Anti-patterns (never write these)

- "Implement appropriate error handling"
- "Follow existing patterns" (without showing the pattern)
- "Add tests as needed"
- "Similar to Task 2"
- "Explore the repo to find..."
- Multi-task batches ("complete Tasks 1–4")

## Task sizing

Each task = **one commit-sized unit**, ~2–15 minutes:

- Write failing test → run → FAIL (if TDD)
- Implement → run → PASS
- Commit

Split if > ~80 lines new code across files.

## Chunking

> 8 tasks → Phase A / Phase B prompts. Phase B repeats embedded context.

---

## Profile: DeepSeek (default)

| Trait | Prompt implication |
|-------|------------------|
| Strong at code when given exact targets | File paths, line ranges, full snippets |
| Can drift on large unexplored repos | **Embed** architecture; forbid repo-wide exploration |
| Good step follower | Numbered checklists, explicit STOP gates |
| Variable tool names by product | Include tool table from `references/implementation-model-tools.md` |

**Header block:**

```
Implementation model: DeepSeek
Work directory: repository root
Execute ONE task at a time. Report DONE | DONE_WITH_CONCERNS | BLOCKED after each.
```

**DeepSeek-specific:**

- Prefer slightly more embedded code than Gemini Flash (less inference fill-in).
- Repeat "do not modify files outside file map" in Final verification.
- If runtime has no `activate_skill`, omit skills block or replace with "follow these rules inline."

---

## Profile: Gemini 3.5 Flash

| Trait | Prompt implication |
|-------|------------------|
| Fast, direction-following | Explicit numbered steps beat high-level goals |
| Weaker at large-scale inference | Embed context — don't say "explore the codebase" |
| Good at editing with exact targets | File paths, line ranges, snippets |
| Can skip "obvious" steps | Repeat verification gates; forbid skipping |
| Tool-aware (Gemini CLI) | Map tools; `activate_skill` for listed skills |

**Header block:**

```
Implementation model: gemini-3.5-flash (or gemini-3-flash-preview)
Work directory: repository root
Tool mapping: see implementation-model-tools.md → Gemini CLI section
```

**Gemini-specific:**

- Subagent work: `@generalist` with **full task text inline**
- List skills via `activate_skill` only if Gemini CLI session supports them

---

## Profile: Cursor (planning model executes)

When user wants the plan executed **in Cursor** instead of an external agent:

- Save to `docs/superpowers/plans/` OR user explicitly asks Cursor to implement
- Use `writing-plans` + `subagent-driven-development` skills
- Do **not** use the paste-ready external prompt format

---

## Choosing a profile

| User says | Profile |
|-----------|---------|
| (nothing) | DeepSeek, unless `docs/plans/.implementation-model` says otherwise |
| DeepSeek, deep seek | DeepSeek |
| Gemini, Antigravity, Flash | Gemini 3.5 Flash |
| "implement here", "in Cursor" | Cursor execution — not this skill's paste format |
