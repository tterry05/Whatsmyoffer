# Report Source Citations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Surface traceable data-source citations in teaser and full reports so users trust every claim, while the teaser still hides dollar depth per VISION §3.2.

**Architecture:** Central source catalog + pure `build-sourced-claims` builders feed snapshot generation; shared components render citations in workspace teaser and full report viewer. LLM narrative gets a machine-appended sources section.

**Tech Stack:** TypeScript, Next.js 16, React 19, Vitest, existing enrichment snapshot shape.

**Design spec (authority):** [`docs/superpowers/specs/2026-06-13-report-source-citations-design.md`](../specs/2026-06-13-report-source-citations-design.md)

**External handoff prompt (paste to DeepSeek):** [`docs/plans/2026-06-13-report-source-citations.md`](../../plans/2026-06-13-report-source-citations.md)

---

## File map

| Action | Path |
|--------|------|
| Create | `lib/sources/types.ts` |
| Create | `lib/sources/source-catalog.ts` |
| Create | `lib/reports/build-sourced-claims.ts` |
| Create | `components/report/SourceBadge.tsx` |
| Create | `components/report/SourcedBreakdownTable.tsx` |
| Create | `components/report/SourcesAppendix.tsx` |
| Create | `tests/unit/sources/source-catalog.test.ts` |
| Create | `tests/unit/reports/build-sourced-claims.test.ts` |
| Create | `tests/unit/teaser/teaser-source-policy.test.ts` |
| Modify | `lib/reports/build-snapshot.ts` |
| Modify | `lib/teaser/teaser-payload.ts` |
| Modify | `lib/enrichment/teaser-enrichment.ts` |
| Modify | `lib/ai/report-narrative.ts` |
| Modify | `trigger/offer-tasks.ts` (if narrative append happens in task) |
| Modify | `components/report/FullReportViewer.tsx` |
| Modify | `components/workspace/WorkspaceDashboard.tsx` |
| Modify | `tests/unit/reports/build-snapshot.test.ts` |
| Modify | `tests/unit/teaser/teaser-payload.test.ts` |

## DO NOT MODIFY

- `app/(marketing)/`
- `components/InteractivePersonaMap.tsx`
- `lib/math/adjusted-value.ts` (math unchanged; only cite its outputs)

---

## Task 1: Source types + catalog

Create `lib/sources/types.ts` and `lib/sources/source-catalog.ts` with `resolveSourceRef(providerId, overrides?)` and entries for all 20 registry ids plus `user-input`, `legacy-state-brackets`, `derived-wmo`.

Tests: every `ENRICHMENT_SOURCE_REGISTRY` id resolves; unknown id returns degraded fallback.

## Task 2: Sourced claims builder

Create `lib/reports/build-sourced-claims.ts` with:

- `buildAdjustedValueClaims(offer, breakdown, enrichmentMap)`
- `buildSignalClaims(offer, enrichmentMap)` 
- `buildRiskClaims(offer, enrichmentMap)`
- `buildSourcesAppendix(claimsByOfferId)`
- `toTeaserPublicClaims(claims)` — strips numeric fields

Tests: API Ninjas tax provider on enriched offer; legacy bracket id when no rate; teaser output has no `numericValue`.

## Task 3: Wire full report snapshot

Modify `buildFullReportSnapshot` to set `schemaVersion: 2`, attach `sourcedClaims` per offer, `sourcesAppendix`, `methodology` block. Keep v1 fields for compatibility.

Tests: extend `build-snapshot.test.ts`.

## Task 4: Wire teaser snapshot v3

Modify `teaser-payload.ts` to `schemaVersion: 3`, add `sourceCount`, `sourcesSummary`, `methodologyDisclaimer`, per-chip `source`. Update `getTeaserEnrichmentHighlights` to use `resolveSourceRef`.

Tests: update `teaser-payload.test.ts`; add `teaser-source-policy.test.ts`.

## Task 5: Report UI components

Create `SourceBadge`, `SourcedBreakdownTable`, `SourcesAppendix`. Update `FullReportViewer` to render breakdown + appendix when `sourcedClaims` present; graceful fallback for old snapshots.

## Task 6: Teaser UI

Update `WorkspaceDashboard` teaser panel: show source label on chips, sources summary footer. No numeric values added.

## Task 7: Narrative sources appendix

Append structured sources list server-side after Gemini narrative in report generation path (`trigger/offer-tasks.ts` or `report-narrative.ts`).

## Task 8: Verification gate

```bash
npx vitest run
npm run lint
npm run build
```

---

## Review handoff (for planning model)

After implementation agent completes, planning model reviews against spec § Review checklist and teaser paywall matrix.
