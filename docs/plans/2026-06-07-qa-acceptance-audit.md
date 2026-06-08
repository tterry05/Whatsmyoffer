# QA Acceptance Audit — External Prompt (Prompt 1 of 3)

> **For you (human):** Copy everything below the `---` line into a **fresh** session with your **implementation model** (default: DeepSeek).  
> **Saved by Cursor (planning model):** `docs/plans/2026-06-07-qa-acceptance-audit.md`  
> **Implementation model:** DeepSeek (or Gemini — see `.agents/skills/implementation-plans/model-calibration.md`)  
> **Phase:** Single session — audit only (no code changes, no new tests)  
> **Run order:** Prompt 1 → then Prompt 2 (UX) → then Prompt 3 (PRD spec gap)

---

# IMPLEMENTATION PROMPT — START COPY HERE

You are performing a **meticulous QA / acceptance audit** of the **What's My Offer** web application. You act as a senior QA engineer. Your job is to click, type, and verify **every user-touchable surface** — not to fix bugs or write code.

## Model & session rules

- **Implementation model:** DeepSeek (use your agent's file/terminal tools)
- **Work from:** repository root (`Whatsmyoffer/`)
- **Execute ONE task at a time.** Finish the task deliverable before starting the next.
- **After each task:** Report status (`DONE` | `DONE_WITH_CONCERNS` | `BLOCKED`) with routes tested and finding counts.
- **Do NOT fix bugs.** Do NOT commit code. Do NOT add Playwright tests.
- **If blocked:** Stop and describe what you need (e.g. dev server won't start, login fails).

## Tools

| Action | Tool (adapt to your runtime) |
|--------|------------------------------|
| Read files | `read_file` / file read |
| Run commands | terminal / `bash` / `run_shell_command` |
| Browser automation | terminal + `agent-browser` CLI |
| Rules | Follow skill bullets inline if no `activate_skill` |

Before any browser command, load agent-browser workflows:

```bash
agent-browser skills get core
agent-browser skills get dogfood
```

Install if missing: `npm i -g agent-browser && agent-browser install`

## Skills to activate at session start

1. `agent-browser` — browser QA, snapshots, screenshots
2. `systematic-debugging` — structured repro steps for bugs
3. `verification-before-completion` — do not claim a route "passes" without clicking it

## Goal

Produce a structured **QA acceptance audit report** at:

`docs/audits/2026-06-07-qa-acceptance-report.md`

Every finding must include: **ID**, **severity** (`blocker` | `major` | `minor` | `cosmetic`), **route**, **repro steps**, **expected**, **actual**, **screenshot path** (if applicable).

## Architecture (locked — audit scope only)

- **Environment:** Local dev server at `http://localhost:3000`
- **Test account:** `test@test.com` / `password`
- **Browser tool:** `agent-browser` (accessibility snapshots + element refs)
- **Output:** Markdown report only — no code changes

### IN SCOPE — test thoroughly

- Every public and authenticated route (see route inventory below)
- Every button, link, form field, validation message, empty state, loading state, error state
- Auth flows (login, logout, forgot password UI, reset password page render)
- Workspace CRUD: create workspace, add/edit/delete offers (manual entry), save priorities, generate **teaser** report
- Settings page, account deletion UI flow (stop before irreversible delete if no test account backup)
- Navigation, redirects, 404 behavior, auth guards
- Basic security smoke checks (see Task 7)
- SEO pages: compare hub, all compare slugs, guides hub, all guide slugs, terms, privacy

### OUT OF SCOPE — do NOT execute

| Excluded flow | Reason |
|---------------|--------|
| Stripe Checkout / Decision Pass purchase | Real payment — skip button presence and disabled/enabled state only |
| Paid **full report** Trigger.dev pipeline | Long-running + quota — verify UI/CTA exists, do not click "Generate full report" if it would consume quota or trigger live enrichment |
| Offer-letter **LLM parse** upload/paste | Heavy AI — verify upload UI exists; do not submit real documents |
| **Negotiation** AI draft generation | Heavy AI — verify section/button exists; do not generate |
| **AI export** generation | Heavy AI — verify section/button exists; do not generate |
| Marketing homepage redesign critique | That is Prompt 2 (UX) — only test that CTAs work |

### DO NOT MODIFY

- Any source files (read-only audit)
- `app/(marketing)/` demo map components (frozen marketing surface)
- `components/UsOfferMap.tsx`, `lib/data.ts`, `lib/map-data.ts`

## Embedded repo context

### Product summary

What's My Offer (WMO) is a US job-offer comparison desktop web app. Users create **workspaces**, add up to 6 offers (current job + 5 new), set priorities, run a free **teaser** ranking, then (after payment) full reports. Auth via Supabase.

### Complete route inventory

**Public / marketing**

| Route | File |
|-------|------|
| `/` | `app/page.tsx` → `components/LandingContent.tsx` |
| `/compare` | `app/compare/page.tsx` |
| `/compare/austin-vs-denver-salary` | `app/compare/[slug]/page.tsx` |
| `/compare/sf-vs-seattle-col-adjusted-pay` | same |
| `/compare/sf-vs-austin-salary` | same |
| `/compare/nyc-vs-austin-salary` | same |
| `/compare/nyc-vs-miami-tax-comparison` | same |
| `/compare/chicago-vs-nashville-relocation` | same |
| `/guides` | `app/guides/page.tsx` |
| `/guides/compare-job-offers` | `app/guides/[slug]/page.tsx` |
| `/guides/salary-vs-adjusted-value` | same |
| `/guides/negotiate-salary-competing-offer` | same |
| `/guides/remote-vs-office-offer-comparison` | same |
| `/guides/cost-of-living-salary-adjustment` | same |
| `/guides/evaluating-startup-equity-offers` | same |
| `/terms` | `app/terms/page.tsx` |
| `/privacy` | `app/privacy/page.tsx` |

**Auth**

| Route | File |
|-------|------|
| `/login` | `app/(app)/login/page.tsx` |
| `/login/forgot-password` | `app/(app)/login/forgot-password/page.tsx` |
| `/login/reset-password` | `app/(app)/login/reset-password/page.tsx` |
| `/auth/callback` | OAuth callback (indirect — test via Google button if configured) |

**Authenticated app**

| Route | File |
|-------|------|
| `/workspace` | `app/(app)/workspace/page.tsx` |
| `/workspace/[workspaceId]` | `app/(app)/workspace/[workspaceId]/page.tsx` → `components/workspace/WorkspaceDashboard.tsx` |
| `/settings` | `app/(app)/settings/page.tsx` |
| `/report/[reportRunId]` | `app/(app)/report/[reportRunId]/page.tsx` |

### Dev server startup

```bash
npm install --legacy-peer-deps
npm run dev
```

Expected: Next.js ready on `http://localhost:3000`

### Report template (create this file in Task 1)

Use this exact structure for `docs/audits/2026-06-07-qa-acceptance-report.md`:

```markdown
# QA Acceptance Audit Report

**Date:** 2026-06-07
**Auditor:** External agent QA session
**Environment:** local dev (localhost:3000)
**Account:** test@test.com

## Executive summary
- Routes tested: N / N
- Findings: X blockers, Y major, Z minor, W cosmetic

## Route coverage matrix
| Route | Visited | Interactive elements tested | Pass/Fail | Notes |

## Findings
### QA-001 [severity] Title
- **Route:**
- **Steps:**
- **Expected:**
- **Actual:**
- **Screenshot:**

## Security smoke checks

## Excluded flows (not tested)

## Recommendations (priority order)
```

---

## Task 1: Environment setup + report scaffold

**Files:**
- Create: `docs/audits/2026-06-07-qa-acceptance-report.md` (scaffold only)

- [ ] **Step 1:** Start dev server in background:

```bash
npm run dev
```

Expected: server listening on port 3000 within 60s.

- [ ] **Step 2:** Verify health:

```bash
curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/
```

Expected: `200`

- [ ] **Step 3:** Create `docs/audits/` if missing and write report scaffold with empty route matrix rows for **every route** listed above.

- [ ] **Step 4:** Login smoke test:

```bash
agent-browser open http://localhost:3000/login
agent-browser snapshot
```

Fill email `test@test.com`, password `password`, submit. Confirm redirect to `/workspace` or intended `next` param.

Expected: authenticated session; workspace page renders.

**STOP.** Report Task 1 status (login pass/fail) before Task 2.

---

## Task 2: Public routes — landing + legal

Test each route. For each: open URL → snapshot → click every link/button in viewport → scroll full page → repeat for below-fold CTAs.

| Route | Min checks |
|-------|------------|
| `/` | Navbar links, persona map interaction (click pins), all section CTAs route to `/login?next=/workspace`, FAQ accordion, footer links |
| `/terms` | Renders, back/nav links work |
| `/privacy` | Renders, back/nav links work |

Record console errors if agent-browser exposes them.

Append results to route matrix. Add findings with IDs `QA-001+`.

**STOP.** Report counts before Task 3.

---

## Task 3: SEO routes — compare + guides

For **each** compare slug and guide slug:

1. Open URL — expect HTTP 200, no blank page
2. Verify H1, meta-visible title, internal links (ContentHeader/ContentFooter)
3. Click primary CTA links
4. Screenshot any layout break on mobile width (resize if supported)

Compare slugs (all required):
- `austin-vs-denver-salary`
- `sf-vs-seattle-col-adjusted-pay`
- `sf-vs-austin-salary`
- `nyc-vs-austin-salary`
- `nyc-vs-miami-tax-comparison`
- `chicago-vs-nashville-relocation`

Guide slugs (all required):
- `compare-job-offers`
- `salary-vs-adjusted-value`
- `negotiate-salary-competing-offer`
- `remote-vs-office-offer-comparison`
- `cost-of-living-salary-adjustment`
- `evaluating-startup-equity-offers`

Hub pages: `/compare`, `/guides` — every card link must resolve.

**STOP.** Report counts before Task 4.

---

## Task 4: Auth routes (unauthenticated + validation)

While **logged out** (clear session or use fresh browser context):

| Route | Checks |
|-------|--------|
| `/login` | Empty submit shows validation; invalid creds show error; valid creds redirect; "Forgot password" link |
| `/login/forgot-password` | Empty/invalid email handling; submit UI feedback |
| `/login/reset-password` | Page renders without crash (may need hash params) |
| `/workspace` | Redirects to login with `next` param |
| `/settings` | Redirects to login |

While **logged in**:

| Route | Checks |
|-------|--------|
| `/login` | Redirects away or shows already logged in |
| Logout (if exposed in nav/settings) | Clears session, protected routes redirect |

**STOP.** Report counts before Task 5.

---

## Task 5: Workspace list + create flow

Authenticated as `test@test.com`.

| Check | Detail |
|-------|--------|
| `/workspace` | List renders; create form validation (empty name) |
| Create workspace | Submit valid name → appears in list → link opens detail |
| Open workspace | `/workspace/[id]` loads without 500 |

**STOP.** Report workspace ID used for Task 6.

---

## Task 6: Workspace dashboard — exhaustive interaction audit

On `/workspace/[workspaceId]`, test **every** interactive control in `WorkspaceDashboard.tsx` sections:

**Offers section**
- Add offer (manual form): required field validation, save, edit, delete, mark current job
- Field state badges (`known` / `unknown` / `needs_review`) display correctly
- Offer letter upload/paste UI: **visible only — do not submit to LLM**
- Reorder if UI exists

**Priorities section**
- Toggle each checkbox: compensation, location, growth, family, worklife
- Save priorities → reload page → persistence

**Teaser report section**
- With ≥1 offer: click **Generate teaser** → wait for completion → table renders ranks
- With 0 offers: button disabled

**Paywall / billing section**
- Decision Pass CTA present
- **Do NOT complete Stripe checkout**
- Note whether CTA is enabled/disabled based on entitlement

**Full report section**
- Verify UI, stale banner if applicable
- **Do NOT trigger paid full report generation**

**Negotiation section**
- Verify UI elements exist
- **Do NOT generate negotiation draft**

**AI export section**
- Verify UI elements exist
- **Do NOT generate export**

**Completion / delete workspace**
- Verify completion flow UI
- **Do NOT permanently delete** unless using a throwaway workspace created in Task 5

Screenshot each section. Log every broken button, missing loading state, or silent failure.

**STOP.** Report counts before Task 7.

---

## Task 7: Settings, report page, security smoke

**Settings (`/settings`)**
- Email display, password change form validation (do not change password unless test account is disposable)
- Delete account: verify confirmation UI exists — **abort before final delete** unless explicitly safe

**Report page (`/report/[reportRunId]`)**
- If teaser run exists from Task 6, open its report URL
- Verify render, back navigation, stale banner if inputs changed
- If no report exists, document as untested with reason

**Security smoke checks** (document pass/fail/inconclusive):

| Check | Method |
|-------|--------|
| Auth guard on `/workspace`, `/settings` | Unauthenticated fetch/curl → redirect or 401 |
| IDOR: workspace UUID of another user | Try random UUID `/workspace/00000000-0000-0000-0000-000000000001` → expect 404/not found |
| XSS reflection | Enter `<script>alert(1)</script>` in offer company name → verify escaped on render |
| Sensitive data in page source | View source on workspace — no service role keys, no raw JWT |
| HTTPS cookies | N/A on localhost — note for production |
| CSRF on server actions | Note Next.js server action origin check — inconclusive on localhost OK |

**STOP.** Report counts before Task 8.

---

## Task 8: Finalize report + executive summary

- [ ] Complete route coverage matrix — every route must have Pass/Fail/N/A with reason
- [ ] Deduplicate findings
- [ ] Sort findings: blockers first
- [ ] Write executive summary with totals
- [ ] Add **Recommendations** section (top 10 fixes by severity — no implementation)

Verify deliverable exists:

```bash
test -f docs/audits/2026-06-07-qa-acceptance-report.md && wc -l docs/audits/2026-06-07-qa-acceptance-report.md
```

Expected: file exists, ≥80 lines.

## Definition of done

- [ ] All 8 tasks completed
- [ ] Report at `docs/audits/2026-06-07-qa-acceptance-report.md`
- [ ] Every route in inventory visited OR marked N/A with reason
- [ ] Excluded flows listed and not executed
- [ ] Zero source code changes
- [ ] Screenshots saved under `docs/audits/screenshots/qa/` (create if needed)

# END COPY
