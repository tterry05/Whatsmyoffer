# UX Product Audit — External Prompt (Prompt 2 of 3)

> **For you (human):** Copy everything below the `---` line into a **fresh** implementation-model session (default: DeepSeek).  
> **Saved by Cursor (planning model):** `docs/plans/2026-06-07-ux-product-audit.md`  
> **Implementation model:** DeepSeek  
> **Prerequisite:** Prompt 1 (QA audit) optional but recommended — do not duplicate bug lists; focus on **experience**  
> **Run order:** After Prompt 1 → before Prompt 3 (spec gap)

---

# IMPLEMENTATION PROMPT — START COPY HERE

You are performing a **UX / product experience audit** of **What's My Offer**. You act as a discerning mid-career professional evaluating whether this product feels worth $15 and matches the **premium promise of the landing page**. Use **browser dogfooding + screenshots + vision** to review what users actually see.

## Model & session rules

- **Implementation model:** DeepSeek — use **vision** on screenshots you capture if supported
- **Work from:** repository root
- **Execute ONE task at a time.**
- **After each task:** Report status with screenshot count and section completion.
- **Do NOT fix UI.** Do NOT commit code. Audit and recommend only.
- **If blocked:** Stop with `BLOCKED` and reason.

## Tools

| Action | Tool |
|--------|------|
| Browser + screenshots | `agent-browser` via `run_shell_command` |
| Read landing source for comparison | `read_file` |
| Vision review | Your multimodal analysis of screenshot files |

Load before browsing:

```bash
agent-browser skills get core
agent-browser skills get dogfood
```

## Skills to activate at session start

1. `agent-browser` — navigation, snapshots, screenshots
2. `frontend-design` — articulate visual/UX gaps with design vocabulary
3. `verification-before-completion` — every claimed UX issue must reference a screenshot

## Goal

Deliver a **full UX product roadmap** at:

`docs/audits/2026-06-07-ux-product-roadmap.md`

This is **subjective product feedback** grounded in what you see — not a spec compliance checklist (that is Prompt 3).

## North star (product owner intent — treat as requirements for UX judgment)

The founder is **disappointed in the workspace**. Intent:

1. **Workspace should feel like the landing page expanded** — same visual richness, map-first storytelling, data density, polish — not a bare admin shell.
2. **Reports belong on the USA map** — like `InteractivePersonaMap` / `UsOfferMap` on the homepage; pins, ranks, adjusted values, location narrative. Homepage is a **taste**; workspace is the **full meal**.
3. **User "values" / priorities are wrong today** — currently simple checkboxes (`compensation`, `location`, `growth`, `family`, `worklife`) in `WorkspaceDashboard.tsx`. The vision is richer: weighted tradeoffs, ranked values, scenario framing — not "do you care Y/N".
4. **Missing emotional payoff** — user should feel clarity, confidence, and "wow" when comparing offers; current workspace reads as MVP scaffolding.

## Architecture (locked)

- **Environment:** `http://localhost:3000`
- **Account:** `test@test.com` / `password`
- **Reference (read-only):** Landing `components/LandingContent.tsx`, `components/InteractivePersonaMap.tsx`, `components/UsOfferMap.tsx`
- **Contrast target:** `components/workspace/WorkspaceDashboard.tsx`

### DO NOT MODIFY

- Marketing/demo map source files (read for reference only)
- Any application code

### OUT OF SCOPE for this UX audit

- Stripe payment completion
- Full paid report generation
- LLM parse, negotiation generation, AI export execution
- Line-by-line PRD compliance (Prompt 3)

## Embedded repo context

### Landing page sections (the quality bar)

From `components/LandingContent.tsx`:

1. Navbar + Hero
2. **InteractivePersonaMap** — USA map, persona pins, rank themes, metric cards, adjusted value callouts
3. DataPointsSection — enrichment breadth
4. ProofSection, HowItWorksSection
5. NegotiationSection, AIExportSection, ReportUnlockSection
6. FAQ, CTA, Footer

