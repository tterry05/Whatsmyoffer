---
name: gemini-implementation-plans
description: Generate self-contained implementation prompts for Google Gemini 3.5 Flash from specs or feature requests. Uses superpowers planning discipline (brainstorming, writing-plans, TDD, verification) but outputs paste-ready prompts for Gemini CLI/Antigravity — not Cursor execution. Use when user says gemini-plan, /gemini-plan, Gemini prompt, Antigravity plan, or wants Cursor to architect and Gemini to implement.
disable-model-invocation: true
---

# Gemini Implementation Plans

**Announce at start:** "Using gemini-implementation-plans to build a Gemini 3.5 Flash prompt."

Cursor **architects**. Gemini **implements**. Your deliverable is a **paste-ready prompt file**, not code changes in Cursor (unless the user asks to implement after).

## When to use

| User intent | Action |
|-------------|--------|
| `/gemini-plan add commute widget` | Generate prompt for that feature |
| "Make a Gemini prompt for the enrichment task" | Same |
| "I want Gemini to implement Task 3 from the plan" | Extract + enrich that task into standalone prompt |
| User has no spec yet | Lightweight scope capture OR suggest `/brainstorm` first |

## Required skill chain (read before writing)

Read these in order; apply their **discipline**, but output format is Gemini-specific:

1. **`.agents/skills/brainstorming/SKILL.md`** — If scope is ambiguous or greenfield, ask **one** clarifying question OR point user to brainstorming. Do not implement.
2. **`.agents/skills/writing-plans/SKILL.md`** — Task granularity, no placeholders, exact paths, TDD steps, self-review checklist.
3. **`flash-calibration.md`** (this folder) — How to write for Gemini 3.5 Flash.
4. **`prompt-output-template.md`** (this folder) — Output structure.
5. **`.agents/skills/using-superpowers/references/gemini-tools.md`** — Tool mapping for the prompt header.
6. **`docs/implementation/SKILLS.md`** — Pick domain skills to list in "activate at session start."

Skip brainstorming's design-doc commit steps — you are producing a Gemini prompt, not a superpowers spec file (unless user already has a spec in `docs/superpowers/specs/`).

## Workflow

### Step 1: Parse the request

Extract from user message:

- Feature name / slug
- Existing spec path (if mentioned)
- Scope limits ("only backend", "Task 2 only", "no UI")
- Phase (full feature vs single task vs phase split)

If missing **goal** or **success criteria**, ask **one** multiple-choice or short question. Do not ask a questionnaire.

### Step 2: Gather context (Cursor does this work)

Explore the repo so Gemini does **not** have to:

1. Read `AGENTS.md` — extract product rules, frozen paths, stack.
2. Read linked spec if provided (`docs/superpowers/specs/*.md`, `docs/implementation/plans/*.md`).
3. Read `docs/implementation/CONVENTIONS.md` if touching math, schemas, or naming.
4. Grep/read **actual files** that will be modified — paste relevant excerpts into the prompt (50–150 lines max total embedded code; more is OK for complex tasks).
5. Note domain skills from `SKILLS.md` table for this feature area.

**Token efficiency for Cursor:** Targeted reads only. Do not dump whole files.

### Step 3: Decide chunking

| Condition | Output |
|-----------|--------|
| ≤ 8 tasks, each small | Single prompt file |
| > 8 tasks OR > ~600 lines | Phase A + Phase B files (`-phase-a`, `-phase-b`) |
| User asked for one task | Single-task prompt with embedded parent context |

Phase A must end at a **testable checkpoint** (tests pass, build may still fail if expected).

### Step 4: Write the prompt

Follow **`prompt-output-template.md`** exactly. Additional rules:

**Embed, don't reference:**

```
❌ "Follow CONVENTIONS.md for Adjusted Value"
✅ Paste the formula + field names Gemini needs for this task
```

**Every task includes:**

- Exact file paths (create/modify/test)
- Complete test code in Step 1
- Complete implementation code in Step 3 (or unified diff style instructions precise enough for `replace`)
- Exact shell command + expected FAIL/PASS message
- `STOP. Report status before Task N+1.`

**TDD default:** Unless user forbids, every behavior change task uses red → green → commit.

**Skills block:** List 2–4 `activate_skill` names with one-line why. Never list skills Gemini cannot access in its environment.

**DO NOT MODIFY:** Always include marketing freeze paths from AGENTS.md.

### Step 5: Self-review (mandatory)

Before saving, check:

| Check | Fix if fail |
|-------|-------------|
| Spec coverage | Every requirement maps to a task |
| Placeholder scan | No TBD, "add validation", "similar to" |
| Type/name consistency | Same function names across tasks |
| Flash-safe | No "explore codebase" without embedded findings |
| Self-contained | Prompt understandable with zero Cursor history |
| Verification | Every task has command + expected output |
| Boundaries | DO NOT MODIFY list present |

Fix inline. No separate review subagent needed.

### Step 6: Save and hand off

**Save to:** `docs/gemini/plans/YYYY-MM-DD-<feature-slug>.md`

Use today's date. Slug = lowercase kebab-case.

**Tell the user:**

1. File path
2. Copy range: from `# IMPLEMENTATION PROMPT — START COPY HERE` through `# END COPY`
3. Gemini session setup: fresh chat, paste prompt, activate listed skills
4. Optional: "After Gemini finishes Phase A, run `/gemini-plan continue <slug> phase-b`" if chunked

**Do not** offer Cursor execution options unless user asks.

## Variants

### Extract one task from existing plan

When user points at `docs/superpowers/plans/*.md` Task N:

1. Read full plan for architecture + file map
2. Read prior tasks' outcomes if Phase B depends on them — summarize in "Embedded repo context"
3. Expand Task N to full Flash granularity (split steps if plan was coarse)
4. Save as `docs/gemini/plans/YYYY-MM-DD-<feature>-task-N.md`

### Continue / Phase B

When user says "continue" or "phase b":

1. Read Phase A prompt + assume acceptance criteria met
2. Write Phase B with **re-embedded** context (Gemini session is fresh)
3. Opening paragraph: "Prerequisite: Phase A complete — [bullet summary]"

### Architecture-only prompt

If user wants Gemini to **design** not implement:

- Use brainstorming output structure
- Replace tasks with "deliver design doc sections" steps
- Still use Flash rules: explicit sections, no vagueness
- Save under `docs/gemini/plans/YYYY-MM-DD-<feature>-design-prompt.md`

## Example invocation

**User:** `/gemini-plan wire GOOGLE_MAPS_API_KEY into commute compute`

**Cursor does:**

1. Read `AGENTS.md`, enrichment spec, `lib/commute/`, `lib/env.ts`
2. Write 5-task prompt with vitest gates
3. Save `docs/gemini/plans/2026-06-07-commute-maps-key.md`
4. Reply with copy instructions

**User pastes into Gemini** → Gemini executes Task 1 → reports → Task 2 → …

## Anti-patterns (Cursor side)

- Implementing code in Cursor when user asked for a Gemini prompt
- Thin prompts that assume Gemini will discover architecture
- Single message "implement the whole feature" without task boundaries
- Referencing Cursor-only tools (Task tool, subagent-driven-development execution)
- Saving to `docs/superpowers/plans/` — that's for Cursor execution; Gemini prompts live in `docs/gemini/plans/`

## Related commands

| Command | Purpose |
|---------|---------|
| `/gemini-plan` | This skill |
| Superpowers `brainstorming` skill | Design before prompt (greenfield) |
| Superpowers `writing-plans` skill | Cursor-native plans (when Gemini not involved) |
