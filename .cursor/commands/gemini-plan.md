---
description: Generate a thorough Gemini 3.5 Flash implementation prompt/plan to paste into Gemini
---

Read and follow **`.agents/skills/gemini-implementation-plans/SKILL.md`** exactly.

The user wants a **self-contained implementation prompt** for **Google Gemini 3.5 Flash** (Antigravity / Gemini CLI) — not Cursor execution. Cursor architects; Gemini implements.

**Input:** Use whatever the user typed after `/gemini-plan` as the feature request. If empty or vague, ask one focused clarifying question (scope + success criteria only).

**Output:** Save to `docs/gemini/plans/YYYY-MM-DD-<feature-slug>.md` and show the user where to copy from.

**Do not** start implementing in Cursor unless the user explicitly asks after the prompt is saved.
