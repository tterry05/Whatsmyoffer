# Privacy UX & Trust Surfaces — External Implementation Prompt

> **For you (human):** Copy everything below the `---` line into a **fresh** session with your **implementation model** (DeepSeek).  
> **Saved by Cursor (planning model):** `docs/plans/2026-06-13-privacy-ux-trust.md`  
> **Superpowers index:** `docs/superpowers/plans/2026-06-13-privacy-ux-trust.md`  
> **Implementation model:** deepseek  
> **Phase:** single

---

# IMPLEMENTATION PROMPT — START COPY HERE

You are implementing **privacy UX & trust surfaces** in the **What's My Offer** codebase. Compensation-anxious users must see **what happens to their data at the moment they need reassurance** — not only on `/privacy`.

## Model & session rules

- **Implementation model:** DeepSeek
- **Work from:** repository root
- **Execute ONE task at a time.** Finish verification for the current task before starting the next.
- **After each task:** Report status (`DONE` | `DONE_WITH_CONCERNS` | `BLOCKED`) with files changed and command output.
- **Do NOT skip steps.** Do NOT batch tasks. Do NOT refactor unrelated code.
- **If blocked:** Stop and describe what you need. Do not guess.
- **Do not modify files outside the file map** unless you report `DONE_WITH_CONCERNS` with justification.

## Tools

| Intent | Typical tool |
|--------|----------------|
| Read files | `read_file` / file read |
| Create files | `write_file` / create |
| Edit files | `search_replace` / `edit` / patch |
| Run commands | `terminal` / `bash` / `run_command` |
| Search code | `grep` / codebase search |

## Rules to apply at session start

1. **Red → green → commit** for every behavior-change task.
2. Run verification commands and paste output before claiming pass.
3. **Honest copy:** We **do** store structured offer inputs; we **do not** store raw offer letters; we **do** send parse text to Gemini ephemerally; full reports call third-party enrichment APIs. Never imply anonymous workspace mode.
4. **Pre-launch:** No backward-compat shims — update copy freely.
5. Match existing Tailwind brand classes (`brand-gold`, `brand-muted`, `brand-teal`, `brand-rose`, `surface`).
6. Use `Link` from `next/link` for internal routes; `Shield` from `lucide-react` for trust iconography in app components.

## Goal

Surface privacy and data-handling reassurance at high-anxiety moments (sign-up, offer-letter paste, paid report, negotiation, completion) and align `/privacy` with actual product behavior (ephemeral parse + enrichment providers).

## Architecture (locked — do not redesign)

- **Single source of truth for copy:** `lib/copy/privacy.ts` — all user-facing privacy strings used by UI components.
- **Reusable components:** `components/privacy/PrivacyTrustStrip.tsx` (compact bullets + privacy link), `components/privacy/PrivacyNotice.tsx` (titled callout box for contextual warnings).
- **No new API routes.** UI + policy page only.
- **Tests:** Vitest + `@testing-library/react` for components; unit test for copy module exports.

## Tech stack

TypeScript, Next.js 16 App Router, React 19, Vitest 4, Tailwind CSS 4.

## Embedded repo context

### Product privacy commitments (from PRD §8 + CONVENTIONS)

| Behavior | User-facing truth |
|----------|-------------------|
| Structured offer fields | Stored in Postgres under user's account (RLS) |
| Raw offer letter / pasted text | **Not** persisted by WMO; sent to Gemini for parse, then discarded |
| Gemini provider | May retain per Google's policies — must disclose |
| Full paid reports | Live enrichment calls third-party APIs with city, state, employer, role context |
| AI export | Clipboard only; user pastes into external LLM themselves |
| Deletion | Per-offer delete, account wipe at `/settings`, link from workspace completion |
| Selling data | Never sold to employers, recruiters, or brokers |

### Current gaps (why this work exists)

- Parse textarea in `WorkspaceDashboard.tsx` has **zero** inline privacy copy.
- `/privacy` §4 only describes AI **export**, not offer-letter **parsing**.
- Login page has no trust strip or privacy link.
- App shell (`app/(app)/layout.tsx`) has no Privacy link or footer.
- Decision Pass / full report sections describe features, not data sent to providers.
- Negotiation and report pages lack embedded disclaimers (PRD §8).

