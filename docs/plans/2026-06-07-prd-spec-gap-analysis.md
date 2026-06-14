# PRD & Vision Spec Gap Analysis — External Prompt (Prompt 3 of 3)

> **For you (human):** Copy everything below the `---` line into a **fresh** implementation-model session (default: DeepSeek).  
> **Saved by Cursor (planning model):** `docs/plans/2026-06-07-prd-spec-gap-analysis.md`  
> **Implementation model:** DeepSeek  
> **Prerequisites:** Prompt 1 QA report and Prompt 2 UX roadmap optional inputs — read if they exist  
> **Run order:** After Prompts 1 & 2

---

# IMPLEMENTATION PROMPT — START COPY HERE

You are performing a **comprehensive spec gap analysis** for **What's My Offer**. Compare **everything the documentation says the product should be** against **what the codebase actually implements today** — including the landing page, SEO pages, and authenticated app.

This is **objective compliance + vision gap analysis** — not subjective UX prose (Prompt 2) and not click-testing (Prompt 1).

## Model & session rules

- **Implementation model:** DeepSeek
- **Work from:** repository root
- **Execute ONE task at a time.**
- **After each task:** Report % of checklist complete.
- **Do NOT fix code.** Read docs + read code + optional light browser verification.
- **If blocked:** Stop with `BLOCKED`.

## Tools

| Action | Tool |
|--------|------|
| Read docs/code | `read_file`, `grep_search`, `glob` |
| Optional visual confirm | `agent-browser` (landing + workspace screenshots only) |
| Load skills | `activate_skill` |

## Skills to activate at session start

1. `verification-before-completion` — every gap must cite doc reference + code evidence
2. `systematic-debugging` — structured gap records

## Goal

Deliver:

`docs/audits/2026-06-07-prd-spec-gap-analysis.md`

A ranked inventory of **every missing, partial, stubbed, or drifted feature** vs PRD and supporting specs.

## Architecture (locked)

- **Primary sources:** Documentation listed in Task 1
- **Implementation evidence:** `app/`, `components/`, `lib/`, `trigger/`, `supabase/`, `tests/`
- **Marketing/SEO as reference implementations:** landing map, compare/guides content pages
- **Prior audit:** `docs/implementation/IMPLEMENTATION_AUDIT_REPORT.md` (2026-06-06) — verify which gaps remain

### DO NOT MODIFY

- Any source files (analysis only)
- Marketing frozen surface (read-only)

## Embedded repo context

### Product contract (PRD §4 — stages)

| Stage | Requirement summary |
|-------|---------------------|
| 1 Account | Supabase auth, persistent account |
| 2 Workspace | Decision workspace, Offer 0 = current job, up to 5 new offers |
| 3 Offer input | Manual + ephemeral LLM parse, field provenance, unknown ≠ 0 |
| 4 Teaser | Free cached ranking, no quota |
| 5 Paywall | $15 Decision Pass, 90 days, 10 full reports |
| 6 Full report | User-initiated, live enrichment, immutable snapshot, stale banner |
| 7 Negotiation | Leverage, targets, drafts, tone, counter logging |
| 8 Completion | Mark complete, promote accepted offer, hard delete |

### PRD §5 Master field set (categories)

Compensation, Benefits, Work Structure, Location/COL, Role/Growth, Intangibles — many fields beyond what UI may expose.

### PRD §6 Enrichment (10 categories)

Tax, COL, salary benchmarking, benefits benchmarking, company health, local economy, QoL, healthcare access, schools/family (conditional), news/macro.

### Known prior gaps (verify still true — IMPLEMENTATION_AUDIT_REPORT 2026-06-06)

| Gap | Evidence file |
|-----|---------------|
| Account delete writes `payload` not `metadata` | `lib/account/delete-account.ts` |
| Hardcoded report narrative | `trigger/offer-tasks.ts` ~L89 |
| Skipped enrichment categories | `lib/enrichment/production-provider.ts` |
| Missing Trigger tasks | `refresh-company-scrapes`, `generate-negotiation-script`, `generate-ai-export` |
| Sequential not parallel enrichment | `trigger/offer-tasks.ts` |
| Waitlist dead code | `components/WaitlistForm.tsx` |

### Route / surface inventory

**App routes:** `/`, `/login/*`, `/workspace`, `/workspace/[id]`, `/settings`, `/report/[id]`

**SEO:** `/compare`, 6 compare slugs, `/guides`, 6 guide slugs, `/terms`, `/privacy`

