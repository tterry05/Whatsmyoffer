# Design Document: AGENTS.md Rebuild

**Author:** Antigravity (Coding Assistant)  
**Date:** 2026-06-06  
**Status:** Approved by User  
**Target File:** [AGENTS.md](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/AGENTS.md)

---

## 1. Objective

Rebuild [AGENTS.md](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/AGENTS.md) from the ground up as a high-level router and guide for any coding assistant working in this repository. It must orient future agents with the application's architecture, core product logic ("the magic"), exact location boundaries, how to use installed skills (including superpowers skills), and standard CLI commands (including the `rtk` token proxy).

## 2. Target AGENTS.md Content Structure

The new `AGENTS.md` will contain:

1.  **Welcome & Purpose:** Quick summary of the repo.
2.  **Core Product Concepts ("The Magic"):**
    *   *Adjusted Value Model:* Normalizes a US offer to one number: `gross + tax + COL + benefits + flex`. Reference math in [CONVENTIONS.md](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/CONVENTIONS.md).
    *   *Ephemeral Parsing:* Details the PDF/text processing strategy where no raw document or text is retained, only structured outputs.
    *   *Report Snapshots:* Explains the generation lifecycle (paid snapshots, stale warning banner).
3.  **Architecture & Routes:**
    *   *Stack:* Next.js 16 App Router, React 19, Supabase, Trigger.dev v3, Stripe.
    *   *Route Boundaries:* `/login`, `/dashboard`, `/workspace/[id]`, `/report/[id]`.
    *   *Frozen Surface Warning:* Protect the homepage, demo map (`UsOfferMap`), `lib/data.ts` and `lib/map-data.ts`.
    *   *Data Access Policy:* Server-mediated mutations (Server Actions/APIs) with RLS. Service role is strictly narrow (Stripe webhooks, Trigger.dev, hard delete).
4.  **Reference Map (Navigation Router):**
    *   Maps developer tasks (migrations, Stripe, OAuth, background tasks, conventions) to documentation in `docs/implementation/`.
5.  **Agent Skills & Superpowers Protocol:**
    *   *Priority Hierarchy:* User explicit rules > Superpowers skills > Default system prompt.
    *   *Strict Skill Check:* Check `.agents/skills/` BEFORE starting a task or responding.
    *   *Process Skills:* `using-superpowers`, `subagent-driven-development`, `verification-before-completion` (must run tests/build before claiming success), `test-driven-development`, `systematic-debugging`.
6.  **Commands Quick-Reference:**
    *   *RTK (Rust Token Killer):* Meta commands (`rtk gain`, `rtk discover`, `rtk proxy`).
    *   *Local Commands:* Dev server (`npm run dev`), build (`npm run build`), lint (`npm run lint`), tests (`npx vitest run`).

## 3. Spec Self-Review

*   **Placeholder scan:** Checked. No placeholders are present.
*   **Internal consistency:** Checked. The route paths and stack align exactly with [ARCHITECTURE.md](file:///C:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/docs/implementation/ARCHITECTURE.md).
*   **Scope check:** Highly focused on the router content layout.
*   **Ambiguity check:** Checked. The frozen directories/files are explicitly listed.