### Key files that already exist

| File | Role |
|------|------|
| `components/workspace/WorkspaceDashboard.tsx` | Parse `<details>`, Decision Pass, negotiation, complete journey |
| `components/workspace/AuthPageShell.tsx` | Login/sign-up shell |
| `app/(app)/login/page.tsx` | Auth form |
| `app/(app)/layout.tsx` | App header nav |
| `app/(app)/settings/page.tsx` | Account deletion |
| `app/privacy/page.tsx` | Privacy policy (needs §4 split + enrichment) |
| `lib/data.ts` | FAQ item "Is my data stored or shared?" (already honest) |

### DO NOT MODIFY

- `components/InteractivePersonaMap.tsx`
- `lib/math/adjusted-value.ts`
- `lib/ai/provider.ts` (parse logic unchanged)
- `trigger/parse-offer-ephemeral.ts`
- Marketing demo map behavior

### File map for this feature

| Action | Path |
|--------|------|
| Create | `lib/copy/privacy.ts` |
| Create | `components/privacy/PrivacyTrustStrip.tsx` |
| Create | `components/privacy/PrivacyNotice.tsx` |
| Create | `tests/unit/copy/privacy.test.ts` |
| Create | `tests/unit/components/PrivacyTrustStrip.test.tsx` |
| Create | `tests/unit/components/PrivacyNotice.test.tsx` |
| Modify | `app/(app)/login/page.tsx` |
| Modify | `app/(app)/layout.tsx` |
| Modify | `components/workspace/WorkspaceDashboard.tsx` |
| Modify | `app/(app)/settings/page.tsx` |
| Modify | `app/privacy/page.tsx` |
| Modify | `app/(app)/report/[reportRunId]/page.tsx` |
| Modify | `docs/LAUNCH_CHECKLIST.md` |

## Verification commands (project standard)

```bash
npx vitest run tests/unit/copy/privacy.test.ts
npx vitest run tests/unit/components/PrivacyTrustStrip.test.tsx
npx vitest run tests/unit/components/PrivacyNotice.test.tsx
npm test
npm run lint
npm run build
```

---

## Task 1: Privacy copy module

**Files:**
- Create: `lib/copy/privacy.ts`
- Create: `tests/unit/copy/privacy.test.ts`

**Context:** Centralize strings so UI and future copy changes stay DRY.

- [ ] **Step 1: Write the failing test**

```typescript
// tests/unit/copy/privacy.test.ts
import { describe, expect, it } from "vitest";
import {
  PRIVACY_POLICY_PATH,
  PRIVACY_TRUST_BULLETS,
  PARSE_PRIVACY_NOTICE,
  ENRICHMENT_DATA_NOTICE,
  NEGOTIATION_PRIVACY_NOTICE,
  REPORT_PRIVACY_NOTICE,
  COMPLETION_DATA_NOTICE,
} from "@/lib/copy/privacy";

describe("privacy copy", () => {
  it("exports trust bullets for signup strip", () => {
    expect(PRIVACY_TRUST_BULLETS.length).toBeGreaterThanOrEqual(3);
    expect(PRIVACY_TRUST_BULLETS.join(" ")).toMatch(/never sold/i);
    expect(PRIVACY_TRUST_BULLETS.join(" ")).toMatch(/delete/i);
  });

  it("parse notice mentions ephemeral handling", () => {
    expect(PARSE_PRIVACY_NOTICE.body).toMatch(/do not store/i);
    expect(PARSE_PRIVACY_NOTICE.body).toMatch(/AI/i);
  });

  it("enrichment notice mentions third-party providers", () => {
    expect(ENRICHMENT_DATA_NOTICE).toMatch(/third-party/i);
    expect(ENRICHMENT_DATA_NOTICE).toMatch(/employer/i);
  });

  it("uses consistent privacy policy path", () => {
    expect(PRIVACY_POLICY_PATH).toBe("/privacy");
    expect(PARSE_PRIVACY_NOTICE.policyHref).toBe("/privacy");
  });

  it("negotiation and report notices exist", () => {
    expect(NEGOTIATION_PRIVACY_NOTICE.length).toBeGreaterThan(20);
    expect(REPORT_PRIVACY_NOTICE.length).toBeGreaterThan(20);
    expect(COMPLETION_DATA_NOTICE.length).toBeGreaterThan(20);
  });
});
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
npx vitest run tests/unit/copy/privacy.test.ts
```

