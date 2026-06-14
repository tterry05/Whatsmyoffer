# Vision Alignment Gap Register

**Date:** 2026-06-13  
**Authority:** [`docs/VISION.md`](../VISION.md) (founder-approved)  
**Method:** Documentation rewrite + full codebase audit (schema, enrichment, workspace, reports, auth, teaser/paywall)

**Overall alignment estimate: ~55%** — core billing/auth/report pipeline exists; product soul (map-first, enrichment depth, field model, teaser paywall, single workspace) has major gaps.

---

## Severity legend

| Level | Meaning |
|-------|---------|
| **P0 Blocker** | Wrong product model or violates founder vision — fix before launch |
| **P1 Major** | Significant value gap users will feel |
| **P2 Minor** | Polish, doc drift, or edge cases |

---

## P0 Blockers

### GAP-001 — Multiple workspaces per user

| | |
|---|---|
| **Vision** | One user → one workspace (§3, §8 VISION.md) |
| **Actual** | Unlimited workspaces; list + create UI at `/workspace` |
| **Evidence** | No `unique(user_id)` on `workspaces` (`supabase/migrations/20260606181500_initial_schema.sql`); `createWorkspaceAction` in `app/(app)/workspace/actions.ts`; `app/(app)/workspace/page.tsx` lists all workspaces |
| **Fix** | Add `unique (user_id)` migration; auto-create/get-or-create single workspace; redirect `/workspace` → `/workspace/[id]`; remove multi-workspace list UI |

### GAP-002 — Walk Score still integrated

| | |
|---|---|
| **Vision** | Walk Score permanently excluded |
| **Actual** | `lib/enrichment/providers/walk-score.ts` called from `production-provider.ts` `fetchQualityOfLife` |
| **Evidence** | `WALK_SCORE_API_KEY` in `lib/env.ts`, `.env.example` |
| **Fix** | **Removed 2026-06-13** — provider deleted; QoL uses FBI/EPA/state composite path per enrichment rebuild spec. Verify tests pass. |

### GAP-003 — Teaser gives away full dollar value

| | |
|---|---|
| **Vision** | CheckMyVibe-style: trust without full value — no exact Adjusted Values / full gap analysis free |
| **Actual** | Teaser table shows rank, company, **full adjusted value** per offer + enrichment signal detail |
| **Evidence** | `generateTeaserReportAction` in `app/(app)/workspace/actions.ts`; `WorkspaceDashboard.tsx` teaser table (~lines 693–726) |
| **Fix** | Redesign teaser: show map rank order, relative labels ("leading", "+$X behind #1" blurred or hidden), signal category chips without numbers; paywall unlocks exact $ and narrative |

---

## P1 Major

### GAP-004 — JSONB-heavy field storage vs column-first model

| | |
|---|---|
| **Vision** | Most fields in typed columns; JSONB only for provenance/snapshots |
| **Actual** | Dual-write: core comp in columns + full blob in `field_values` JSONB; ~45% of logical fields JSONB-only |
| **Evidence** | `buildOfferFields` in `actions.ts`; `offers.field_values` JSONB; `CONVENTIONS.md` still centers JSONB schema |
| **Fix** | Schema migration: add columns for benefits, commute, work structure, housing intent, car cost, etc.; deprecate `field_values` for core data; keep metadata table or JSONB overlay for `needs_review` only |

### GAP-005 — Only 10 enrichment categories; many are seed fallbacks

| | |
|---|---|
| **Vision** | 15–20+ live sources; enrichment is the magic |
| **Actual** | 10 categories in `lib/enrichment/providers.ts`; benefits, QoL, healthcare, schools, local economy often hit `state-reference-data` seeds |
| **Evidence** | `lib/enrichment/production-provider.ts`; `lib/enrichment/seeds/state-reference-data.ts` |
| **Fix** | Execute enrichment rebuild spec (`docs/superpowers/specs/2026-06-07-enrichment-rebuild-design.md`): cron ingest FBI, EPA, CMS, NCES, BLS bulk; delete seed TS files |

### GAP-006 — LLM parse covers ~8 fields; no confirm gate

| | |
|---|---|
| **Vision** | Parse/infer aggressively; user confirms everything |
| **Actual** | `ParsedOfferJsonSchema` in `lib/ai/gemini.ts` has 8 fields; `confirmOfferField` only used in tests; parsed fields default `known` not `needs_review` |
| **Evidence** | `lib/offers/field-values.ts`; parse panel badges in `WorkspaceDashboard.tsx` |
| **Fix** | Expand parse schema + inference prompts (commute, housing, benefits); block save until `needs_review` fields confirmed; per-field confirm UI |