**Landing north star components:** `InteractivePersonaMap`, `UsOfferMap`, `lib/data.ts` personas

**Workspace implementation:** `components/workspace/WorkspaceDashboard.tsx` — checkbox priorities, table teaser, no map

### Documentation reading list (Task 1 — read ALL)

| Doc | Path |
|-----|------|
| PRD | `docs/implementation/PRD.md` |
| Master design | `docs/implementation/specs/2026-06-06-whats-my-offer-design.md` |
| Technical design | `docs/implementation/TECHNICAL_DESIGN.md` |
| Architecture | `docs/implementation/ARCHITECTURE.md` |
| Conventions | `docs/implementation/CONVENTIONS.md` |
| Enrichment | `docs/implementation/ENRICHMENT_DATA.md` |
| Trigger blueprint | `docs/implementation/TRIGGER_TASKS.ts` |
| Execution plan | `docs/implementation/plans/2026-06-06-whats-my-offer-plan.md` |
| Prior audit | `docs/implementation/IMPLEMENTATION_AUDIT_REPORT.md` |
| Status | `docs/STATUS.md` |
| Agent rules | `AGENTS.md` |
| Test strategy | `docs/implementation/TESTING_FRAMEWORK.md` |
| Schema | `docs/implementation/schema/supabase-schema-migration.sql` |

### Report template

Create `docs/audits/2026-06-07-prd-spec-gap-analysis.md`:

```markdown
# PRD & Vision Spec Gap Analysis

**Date:** 2026-06-07
**Method:** Doc ↔ code crosswalk
**Overall compliance estimate:** X%

## Executive summary

## Compliance scorecard
| PRD stage | Status (complete/partial/missing) | Evidence |

## Gap register
| ID | Severity | Category | Spec reference | Expected | Actual (code) | File evidence | Status |

## Field coverage matrix (PRD §5)
| Field group | Specified | In schema | In UI | In report |

## Enrichment coverage matrix (PRD §6)
| Category | Spec | Implemented | Provider | Notes |

## Trigger task coverage
| Task | In TRIGGER_TASKS.ts | In trigger/ | Status |

## UI/vision gaps (landing vs workspace vs PRD)
| Vision element | Landing | Workspace | PRD | Gap |

## SEO/content surface audit
| Page type | Count | Quality | Links to product |

## Test coverage gaps
| Behavior | Has test | Test file | Mocks away reality? |

## Doc drift register

## Prioritized implementation backlog
### P0 — Blockers
### P1 — Core product gaps
### P2 — Enrichment & AI depth
### P3 — Polish & SEO

## Dependencies graph (what blocks what)

## Appendix: inputs from Prompt 1 & 2 (if available)
```

Severity: `blocker` | `major` | `minor` | `doc-drift`

---

## Task 1: Read all documentation + build checklist

- [ ] Read every document in the reading list above
- [ ] Create report scaffold
- [ ] Extract a **master requirement checklist** — minimum 80 line items from PRD stages, field set, enrichment, negotiation, billing, deletion, AI policy
- [ ] Note STATUS.md claims vs your initial impression

Optional: if `docs/audits/2026-06-07-qa-acceptance-report.md` exists from Prompt 1, link blockers in appendix. Same for UX roadmap from Prompt 2.

**STOP.** Report checklist item count before Task 2.

---

## Task 2: Stage 1–4 compliance (Account → Teaser)

For each requirement in stages 1–4, grep/read implementation:

| Area | Key files to inspect |
|------|---------------------|
| Auth | `app/(app)/login/`, `lib/supabase/`, `app/auth/callback/` |
| Workspace CRUD | `app/(app)/workspace/`, `app/(app)/workspace/actions.ts` |
| Offers | `components/workspace/`, `lib/offers/field-schema.ts`, `lib/offers/field-values.ts` |
| Parse | `app/api/parse-offer/`, ephemeral policy in AGENTS.md |
| Teaser | `app/api/reports/generate/` or actions, `lib/reports/` |

Mark each checklist item: **complete** | **partial** | **missing** | **stub**

Add gaps to register with IDs `GAP-001+`.

**STOP.** Report stage 1–4 compliance % before Task 3.

---

## Task 3: Stage 5–8 compliance (Paywall → Deletion)

Inspect:

| Area | Key files |
|------|-----------|
| Stripe | `app/api/stripe/`, `lib/billing/` |
| Full report | `trigger/offer-tasks.ts`, `lib/reports/build-snapshot.ts` |
| Stale banner | `lib/reports/report-state.ts`, workspace dashboard |
| Negotiation | `app/api/negotiation/`, workspace UI |
| AI export | `app/api/exports/` |
| Account delete | `lib/account/delete-account.ts`, `app/api/account/delete/` |
| Completion | workspace actions, promote current job |

Re-verify **all gaps from IMPLEMENTATION_AUDIT_REPORT** — fixed or still open?

**STOP.** Report stage 5–8 compliance % before Task 4.

---

## Task 4: PRD §5 field coverage matrix

Read `lib/offers/field-schema.ts` and offer form UI in `WorkspaceDashboard.tsx`.

Build matrix:

- Every field group in PRD §5 (Compensation through Intangibles)
- Column: in DB schema? in field schema? rendered in UI? used in adjusted value math? in report snapshot?

Count: **X of Y fields** exposed to users.

**STOP.** Report field coverage % before Task 5.

---

## Task 5: PRD §6 enrichment + Trigger task crosswalk

Read:

- `lib/enrichment/production-provider.ts`
- `lib/enrichment/orchestrate.ts` (if exists)
- `trigger/` directory listing
- `docs/implementation/TRIGGER_TASKS.ts`

Build enrichment matrix (10 categories) and Trigger task matrix.

Flag: skipped categories, mocked providers, sequential vs parallel, missing cron tasks.

**STOP.** Report enrichment coverage before Task 6.

---

## Task 6: UI/vision gap — landing + SEO vs workspace vs PRD

Read (no edits):

- `components/LandingContent.tsx`, `InteractivePersonaMap.tsx`, `UsOfferMap.tsx`
- `components/workspace/WorkspaceDashboard.tsx`
- `lib/content/comparisons.ts`, `lib/content/guides.ts`
- Sample pages: `app/compare/[slug]/page.tsx`, `app/guides/[slug]/page.tsx`

Build **UI/vision gaps** table. Must include rows for:

| Vision element | Analysis |
|----------------|----------|
| USA map for offers/reports | Landing has map; workspace does not — spec silent or implied? |
| Priority-driven fit | PRD requires; workspace has checkboxes only |
| Hidden value callouts | PRD §4 stage 6; where in UI? |
| Risk flags | PRD §4 stage 6 |
| Leaving-on-the-table analysis | PRD §4 stage 6 |
| Negotiation leverage analysis | PRD §4 stage 7 |
| SEO → product funnel | Compare/guides CTAs → login → workspace |

Optional browser: screenshot landing map + workspace dashboard for appendix.

**STOP.** Report vision gap count before Task 7.

---

## Task 7: Test coverage honesty audit

Read `docs/implementation/TESTING_FRAMEWORK.md` and scan `tests/`.

For each **critical product behavior**, note if tested and whether tests mock away reality (per prior audit: delete-account test mocks admin client).

Minimum behaviors to assess:

- Adjusted value math
- Field unknown vs zero
- RLS / schema
- Stripe ledger
- Report runs
- Parse offer
- Entitlements
- Account deletion

Add **test coverage gaps** section.

**STOP.** Report before Task 8.

---

## Task 8: Prioritized backlog + final compliance score

Complete:

1. **Overall compliance estimate** (0–100%) with methodology
2. **Gap register** sorted by severity — every gap has doc cite + file:line evidence
3. **P0–P3 implementation backlog** — minimum 25 items, each with:
   - Gap ID reference
   - One-sentence fix description
   - Effort S/M/L
   - Dependency notes
4. **Dependencies graph** (text or mermaid) — e.g. map UI depends on offer geocoding
5. **Doc drift register** — docs claiming features tests don't prove
6. Appendix: summarize Prompt 1 QA blockers + Prompt 2 UX epics if files exist

Verify deliverable:

```bash
test -f docs/audits/2026-06-07-prd-spec-gap-analysis.md && wc -l docs/audits/2026-06-07-prd-spec-gap-analysis.md
```

Expected: ≥250 lines, ≥30 gap register entries.

## Definition of done

- [ ] All 8 tasks complete
- [ ] Every PRD stage scored
- [ ] Field + enrichment matrices complete
- [ ] Prior audit gaps re-verified
- [ ] Landing/workspace/SEO vision gaps documented
- [ ] Ranked P0–P3 backlog with ≥25 items
- [ ] Zero source code modified

# END COPY