Expected: FAIL — module `@/lib/copy/privacy` not found

- [ ] **Step 3: Write minimal implementation**

Create `lib/copy/privacy.ts`:

```typescript
export const PRIVACY_POLICY_PATH = "/privacy" as const;

export const PRIVACY_TRUST_BULLETS = [
  "Private to your account",
  "Never sold to employers or recruiters",
  "Delete anytime from settings",
] as const;

export const PARSE_PRIVACY_NOTICE = {
  title: "Your offer letter stays yours",
  body:
    "Pasted text is sent to our AI provider for extraction only. We do not store the raw letter — only the structured fields you review and save. Provider-side retention may apply per their terms.",
  policyHref: PRIVACY_POLICY_PATH,
  policyLabel: "Privacy policy",
} as const;

export const ENRICHMENT_DATA_NOTICE =
  "Full reports send city, state, employer name, and role context to third-party data providers (tax, cost of living, company signals). Results are cached for performance. Your compensation data is not sold or shared with employers.";

export const NEGOTIATION_PRIVACY_NOTICE =
  "Drafts are private to your account. Review before sending — generated text is decision support, not legal or HR advice.";

export const REPORT_PRIVACY_NOTICE =
  "This report is a private snapshot for your account. Figures are modeled estimates, not tax or financial advice.";

export const COMPLETION_DATA_NOTICE =
  "Finished your decision? You can permanently delete all workspaces, offers, and reports from settings.";

export const SETTINGS_DELETE_SUMMARY =
  "Permanently removes your account, workspaces, offers, reports, and Decision Pass history. Backups age out per infrastructure retention policy.";
```

- [ ] **Step 4: Run test — expect PASS**

```bash
npx vitest run tests/unit/copy/privacy.test.ts
```

Expected: PASS (0 failures)

- [ ] **Step 5: Commit**

```bash
git add lib/copy/privacy.ts tests/unit/copy/privacy.test.ts
git commit -m "feat(privacy): centralize user-facing privacy copy"
```

**STOP.** Report Task 1 status before continuing to Task 2.

---

## Task 2: Reusable privacy UI components

**Files:**
- Create: `components/privacy/PrivacyTrustStrip.tsx`
- Create: `components/privacy/PrivacyNotice.tsx`
- Create: `tests/unit/components/PrivacyTrustStrip.test.tsx`
- Create: `tests/unit/components/PrivacyNotice.test.tsx`

**Context:** Shared presentation for trust bullets and contextual callouts.

- [ ] **Step 1: Write failing tests**

```typescript
// tests/unit/components/PrivacyTrustStrip.test.tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PrivacyTrustStrip } from "@/components/privacy/PrivacyTrustStrip";

describe("PrivacyTrustStrip", () => {
  it("renders trust bullets and privacy link", () => {
    render(<PrivacyTrustStrip />);
    expect(screen.getByText(/Private to your account/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /privacy/i })).toHaveAttribute("href", "/privacy");
  });
});
```

```typescript
// tests/unit/components/PrivacyNotice.test.tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PrivacyNotice } from "@/components/privacy/PrivacyNotice";
import { PARSE_PRIVACY_NOTICE } from "@/lib/copy/privacy";

describe("PrivacyNotice", () => {
  it("renders title, body, and policy link", () => {
    render(
      <PrivacyNotice
        title={PARSE_PRIVACY_NOTICE.title}
        body={PARSE_PRIVACY_NOTICE.body}
        policyHref={PARSE_PRIVACY_NOTICE.policyHref}
        policyLabel={PARSE_PRIVACY_NOTICE.policyLabel}
      />
    );
    expect(screen.getByText(PARSE_PRIVACY_NOTICE.title)).toBeInTheDocument();
    expect(screen.getByText(/do not store/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: PARSE_PRIVACY_NOTICE.policyLabel })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run tests — expect FAIL**

```bash
npx vitest run tests/unit/components/PrivacyTrustStrip.test.tsx tests/unit/components/PrivacyNotice.test.tsx
```

Expected: FAIL — modules not found

- [ ] **Step 3: Write minimal implementation**

Create `components/privacy/PrivacyTrustStrip.tsx`:

```tsx
import Link from "next/link";
import { Shield } from "lucide-react";
import { PRIVACY_POLICY_PATH, PRIVACY_TRUST_BULLETS } from "@/lib/copy/privacy";