### GAP-007 — Map not primary / workspace UX below landing

| | |
|---|---|
| **Vision** | Map-first, 10× landing quality |
| **Actual** | Map in 8/12 grid beside sidebar; scroll-heavy stack below (priorities, teaser, paywall, forms) |
| **Evidence** | `WorkspaceDashboard.tsx` layout; compare to `InteractivePersonaMap.tsx` / `LandingContent.tsx` |
| **Fix** | Full-screen map default; slide-over panels for offer edit; landing-quality pin detail, signals, animations |

### GAP-008 — Full report UI under-renders paid snapshot

| | |
|---|---|
| **Vision** | Paid report shows signals, risk flags, hidden value, cross-offer analysis |
| **Actual** | `build-snapshot.ts` builds rich payload; report page shows ranking + basic cards + narrative only |
| **Evidence** | `app/(app)/report/[reportRunId]/page.tsx` (~lines 136–190) |
| **Fix** | Render full snapshot sections; map on report page; stale banner with rerun CTA |

### GAP-009 — Offer form exposes fraction of intended fields

| | |
|---|---|
| **Vision** | Deep capture including inferred commute, housing, car costs |
| **Actual** | `OfferForm.tsx` ~13 inputs; missing target bonus, housing intent, many benefits |
| **Evidence** | `components/workspace/OfferForm.tsx` vs PRD §5 field list |
| **Fix** | Multi-step offer wizard after column migration; LLM pre-fill + confirm |

---

## P2 Minor

### GAP-010 — Stale report: reorder doesn't bump `input_version`

| **Evidence** | `reorderOfferAction` in `actions.ts` — no version bump |
| **Fix** | Bump `workspaces.input_version` on reorder |

### GAP-011 — Report page stale banner without rerun CTA

| **Evidence** | `report/[reportRunId]/page.tsx` — `StaleBanner` without `onRerun` |
| **Fix** | Wire rerun to full report generation when entitled |

### GAP-012 — Schema/doc drift on pricing defaults

| **Evidence** | `initial_schema.sql` defaults `report_limit=5`, `amount_paid_cents=2900`; runtime uses `lib/billing/pricing.ts` (10, 1500) correctly |
| **Fix** | New migration to fix column defaults; align SQL comment |

### GAP-013 — Marketing hardcode `$34k` spread

| **Evidence** | `ReportUnlockSection.tsx`, `CTASection.tsx` |
| **Fix** | Replace with computed or qualified copy |

### GAP-014 — Internal doc contradictions (pre-2026-06-13)

| **Evidence** | ARCHITECTURE "frozen marketing", STATUS "Phase 4 done" vs seed fallbacks |
| **Fix** | **Addressed** — `VISION.md` + updated `STATUS.md` |

---

## What's aligned (no action needed)

| Area | Evidence |
|------|----------|
| Pricing $15 / 90d / 10 reports | `lib/billing/pricing.ts`, `stripe-ledger.ts` |
| Server-mediated CRUD + RLS | `actions.ts`, migrations RLS policies |
| Ephemeral parse API (auth required) | `app/api/parse-offer/route.ts` |
| Stripe webhook idempotency | `processed_stripe_events`, `stripe-ledger.ts` |
| Quota on success only | `consume-quota.ts`, `report_runs.quota_consumed_at` |
| Forgot password + change password | `login/forgot-password`, `settings/PasswordChangeForm.tsx` |
| Auth route protection | `proxy.ts` matcher |
| Stale detection logic | `lib/reports/report-state.ts` |
| Trigger.dev task suite | `trigger/` directory (8 tasks) |
| Landing not frozen (code) | `LandingContent.tsx` editable |

---

## Recommended fix order

1. **Single workspace** (GAP-001) — data model + routing
2. **Teaser paywall redesign** (GAP-003) — revenue-critical
3. **Remove seeds / wire cron enrichment** (GAP-005) — product magic
4. **Column migration for fields** (GAP-004) — enables deep capture
5. **Parse + confirm workflow** (GAP-006)
6. **Map-first workspace + report UI** (GAP-007, GAP-008)
7. **Polish** (GAP-010–013)

---

## Test baseline

169 tests passing at audit time (`npm test`). Gap fixes require new tests per TDD convention.
