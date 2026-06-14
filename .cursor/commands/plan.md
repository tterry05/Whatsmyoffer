---
description: Generate a thorough external-agent implementation prompt/plan (DeepSeek, Gemini, etc.) — Cursor plans, other model implements
---

Read and follow **`.agents/skills/implementation-plans/SKILL.md`** exactly.

The user wants a **self-contained implementation prompt** for an **external implementation model** — not Cursor execution unless they say so.

**Roles:**
- **Planning model:** Cursor (this session) — explores repo, writes the prompt
- **Implementation model:** DeepSeek by default; Gemini or other if user specifies

**Input:** Use whatever the user typed after `/plan` as the feature request. If empty or vague, ask one focused clarifying question (scope + success criteria only).

**Implementation model:** If user names one (DeepSeek, Gemini, etc.), use it. Else read `docs/plans/.implementation-model` if present; else default **DeepSeek**.

**Output:** Save to `docs/plans/YYYY-MM-DD-<feature-slug>.md` and show the user where to copy from.

**Do not** start implementing in Cursor unless the user explicitly asks after the prompt is saved.