export function PrivacyTrustStrip() {
  return (
    <div
      className="rounded-xl border border-brand-teal/20 bg-brand-teal/5 px-4 py-3"
      data-testid="privacy-trust-strip"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-teal">
          <Shield className="size-3.5 shrink-0" aria-hidden />
          Your data
        </span>
        {PRIVACY_TRUST_BULLETS.map((bullet) => (
          <span key={bullet} className="text-xs text-brand-muted">
            · {bullet}
          </span>
        ))}
        <Link
          href={PRIVACY_POLICY_PATH}
          className="text-xs text-brand-teal underline-offset-2 hover:underline"
        >
          Privacy
        </Link>
      </div>
    </div>
  );
}
```

Create `components/privacy/PrivacyNotice.tsx`:

```tsx
import Link from "next/link";
import { Shield } from "lucide-react";

interface PrivacyNoticeProps {
  title: string;
  body: string;
  policyHref?: string;
  policyLabel?: string;
  className?: string;
}

export function PrivacyNotice({
  title,
  body,
  policyHref,
  policyLabel = "Privacy policy",
  className = "",
}: PrivacyNoticeProps) {
  return (
    <aside
      className={`rounded-xl border border-brand-teal/20 bg-brand-teal/5 p-3 text-sm ${className}`}
      data-testid="privacy-notice"
    >
      <div className="flex gap-2">
        <Shield className="mt-0.5 size-4 shrink-0 text-brand-teal" aria-hidden />
        <div className="space-y-1">
          <p className="font-medium text-brand-teal">{title}</p>
          <p className="text-brand-muted leading-6">{body}</p>
          {policyHref ? (
            <Link
              href={policyHref}
              className="inline-block text-xs text-brand-teal underline-offset-2 hover:underline"
            >
              {policyLabel}
            </Link>
          ) : null}
        </div>
      </div>
    </aside>
  );
}
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
npx vitest run tests/unit/components/PrivacyTrustStrip.test.tsx tests/unit/components/PrivacyNotice.test.tsx
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add components/privacy/PrivacyTrustStrip.tsx components/privacy/PrivacyNotice.tsx tests/unit/components/PrivacyTrustStrip.test.tsx tests/unit/components/PrivacyNotice.test.tsx
git commit -m "feat(privacy): add trust strip and notice components"
```

**STOP.** Report Task 2 status before Task 3.

---

## Task 3: Login trust strip

**Files:**
- Modify: `app/(app)/login/page.tsx`

**Context:** First account creation is peak anxiety; show trust bullets before credentials.

- [ ] **Step 1: Write failing test**

```typescript
// tests/unit/components/LoginPrivacy.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@supabase/ssr", () => ({
  createBrowserClient: () => ({
    auth: {
      signInWithPassword: vi.fn(),
      signInWithOAuth: vi.fn(),
    },
  }),
}));

vi.mock("@/lib/supabase/client-config", () => ({
  getBrowserSupabaseConfig: () => ({ url: "https://test.supabase.co", anonKey: "anon" }),
}));

vi.mock("./actions", () => ({
  signUpWithPasswordAction: vi.fn(),
}));

vi.mock("@/components/auth/HcaptchaWidget", () => ({
  HcaptchaWidget: () => null,
}));

import LoginPage from "@/app/(app)/login/page";