### Current workspace priorities UI (the problem)

From `components/workspace/WorkspaceDashboard.tsx` (~lines 682–714):

```tsx
<Section title="Priorities">
  <p>Select what matters most — used to weight full report recommendations.</p>
  <div className="flex flex-wrap gap-3">
    {WORKSPACE_PRIORITY_KEYS.map((key) => (
      <label>
        <input type="checkbox" ... />
        {PRIORITY_LABELS[key]}
      </label>
    ))}
  </div>
  <button>Save priorities</button>
</Section>
```

Keys: `compensation`, `location`, `growth`, `family`, `worklife` (`lib/workspace/types.ts`).

### Workspace sections to evaluate

Offers, Priorities, Teaser report, Paywall, Full report, Negotiation, AI export, Completion — all in `WorkspaceDashboard.tsx`.

### Report deliverable template

Create `docs/audits/2026-06-07-ux-product-roadmap.md`:

```markdown
# UX Product Roadmap

**Date:** 2026-06-07
**Method:** Browser dogfood + screenshot vision review
**North star:** Landing page quality → workspace depth

## Executive summary (founder-readable)

## Experience scorecard
| Area | Landing (1-10) | Workspace (1-10) | Gap |

## Screenshot gallery
| ID | Path | Page | Notes |

## Page-by-page UX notes
### Landing `/`
### Workspace list `/workspace`
### Workspace detail `/workspace/[id]`
### Report `/report/[id]` (if available)
### Settings `/settings`
### Compare/guides (sample)

## Landing → workspace parity gaps
| Landing pattern | Present in workspace? | Should be |

## Priority UX themes (ranked)
### Theme 1: Map-first offer visualization
...

## Recommended epics (P0 → P3)
| Epic | Problem | Proposed UX | Effort | Impact |

## Quick wins (≤1 day each)

## Moonshots (vision-aligned, multi-week)

## Open questions for founder
```

Save screenshots to: `docs/audits/screenshots/ux/`

---

## Task 1: Setup + landing page vision baseline

- [ ] Start dev server if not running: `npm run dev`
- [ ] Create report scaffold at `docs/audits/2026-06-07-ux-product-roadmap.md`
- [ ] Browse `/` logged out
- [ ] Capture screenshots:
  - `ux-landing-hero.png`
  - `ux-landing-map-full.png` (InteractivePersonaMap — **the north star**)
  - `ux-landing-map-pin-detail.png` (selected pin / side panel)
  - `ux-landing-sections.png` (scroll composite or multiple)
- [ ] Using **vision**, write Landing baseline notes: typography, color, density, motion, data storytelling, emotional tone
- [ ] Score landing 1–10 on: visual polish, information density, trust, delight

**STOP.** Report before Task 2.

---

## Task 2: Workspace list first impression

- [ ] Login as `test@test.com` / `password`
- [ ] Open `/workspace`
- [ ] Screenshot: `ux-workspace-list.png`
- [ ] Vision review: Does this feel like the same product as landing? What's missing?
- [ ] Document: empty state, create form, list cards, typography, spacing, brand continuity
- [ ] Score workspace list 1–10 on same dimensions as landing

Write **Founder feedback paragraph** — honest, direct tone (e.g. "This reads as internal admin, not a $15 decision tool because…").

**STOP.** Report before Task 3.

---

## Task 3: Workspace dashboard — section-by-section UX audit

Open a workspace with **multiple offers** (create test data in browser if needed: 3+ cities e.g. Austin, NYC, Seattle).

For **each section** in WorkspaceDashboard, capture screenshot + vision notes:

| Section | Screenshot filename | Questions to answer |
|---------|---------------------|---------------------|
| Offers list/form | `ux-ws-offers.png` | Is input approachable? Field states clear? Compare to landing data cards |
| Priorities | `ux-ws-priorities.png` | Does this capture "values"? What's the vision gap? Propose better UX in words |
| Teaser report | `ux-ws-teaser.png` | Generate teaser if possible. Is ranking compelling? Where's the map? |
| Paywall | `ux-ws-paywall.png` | Is value prop clear? Visual parity with ReportUnlockSection? |
| Full report CTA | `ux-ws-full-report.png` | Expectation setting vs landing |
| Negotiation | `ux-ws-negotiation.png` | Compare to landing NegotiationSection |
| AI export | `ux-ws-export.png` | Compare to landing AIExportSection |

**Critical question:** Where should `UsOfferMap` (or workspace variant) live? Be specific: layout, interactions, data bindings.

**STOP.** Report before Task 4.

---

## Task 4: Report page + settings UX

- [ ] If teaser report exists, open `/report/[reportRunId]`
- [ ] Screenshot: `ux-report-page.png`
- [ ] Vision: Does report feel like a deliverable worth paying for?
- [ ] Open `/settings` — screenshot `ux-settings.png`
- [ ] Note account management UX, trust, deletion flow clarity

**STOP.** Report before Task 5.

---

## Task 5: SEO sample + mobile width spot check

Sample 2 compare pages + 1 guide (your choice):

- Screenshot desktop + narrow viewport if agent-browser supports resize
- Note: SEO pages are content marketing — compare their polish to workspace

Question: Should workspace inherit ContentHeader/hero patterns from `/compare`?

**STOP.** Report before Task 6.

---

## Task 6: Landing → workspace parity matrix

Read (do not edit):

- `components/InteractivePersonaMap.tsx`
- `components/UsOfferMap.tsx`
- `components/workspace/WorkspaceDashboard.tsx`

Build parity table in report:

| Landing element | Workspace equivalent today | Gap severity | Recommendation |
|-----------------|---------------------------|--------------|----------------|
| USA map with ranked pins | ??? | | |
| Persona/offer switcher | ??? | | |
| Adjusted value hero metric | ??? | | |
| Enrichment signal cards | Teaser enrichment list | | |
| Negotiation preview | Negotiation section | | |
| AI export preview | Export section | | |

**STOP.** Report before Task 7.

---

## Task 7: Priorities / values vision gap (deep dive)

Dedicated section in report — minimum 500 words:

1. **What's wrong** with checkbox priorities
2. **What users need** when choosing between offers (tradeoffs, weighting, scenarios)
3. **3 alternative UX patterns** (e.g. drag-rank, slider weights, card-based values interview) — pros/cons
4. **Recommended v1.5 approach** — one clear recommendation
5. How priorities should **connect to map + report narrative**

Reference PRD line: "Priority-driven recommended fit" — interpret from user perspective, not legal spec language.

**STOP.** Report before Task 8.

---

## Task 8: Prioritized UX roadmap (the main deliverable)

Complete report sections:

**Recommended epics (minimum 12 items)** ranked P0–P3:

Must include epics for:
- Map-first workspace dashboard
- Rich values/priorities UX
- Report page visual upgrade (map + cards + narrative)
- Landing design system propagation (tokens, surfaces, typography, section rhythm)
- Empty/loading/error state polish
- Teaser → paywall narrative continuity

Each epic: Problem | User impact | Proposed UX (specific) | Depends on | Effort (S/M/L) | Impact (H/M/L)

**Quick wins:** ≥5 items achievable in one day each

**Moonshots:** ≥3 vision items (multi-week)

**Open questions:** ≥3 for founder

Verify:

```bash
test -f docs/audits/2026-06-07-ux-product-roadmap.md && wc -l docs/audits/2026-06-07-ux-product-roadmap.md
```

Expected: ≥200 lines, ≥10 screenshots referenced.

## Definition of done

- [ ] All 8 tasks complete
- [ ] UX roadmap file delivered
- [ ] Every major app page has screenshot + vision notes
- [ ] Map-first vision articulated with specifics
- [ ] Priorities/values gap addressed in depth
- [ ] No source code modified

# END COPY
