# Privacy UX & Trust Surfaces — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Surface honest privacy and data-handling copy at high-anxiety product moments (sign-up, offer-letter paste, paid reports, negotiation, completion) and align `/privacy` with actual backend behavior.

**Architecture:** Central copy module (`lib/copy/privacy.ts`) feeds reusable `PrivacyTrustStrip` and `PrivacyNotice` components; wire into login, workspace, app shell, settings, report page, and privacy policy. No API changes.

**Tech Stack:** TypeScript, Next.js 16, React 19, Vitest, Tailwind CSS 4.

**Source audit:** Prior UX review identified workspace trust ~5/10 vs landing ~8/10; parse flow and login had zero inline privacy copy; `/privacy` §4 omitted offer-letter parsing.

**External handoff prompt (paste to DeepSeek):** [`docs/plans/2026-06-13-privacy-ux-trust.md`](../../plans/2026-06-13-privacy-ux-trust.md)

---

## Scope summary

| # | Deliverable | Task |
|---|-------------|------|
| 1 | `lib/copy/privacy.ts` + unit tests | 1 |
| 2 | `PrivacyTrustStrip`, `PrivacyNotice` + tests | 2 |
| 3 | Login trust strip | 3 |
| 4 | Workspace: parse notice, enrichment disclosure, negotiation + completion copy | 4 |
| 5 | App shell Privacy nav link | 5 |
| 6 | `/privacy` restructure + settings copy import | 6 |
| 7 | Report page disclaimer | 7 |
| 8 | Launch checklist smoke + final gate | 8 |

**Total: 8 tasks**

---

## File map

| Action | Path |
|--------|------|
| Create | `lib/copy/privacy.ts` |
| Create | `components/privacy/PrivacyTrustStrip.tsx` |
| Create | `components/privacy/PrivacyNotice.tsx` |
| Create | `tests/unit/copy/privacy.test.ts` |
| Create | `tests/unit/components/PrivacyTrustStrip.test.tsx` |
| Create | `tests/unit/components/PrivacyNotice.test.tsx` |
| Create | `tests/unit/components/LoginPrivacy.test.tsx` |
| Create | `tests/unit/components/WorkspacePrivacy.test.tsx` |
| Create | `tests/unit/app/AppLayoutPrivacy.test.tsx` |
| Modify | `app/(app)/login/page.tsx` |
| Modify | `app/(app)/layout.tsx` |
| Modify | `components/workspace/WorkspaceDashboard.tsx` |
| Modify | `app/(app)/settings/page.tsx` |
| Modify | `app/privacy/page.tsx` |
| Modify | `app/(app)/report/[reportRunId]/page.tsx` |
| Modify | `docs/LAUNCH_CHECKLIST.md` |

## DO NOT MODIFY

- `components/InteractivePersonaMap.tsx`
- `lib/math/adjusted-value.ts`
- `lib/ai/provider.ts`, `trigger/parse-offer-ephemeral.ts`
- Marketing demo map components

---

## Task 1: Privacy copy module

Create `lib/copy/privacy.ts` with: `PRIVACY_TRUST_BULLETS`, `PARSE_PRIVACY_NOTICE`, `ENRICHMENT_DATA_NOTICE`, `NEGOTIATION_PRIVACY_NOTICE`, `REPORT_PRIVACY_NOTICE`, `COMPLETION_DATA_NOTICE`, `SETTINGS_DELETE_SUMMARY`, `PRIVACY_POLICY_PATH`.

Test: `tests/unit/copy/privacy.test.ts` — bullets mention never sold + delete; parse notice mentions no raw storage.

Commit: `feat(privacy): centralize user-facing privacy copy`

---

## Task 2: Reusable components

- `PrivacyTrustStrip` — Shield icon, bullets, Privacy link (`data-testid="privacy-trust-strip"`)
- `PrivacyNotice` — titled callout with optional policy link (`data-testid="privacy-notice"`)

Tests in `tests/unit/components/`.

Commit: `feat(privacy): add trust strip and notice components`

---

## Task 3: Login

Add `<PrivacyTrustStrip />` as first child inside `AuthPageShell` on `app/(app)/login/page.tsx`.

Test: `tests/unit/components/LoginPrivacy.test.tsx`

Commit: `feat(privacy): show trust strip on login`

---

## Task 4: Workspace surfaces

In `WorkspaceDashboard.tsx`:

1. `PrivacyNotice` inside parse `<details>` before textarea
2. `ENRICHMENT_DATA_NOTICE` in Full report section
3. `NEGOTIATION_PRIVACY_NOTICE` in Negotiation section
4. `COMPLETION_DATA_NOTICE` above delete link in Complete journey

Test: `tests/unit/components/WorkspacePrivacy.test.tsx`

Commit: `feat(privacy): inline notices in workspace parse, report, negotiation`

---

## Task 5: App shell

Add Privacy link (`href="/privacy"`) to `app/(app)/layout.tsx` nav between Settings and Sign out.

Test: `tests/unit/app/AppLayoutPrivacy.test.tsx`

Commit: `feat(privacy): add Privacy link to app shell`

---

## Task 6: Privacy policy + settings

Restructure `app/privacy/page.tsx`:

- §4 Offer letter parsing (Gemini, ephemeral)
- §5 AI export (clipboard — move existing §4 content)
- §6 Storage/retention (+ enrichment provider bullet)
- §7 Contact
- Last updated: June 13, 2026

Settings: use `SETTINGS_DELETE_SUMMARY` from copy module.

Commit: `docs(privacy): align policy with parse and enrichment behavior`

---

## Task 7: Report disclaimer

Add `REPORT_PRIVACY_NOTICE` below report page subtitle in `app/(app)/report/[reportRunId]/page.tsx`.

Commit: `feat(privacy): add report page privacy disclaimer`

---

## Task 8: Launch checklist + gate

Add privacy UX smoke step to `docs/LAUNCH_CHECKLIST.md` §6.

```bash
npm test && npm run lint && npm run build
```

Commit: `docs: add privacy UX smoke to launch checklist`

---

## Copy principles (locked)

- **Honest:** "Yes, we store structured offer inputs" — never imply anonymous mode
- **Specific:** Name ephemeral parse, Gemini provider retention, enrichment APIs
- **Actionable:** Always point to delete path (settings) and `/privacy`
- **Calm tone:** Reassuring, not legalese walls in product UI (detail lives on `/privacy`)

## Out of scope

- Cookie consent banner
- Signup terms checkbox
- PDF upload UI
- Backend parse/enrichment behavior changes

---

## Execution options

**1. External agent (recommended for isolated run):** Copy `docs/plans/2026-06-13-privacy-ux-trust.md` from `# IMPLEMENTATION PROMPT — START COPY HERE` through `# END COPY` into a fresh DeepSeek session.

**2. Subagent-driven (Cursor):** Dispatch one subagent per task using this file + the external prompt for full code snippets.