describe("LoginPage privacy", () => {
  it("shows privacy trust strip", async () => {
    render(<LoginPage />);
    expect(await screen.findByTestId("privacy-trust-strip")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
npx vitest run tests/unit/components/LoginPrivacy.test.tsx
```

Expected: FAIL — `privacy-trust-strip` not found

- [ ] **Step 3: Implement**

In `app/(app)/login/page.tsx`:

1. Add import: `import { PrivacyTrustStrip } from "@/components/privacy/PrivacyTrustStrip";`
2. Inside `LoginForm`, within `AuthPageShell` children, render `<PrivacyTrustStrip />` as the **first child** (before Google button).

```tsx
    <AuthPageShell
      title="Sign in to your workspace"
      subtitle="Compare offers, run reports, and negotiate from strength."
    >
      <PrivacyTrustStrip />
      <button
        type="button"
        onClick={handleGoogleSignIn}
        ...
```

- [ ] **Step 4: Run test — expect PASS**

```bash
npx vitest run tests/unit/components/LoginPrivacy.test.tsx
```

- [ ] **Step 5: Commit**

```bash
git add app/(app)/login/page.tsx tests/unit/components/LoginPrivacy.test.tsx
git commit -m "feat(privacy): show trust strip on login"
```

**STOP.** Report Task 3 status before Task 4.

---

## Task 4: Parse panel + paywall enrichment notices in workspace

**Files:**
- Modify: `components/workspace/WorkspaceDashboard.tsx`
- Create: `tests/unit/components/WorkspacePrivacy.test.tsx`

**Context:** Highest-anxiety moment is pasting offer letter text; second is paying for full report enrichment.

- [ ] **Step 1: Write failing test**

```typescript
// tests/unit/components/WorkspacePrivacy.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { PARSE_PRIVACY_NOTICE, ENRICHMENT_DATA_NOTICE } from "@/lib/copy/privacy";

// Minimal mock — only assert privacy surfaces render when showAddForm path is used.
// Import real component with heavy props mocked via vi.mock on actions/router.

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("@/app/(app)/workspace/actions", () => ({
  deleteOfferAction: vi.fn(),
  generateTeaserReportAction: vi.fn(),
  promoteAcceptedOfferAction: vi.fn(),
  reorderOfferAction: vi.fn(),
  saveCounterofferAction: vi.fn(),
  saveNegotiationScriptAction: vi.fn(),
  saveOfferAction: vi.fn(),
  savePriorityWeightsAction: vi.fn(),
  completeWorkspaceAction: vi.fn(),
  generateFullReportAction: vi.fn(),
  generateAiExportAction: vi.fn(),
  generateNegotiationScriptAction: vi.fn(),
  createCheckoutSessionAction: vi.fn(),
}));

import { WorkspaceDashboard } from "@/components/workspace/WorkspaceDashboard";

const baseProps = {
  workspace: {
    id: "ws-1",
    name: "Test",
    priorityWeights: { compensation: 1, location: 1, growth: 1, family: 1, worklife: 1 },
    inputVersion: 1,
    completedAt: null,
  },
  offers: [],
  offerMathById: {},
  entitlement: { active: false, reportsRemaining: 0, expiresAt: null },
  latestFullReportId: null,
  activeFullReport: null,
  latestTeaserSnapshot: null,
  latestNegotiation: null,
  latestNegotiationRunId: null,
  showStaleBanner: false,
};

describe("WorkspaceDashboard privacy", () => {
  it("shows parse privacy notice when add form is open", () => {
    render(<WorkspaceDashboard {...baseProps} />);
    expect(screen.getByText(PARSE_PRIVACY_NOTICE.title)).toBeInTheDocument();
  });

  it("shows enrichment data notice near full report", () => {
    render(<WorkspaceDashboard {...baseProps} />);
    expect(screen.getByText(ENRICHMENT_DATA_NOTICE)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
npx vitest run tests/unit/components/WorkspacePrivacy.test.tsx
```

- [ ] **Step 3: Implement**

In `components/workspace/WorkspaceDashboard.tsx`:

1. Add imports:

```typescript
import { PrivacyNotice } from "@/components/privacy/PrivacyNotice";
import {
  PARSE_PRIVACY_NOTICE,
  ENRICHMENT_DATA_NOTICE,
  NEGOTIATION_PRIVACY_NOTICE,
  COMPLETION_DATA_NOTICE,
} from "@/lib/copy/privacy";
```

2. Inside the parse `<details>` block, **immediately after** `<summary>`, before `<textarea>`:

```tsx
              <PrivacyNotice
                className="mt-3"
                title={PARSE_PRIVACY_NOTICE.title}
                body={PARSE_PRIVACY_NOTICE.body}
                policyHref={PARSE_PRIVACY_NOTICE.policyHref}
                policyLabel={PARSE_PRIVACY_NOTICE.policyLabel}
              />
```

3. In `<Section title="Full report">`, after the existing `<p className="mb-3 text-sm text-brand-muted">` paragraph, add:

```tsx
          <p className="mb-3 text-xs leading-6 text-brand-muted/90">{ENRICHMENT_DATA_NOTICE}</p>
```

4. In `<Section title="Negotiation">`, before the grid of selects, add:

```tsx
              <p className="mb-3 text-xs leading-6 text-brand-muted">{NEGOTIATION_PRIVACY_NOTICE}</p>
```

5. In `<Section title="Complete journey">`, replace the bare `Delete all my data` link block with:

```tsx
          <p className="mt-4 text-sm text-brand-muted">{COMPLETION_DATA_NOTICE}</p>
          <Link
            href="/settings"
            className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-brand-rose hover:underline"
          >
            Delete all my data →
          </Link>
```

- [ ] **Step 4: Run test — expect PASS**

```bash
npx vitest run tests/unit/components/WorkspacePrivacy.test.tsx
```

- [ ] **Step 5: Commit**

```bash
git add components/workspace/WorkspaceDashboard.tsx tests/unit/components/WorkspacePrivacy.test.tsx
git commit -m "feat(privacy): inline notices in workspace parse, report, negotiation"
```

**STOP.** Report Task 4 status before Task 5.

---

## Task 5: App shell privacy link

**Files:**
- Modify: `app/(app)/layout.tsx`
- Create: `tests/unit/app/AppLayoutPrivacy.test.tsx`

**Context:** Authenticated users need Privacy reachable without returning to marketing site.

- [ ] **Step 1: Write failing test**

```typescript
// tests/unit/app/AppLayoutPrivacy.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("@/components/workspace/AppSignOutButton", () => ({
  AppSignOutButton: () => <button type="button">Sign out</button>,
}));

import AppLayout from "@/app/(app)/layout";

describe("AppLayout", () => {
  it("includes Privacy nav link", () => {
    render(
      <AppLayout>
        <div>child</div>
      </AppLayout>
    );
    expect(screen.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/privacy");
  });
});
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
npx vitest run tests/unit/app/AppLayoutPrivacy.test.tsx
```

- [ ] **Step 3: Implement**

In `app/(app)/layout.tsx`, add after Settings link:

```tsx
            <Link
              href="/privacy"
              className="rounded-full px-3 py-1.5 text-xs font-medium text-brand-muted transition-colors hover:bg-white/5 hover:text-brand-text"
            >
              Privacy
            </Link>
```

- [ ] **Step 4: Run test — expect PASS**

```bash
npx vitest run tests/unit/app/AppLayoutPrivacy.test.tsx
```

- [ ] **Step 5: Commit**

```bash
git add app/(app)/layout.tsx tests/unit/app/AppLayoutPrivacy.test.tsx
git commit -m "feat(privacy): add Privacy link to app shell"
```

**STOP.** Report Task 5 status before Task 6.

---

## Task 6: Privacy policy alignment

**Files:**
- Modify: `app/privacy/page.tsx`
- Modify: `app/(app)/settings/page.tsx`

**Context:** Legal page must describe ephemeral parse, enrichment providers, and match UI copy. Settings should import delete summary from copy module.

- [ ] **Step 1: Manual content check (no automated test for prose)**

Read `app/privacy/page.tsx` and confirm §4 only covers AI export today.

- [ ] **Step 2: Update privacy policy**

In `app/privacy/page.tsx`:

1. **Rename/restructure section 4** to cover two subsections:

**§4 Offer letter parsing (AI)**

```tsx
              <h2 className="font-display text-2xl text-brand-text">4. Offer Letter Parsing</h2>
              <p>
                When you paste offer letter text, we send it to our configured AI provider (Google Gemini) solely to extract structured compensation fields. Our application does not persist the raw pasted text or uploaded files after parsing completes.
              </p>
              <p>
                Only structured values you review and confirm are saved to your workspace. AI providers may retain inputs temporarily under their own terms — see Google&apos;s Gemini API privacy documentation for details.
              </p>
```

**§5 AI export (your clipboard)**

Move existing §4 AI export content here (clipboard, user-controlled paste to ChatGPT/Claude/Gemini).

**§6 Data Storage, Retention & Deletion**

Renumber existing §5; add bullet:

```tsx
                <li><strong>Enrichment providers:</strong> Paid full reports may send city, state, employer name, and role context to third-party data APIs. We cache results; we do not sell your compensation figures.</li>
```

**§7 Contact Us** — renumber existing §6.

2. Update `Last updated:` to `June 13, 2026`.

In `app/(app)/settings/page.tsx`:

1. Import `SETTINGS_DELETE_SUMMARY` from `@/lib/copy/privacy`.
2. Replace hardcoded delete paragraph with `{SETTINGS_DELETE_SUMMARY}`.

- [ ] **Step 3: Verify build**

```bash
npm run build
```

Expected: build succeeds

- [ ] **Step 4: Commit**

```bash
git add app/privacy/page.tsx app/(app)/settings/page.tsx
git commit -m "docs(privacy): align policy with parse and enrichment behavior"
```

**STOP.** Report Task 6 status before Task 7.

---

## Task 7: Report page disclaimer

**Files:**
- Modify: `app/(app)/report/[reportRunId]/page.tsx`

**Context:** PRD requires disclaimers near report summaries.

- [ ] **Step 1: Implement**

In `app/(app)/report/[reportRunId]/page.tsx`:

1. Import `REPORT_PRIVACY_NOTICE` from `@/lib/copy/privacy`.
2. After the subtitle `<p className="mt-1 text-sm text-brand-muted">`, add:

```tsx
      <p className="mt-3 text-xs leading-6 text-brand-muted">{REPORT_PRIVACY_NOTICE}</p>
```

- [ ] **Step 2: Verify build**

```bash
npm run build
```

- [ ] **Step 3: Commit**

```bash
git add app/(app)/report/[reportRunId]/page.tsx
git commit -m "feat(privacy): add report page privacy disclaimer"
```

**STOP.** Report Task 7 status before Task 8.

---

## Task 8: Launch checklist + final verification

**Files:**
- Modify: `docs/LAUNCH_CHECKLIST.md`

- [ ] **Step 1: Add manual privacy smoke to §6**

After step 8 in E2E smoke, add:

```markdown
9. Privacy UX: login shows trust strip; parse panel shows ephemeral notice; app nav has Privacy link; `/privacy` describes offer parsing; settings delete copy visible
```

- [ ] **Step 2: Run full verification**

```bash
npm test
npm run lint
npm run build
```

Expected: all pass

- [ ] **Step 3: Commit**

```bash
git add docs/LAUNCH_CHECKLIST.md
git commit -m "docs: add privacy UX smoke to launch checklist"
```

---

## Final verification (after last task)

```bash
npm test
npm run lint
npm run build
```

Report full output summary.

## Definition of done

- [ ] `lib/copy/privacy.ts` is single source for all new privacy strings
- [ ] Login shows `PrivacyTrustStrip`
- [ ] Parse `<details>` shows `PrivacyNotice` before textarea
- [ ] Full report section discloses enrichment provider data flow
- [ ] Negotiation section has private-draft notice
- [ ] Complete journey surfaces deletion guidance
- [ ] App header includes Privacy link to `/privacy`
- [ ] `/privacy` documents ephemeral parse + Gemini + enrichment providers
- [ ] Report page shows disclaimer
- [ ] Settings uses shared delete summary copy
- [ ] All new tests pass; `npm run build` passes
- [ ] No changes outside file map

## Out of scope (do not implement)

- Cookie consent banner (no marketing analytics cookies in v1)
- Terms checkbox at signup (implicit acceptance remains)
- PDF file upload UI (paste-only today)
- Changing parse/enrichment backend behavior

# END COPY
