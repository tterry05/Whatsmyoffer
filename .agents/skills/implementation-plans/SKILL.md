---
name: implementation-plans
description: Generate self-contained implementation prompts for an external implementation model (DeepSeek, Gemini, etc.) from specs or feature requests. Uses superpowers planning discipline (brainstorming, writing-plans, TDD, verification) but outputs paste-ready prompts — not Cursor execution. Use when user says /plan, implementation plan, external agent prompt, or wants Cursor to architect and another model to implement.
disable-model-invocation: true
---

# Implementation Plans (External Agent Prompts)

**Announce at start:** "Using implementation-plans to build an external-agent prompt."

## Planning model vs implementation model

| Role | Where it runs | Responsibility |
|------|---------------|----------------|
| **Planning model** | Cursor (this session) | Scope, repo exploration, architecture, task breakdown, embedded context, self-review |
| **Implementation model** | External agent (DeepSeek, Gemini CLI, Antigravity, etc.) | Execute tasks from the paste-ready prompt — one task at a time |

Cursor **plans**. The **implementation model** **executes**. Deliverable is a **paste-ready prompt file**, not code changes in Cursor (unless the user asks to implement here instead).

### Default implementation model

If the user does not specify:

1. Check for a repo default in `docs/plans/.implementation-model` (one line: `deepseek` | `gemini` | `cursor`)
2. Otherwise default to **`deepseek`**

When the user names a model ("use DeepSeek", "Gemini again"), set the prompt header accordingly and apply the matching profile in `model-calibration.md`.

## When to use

| User intent | Action |
|-------------|--------|
| `/plan add commute widget` | Generate prompt for that feature |
| "Make a DeepSeek prompt for the enrichment task" | Same — set implementation model |
| "I want Gemini to implement Task 3" | Set model to gemini; extract + enrich task |
| User has no spec yet | Lightweight scope capture OR suggest `/brainstorm` first |
| `/gemini-plan ...` | **Legacy alias** — same as `/plan`, prefer gemini unless user says otherwise |

## Required skill chain (read before writing)

1. **`.agents/skills/brainstorming/SKILL.md`** — If scope ambiguous, ask **one** clarifying question. Do not implement.
2. **`.agents/skills/writing-plans/SKILL.md`** — Task granularity, no placeholders, exact paths, TDD steps, self-review.
3. **`model-calibration.md`** (this folder) — Rules for the chosen implementation model.
4. **`prompt-output-template.md`** (this folder) — Output structure.
5. **`references/implementation-model-tools.md`** — Tool mapping for the prompt header (pick section for target model).
6. **`docs/implementation/SKILLS.md`** — Domain skills to list in "activate at session start" (only if target runtime supports them).

Skip brainstorming's design-doc commit steps — you are producing an external prompt, not a superpowers spec file.

## Workflow

### Step 1: Parse the request

Extract:

- Feature name / slug
- **Implementation model** (deepseek, gemini, cursor, other)
- Existing spec path (if mentioned)
- Scope limits ("only backend", "audit only", "no UI")
- Phase (full feature vs single task vs phase split)

If missing **goal** or **success criteria**, ask **one** question. Do not questionnaire.

### Step 2: Gather context (planning model does this)

Explore the repo so the implementation model does **not** have to:

1. Read `AGENTS.md` — product rules, frozen paths, stack.
2. Read linked spec if provided.
3. Read `docs/implementation/CONVENTIONS.md` if touching math, schemas, or naming.
4. Grep/read files that will change — paste excerpts (50–150 lines typical; more OK for audits).
5. Note domain skills from `SKILLS.md`.

**Token efficiency:** Targeted reads only.

### Step 3: Decide chunking

| Condition | Output |
|-----------|--------|
| ≤ 8 tasks, each small | Single prompt file |
| > 8 tasks OR > ~600 lines | Phase A + Phase B (`-phase-a`, `-phase-b`) |
| User asked for one task | Single-task prompt with embedded parent context |
| Audit / multi-prompt sets | Numbered files (`-qa-audit`, `-ux-audit`, etc.) with run order in header |

Phase A must end at a **testable checkpoint** (for implementation prompts).

### Step 4: Write the prompt

Follow **`prompt-output-template.md`**. Additional rules:

**Embed, don't reference:**

```
❌ "Follow CONVENTIONS.md for Adjusted Value"
✅ Paste the formula + field names needed for this task
```

**Every implementation task includes:**

- Exact file paths (create/modify/test)
- Complete test code in Step 1 (unless audit-only)
- Complete implementation code in Step 3 (or precise edit instructions)
- Exact shell command + expected FAIL/PASS message
- `STOP. Report status before Task N+1.`

**TDD default:** Unless user forbids, behavior-change tasks use red → green → commit.

**Skills block:** List skills the **implementation model's runtime** can actually load. Omit Cursor-only skills for external agents.

**DO NOT MODIFY:** Always include marketing freeze paths from AGENTS.md.

### Step 5: Self-review (mandatory)

| Check | Fix if fail |
|-------|-------------|
| Spec coverage | Every requirement maps to a task |
| Placeholder scan | No TBD, "add validation", "similar to" |
| Type/name consistency | Same names across tasks |
| Model-safe | No "explore codebase" without embedded findings |
| Self-contained | Understandable with zero Cursor history |
| Verification | Every task has command + expected output |
| Boundaries | DO NOT MODIFY list present |
| Model header | Correct implementation model + tool table |

### Step 6: Save and hand off

**Save to:** `docs/plans/YYYY-MM-DD-<feature-slug>.md`

Slug = lowercase kebab-case. Use today's date.

**Tell the user:**

1. File path
2. Copy range: `# IMPLEMENTATION PROMPT — START COPY HERE` through `# END COPY`
3. Session setup: fresh chat in **implementation model**, paste prompt, activate listed skills
4. If chunked: "After Phase A, run `/plan continue <slug> phase-b`"

**Do not** offer Cursor execution unless user asks.

## Variants

### Extract one task from existing plan

From `docs/superpowers/plans/*.md` or `docs/plans/*.md` Task N:

1. Read full plan for architecture + file map
2. Summarize prior task outcomes if Phase B depends on them
3. Expand Task N to full granularity
4. Save as `docs/plans/YYYY-MM-DD-<feature>-task-N.md`

### Continue / Phase B

1. Read Phase A prompt; assume acceptance criteria met
2. Write Phase B with **re-embedded** context (fresh external session)
3. Opening: "Prerequisite: Phase A complete — [summary]"

### Architecture-only prompt

- Replace tasks with "deliver design doc sections"
- Save as `docs/plans/YYYY-MM-DD-<feature>-design-prompt.md`

## Anti-patterns (planning model / Cursor side)

- Implementing code when user asked for an external prompt
- Thin prompts that assume the implementation model will discover architecture
- Single message "implement everything" without task boundaries
- Referencing Cursor-only tools in external prompts
- Saving to `docs/superpowers/plans/` for external execution — use `docs/plans/`
- Hardcoding Gemini when user said DeepSeek (or vice versa)

## Related commands

| Command | Purpose |
|---------|---------|
| `/plan` | This skill (generic) |
| `/gemini-plan` | Legacy alias → same skill, default implementation model `gemini` |
| Superpowers `brainstorming` | Design before prompt |
| Superpowers `writing-plans` | Cursor-native execution plans |

## Legacy

- Old path `docs/gemini/plans/` → use `docs/plans/`
- Old skill `gemini-implementation-plans` → redirects here
