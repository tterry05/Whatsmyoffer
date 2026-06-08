# Gemini 3.5 Flash — Prompt Calibration

Use these rules when writing prompts **for Gemini to execute**, not for Cursor.

## Model profile

| Trait | Implication for your prompt |
|-------|------------------------------|
| Fast, direction-following | Explicit numbered steps beat high-level goals |
| Weaker at large-scale inference | Embed context — don't say "explore the codebase" |
| Good at editing when shown exact targets | Include file paths, line ranges, and code snippets |
| Can skip "obvious" steps | Repeat verification gates; forbid skipping |
| Tool-aware (Gemini CLI) | Map tools explicitly; name skills to `activate_skill` |

## Required prompt properties

1. **Self-contained** — Assume Gemini has never seen Cursor chat, this plan, or prior architecture discussion.
2. **One task at a time** — End each task with "STOP. Report status before Task N+1."
3. **No placeholders** — Every code step shows actual code; every test step shows the test; every command shows expected output.
4. **Embedded context** — Paste relevant excerpts from `AGENTS.md`, specs, and existing code (not "read CONVENTIONS.md").
5. **Explicit boundaries** — List files to create/modify/delete; list files **DO NOT TOUCH** (e.g. marketing surface).
6. **Verification gates** — After each task: exact command + what PASS looks like.
7. **Escalation** — Tell Gemini to stop with `BLOCKED` rather than guess when architecture is ambiguous.

## Anti-patterns (never write these for Flash)

- "Implement appropriate error handling"
- "Follow existing patterns" (without showing the pattern)
- "Add tests as needed"
- "Similar to Task 2"
- "Explore the repo to find..."
- "Use your judgment for..."
- Multi-task batches ("complete Tasks 1–4")

## Task sizing

Each task = **one commit-sized unit**, 2–15 minutes of work:

- Write failing test → run → see FAIL
- Implement minimal code → run → see PASS
- Commit

If a task needs more than ~80 lines of new code across files, split it.

## Gemini CLI specifics

Include at prompt top:

```
Target model: gemini-3.5-flash
Work directory: repo root
Read AGENTS.md first if not already in context.
Tool mapping: Read → read_file, Edit → replace, Bash → run_shell_command, Skill → activate_skill
```

For subagent-style work in Gemini CLI, use `@generalist` with the **full task text pasted inline** — never "see Task 3 in the plan file."

## Chunking large features

If the feature exceeds ~8 tasks, split into **Phase A / Phase B** prompts:

- Phase A ends with a working, testable checkpoint
- Phase B prompt repeats embedded context + "Assumes Phase A complete: [summary]"

Each phase fits one Gemini session without context rot.
