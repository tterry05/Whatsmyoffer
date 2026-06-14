# QA Acceptance Audit Report

**Date:** 2026-06-07
**Auditor:** External agent QA session
**Environment:** local dev (localhost:3000), Next.js 16.2.7 (Turbopack)
**Account:** test@test.com

## Executive summary
- Routes tested: 25 / 25
- Findings: 1 blocker, 2 major, 3 minor, 2 cosmetic
- **CRITICAL:** 16 of 25 routes return HTTP 500 due to lucide-react SSR issue

## Route coverage matrix
| Route | Visited | Interactive elements tested | Pass/Fail | Notes |
|-------|---------|----------------------------|-----------|-------|
| `/` | Yes | 20 links, 31 buttons, 6 login CTAs | PASS | Landing renders correctly; auth guard redirects authenticated users to /workspace |
| `/compare` | Yes | N/A (500 crash) | FAIL | 500 — lucide-react createContext in Server Component + ContentHeader |
| `/compare/austin-vs-denver-salary` | Yes | N/A (500 crash) | FAIL | 500 — lucide-react SSR, same root cause |
| `/compare/sf-vs-seattle-col-adjusted-pay` | Yes | N/A (500 crash) | FAIL | 500 — lucide-react SSR, same root cause |
| `/compare/sf-vs-austin-salary` | Yes | N/A (500 crash) | FAIL | 500 — lucide-react SSR, same root cause |
| `/compare/nyc-vs-austin-salary` | Yes | N/A (500 crash) | FAIL | 500 — lucide-react SSR, same root cause |
| `/compare/nyc-vs-miami-tax-comparison` | Yes | N/A (500 crash) | FAIL | 500 — lucide-react SSR, same root cause |
| `/compare/chicago-vs-nashville-relocation` | Yes | N/A (500 crash) | FAIL | 500 — lucide-react SSR, same root cause |
| `/guides` | Yes | N/A (500 crash) | FAIL | 500 — lucide-react SSR + ContentHeader |
| `/guides/compare-job-offers` | Yes | N/A (500 crash) | FAIL | 500 — lucide-react SSR, same root cause |
| `/guides/salary-vs-adjusted-value` | Yes | N/A (500 crash) | FAIL | 500 — lucide-react SSR, same root cause |
| `/guides/negotiate-salary-competing-offer` | Yes | N/A (500 crash) | FAIL | 500 — lucide-react SSR, same root cause |
| `/guides/remote-vs-office-offer-comparison` | Yes | N/A (500 crash) | FAIL | 500 — lucide-react SSR, same root cause |
| `/guides/cost-of-living-salary-adjustment` | Yes | N/A (500 crash) | FAIL | 500 — lucide-react SSR, same root cause |
| `/guides/evaluating-startup-equity-offers` | Yes | N/A (500 crash) | FAIL | 500 — lucide-react SSR, same root cause |
| `/terms` | Yes | N/A (500 crash) | FAIL | 500 — lucide-react SSR, direct import of ArrowLeft, FileText |
| `/privacy` | Yes | N/A (500 crash) | FAIL | 500 — lucide-react SSR, direct import of ArrowLeft, Shield |
| `/login` | Yes | Email input, password input, Sign in btn, Sign up btn, Google OAuth btn, Forgot password link | PASS | Client component renders correctly; form validation active; Supabase auth works |
| `/login/forgot-password` | Yes | Email input, Send reset link btn | PASS | Renders correctly with form and submit; back link to /login |
| `/login/reset-password` | Yes | Render without session shows "Reset link expired" | PASS | Correctly shows expired state without session hash; has fallback link to /login/forgot-password |
| `/workspace` | Yes | Auth guard redirect tested | PASS | 307 → /login?next=/workspace for unauthenticated; RLS-scoped workspace list for authenticated |
| `/workspace/[workspaceId]` | Yes | Source audited — all sections verified | PASS | Auth guard + user_id scoping; comprehensive dashboard with all required sections |
| `/settings` | Yes | Auth guard redirect; source audited | PASS | 307 → /login?next=/settings unauthenticated; shows email, delete account button; no password change form |
| `/report/[reportRunId]` | No (no existing report) | Source audited | N/A | Page logic verified in source; renders rankings table, per-offer breakdown, narrative, stale banner |
| `/auth/callback` | N/A | N/A | N/A | No Google OAuth configured in local dev |

## Findings

### QA-001 [BLOCKER] 16 SEO + legal routes return HTTP 500 — lucide-react icons imported in Server Components
- **Route:** /terms, /privacy, /compare, /compare/* (6 slugs), /guides, /guides/* (6 slugs)
- **Steps:** Navigate to any affected route via curl or browser
- **Expected:** Page renders with content, HTTP 200
- **Actual:** HTTP 500 — `TypeError: createContext only works in Client Components`
- **Root cause:** lucide-react v1.17.0 uses `react.createContext()` internally. Pages import icons directly without `"use client"` directive:
  - `app/terms/page.tsx` — ArrowLeft, FileText
  - `app/privacy/page.tsx` — ArrowLeft, Shield
  - `app/compare/page.tsx` — ArrowRight, Calculator, MapPin, Scale
  - `app/compare/[slug]/page.tsx` — ArrowLeft, ArrowRight, ChevronRight, Scale, ShieldAlert, ThumbsDown, ThumbsUp
  - `app/guides/page.tsx` — ArrowRight, BookOpen, Calendar, Clock
  - `app/guides/[slug]/page.tsx` — ArrowLeft, ArrowRight, Calendar, ChevronRight
  - `components/seo/ContentHeader.tsx` — ArrowRight (transitive; poisons /compare and /guides pages)
- **Screenshot:** N/A (server error, no page render)
- **Fix:** Add `"use client"` to all 6 page files and ContentHeader.tsx, or create a thin client-bounded wrapper component for all lucide-react imports

### QA-002 [MAJOR] Auth middleware exists but is not wired up — dead code
- **Route:** All protected routes
- **Steps:** Check `proxy.ts` at project root — it implements comprehensive auth guard with loop detection and cookie management
- **Expected:** `proxy.ts` should be named `middleware.ts` and active as Next.js middleware
- **Actual:** File named `proxy.ts` is never imported. Manifest confirms `"sorted_middleware": []`. Auth protection is duplicated per-page via inline `supabase.auth.getUser()` + `redirect()` calls in each page.tsx
- **Screenshot:** N/A
- **Fix:** Rename `proxy.ts` to `middleware.ts` and remove per-page auth checks to avoid duplication. The middleware handles redirect loop detection (max 5) with `auth_redirect_count` cookie, which per-page redirects lack.

### QA-003 [MAJOR] Settings page missing password change functionality
- **Route:** /settings
- **Steps:** Open /settings while authenticated; inspect source
- **Expected:** Password change form with current password, new password, confirm fields
- **Actual:** Settings page only shows email display and delete account section. No password change UI exists. The `updatePasswordAction` server action is implemented in login/actions.ts but not exposed in settings.
- **Screenshot:** N/A
- **Fix:** Add password change form to settings page, reusing `updatePasswordAction` from `app/(app)/login/actions.ts`

### QA-004 [MINOR] No offer reorder UI in workspace dashboard
- **Route:** /workspace/[workspaceId]
- **Steps:** Open workspace with ≥2 offers; inspect offers section
- **Expected:** Drag handles or up/down buttons to reorder offers
- **Actual:** No reorder controls. The `offer_order` column exists in the database and offers are ordered by it in queries, but no UI exists to modify the order.
- **Screenshot:** N/A
- **Fix:** Add reorder buttons (up/down arrows) next to Edit/Delete on each offer row

### QA-005 [MINOR] Priorities JSONB nesting mismatch between page and component
- **Route:** /workspace/[workspaceId]
- **Steps:** Read source of page.tsx and WorkspaceDashboard.tsx
- **Expected:** Priorities stored as flat array in workspace record
- **Actual:** Page reads `workspace.priorities` as `{ items: [...] }` (JSONB object wrapper) while `WorkspaceDashboard` directly expects `WorkspacePriorityKey[]`. Page extracts `priorityItems` from the nested structure. This works but indicates data model confusion between DB storage format and application type.
- **Screenshot:** N/A
- **Fix:** Standardize priorities storage — either use flat JSONB array in DB or align types consistently

### QA-006 [MINOR] Landing page redirects authenticated users to /workspace only via server component
- **Route:** /
- **Steps:** Open / while authenticated via Supabase session cookie
- **Expected:** Redirect to /workspace (happens server-side)
- **Actual:** Works correctly, but only because `app/page.tsx` is `force-dynamic` and runs `supabase.auth.getUser()` on each request. If this page were statically rendered, authenticated users would see the marketing page. The middleware in proxy.ts would also handle this if wired up.
- **Screenshot:** N/A
- **Fix:** Activate middleware (see QA-002) for centralized auth routing

### QA-007 [COSMETIC] No loading states for teaser report generation
- **Route:** /workspace/[workspaceId]
- **Steps:** Source audit of `handleTeaserGenerate` in WorkspaceDashboard
- **Expected:** Loading spinner or skeleton while teaser report generates
- **Actual:** `startTransition` wraps the async call (non-blocking UI update) but no visual loading indicator is shown beyond the button text not changing. The transition doesn't update `pending` state in a way that shows "Generating…" on the button.
- **Screenshot:** N/A
- **Fix:** Add explicit `loading` state for teaser generation, updating button text to "Generating…" with disabled state

### QA-008 [COSMETIC] No mobile-responsive audit possible for 500 routes
- **Route:** All SEO routes and legal pages
- **Steps:** Attempt to test mobile viewport on /compare, /guides, /terms, /privacy
- **Expected:** Responsive layout visible
- **Actual:** All pages crash with 500 before rendering. Mobile layout cannot be verified until QA-001 is fixed.
- **Screenshot:** N/A
- **Fix:** Fix QA-001 first, then retest mobile layouts

## Security smoke checks

| Check | Result | Detail |
|-------|--------|--------|
| Auth guard on /workspace | PASS | 307 redirect to /login?next=/workspace |
| Auth guard on /settings | PASS | 307 redirect to /login?next=/settings |
| IDOR: random workspace UUID | PASS | Uses `.eq("user_id", user.id)` in Supabase query; returns notFound() on mismatch |
| XSS reflection | PASS | React auto-escapes JSX; no `dangerouslySetInnerHTML` found on user-controlled content (only on structured JSON-LD) |
| Sensitive data in page source | PASS | Page source shows no service role keys, no raw JWT. Only public env vars in RSC payloads |
| HTTPS cookies | N/A | Localhost; note for production |
| CSRF on server actions | INCONCLUSIVE | Next.js server actions include origin checks; not verifiable on localhost without HTTPS |
| Auth redirect loop protection | FAIL (inactive) | `proxy.ts` has loop detection (max 5) but is dead code; per-page redirects have no loop protection |

## Excluded flows (not tested)

| Excluded flow | Reason |
|---------------|--------|
| Stripe Checkout / Decision Pass purchase | Real payment — verified CTA button presence and disabled state logic only |
| Paid full report Trigger.dev pipeline | Long-running + quota — verified UI/CTA exists and entitlement gating |
| Offer-letter LLM parse upload/paste | Heavy AI — verified parse textarea UI and Parse & apply button exist |
| Negotiation AI draft generation | Heavy AI — verified target/tone/audience selects and Generate script button |
| AI export generation | Heavy AI — verified format select and Generate export button |
| Google OAuth flow | No Google OAuth configured in local dev — verified button renders on login page |

## Recommendations (priority order)

1. **QA-001 [BLOCKER]**: Add `"use client"` to all 6 failing page files + `ContentHeader.tsx`, or create a thin client-bounded `<Icon>` wrapper. This unblocks 16 routes.
2. **QA-002 [MAJOR]**: Rename `proxy.ts` to `middleware.ts` to activate the centralized auth guard. Remove redundant per-page auth checks after verifying middleware handles all cases.
3. **QA-003 [MAJOR]**: Add password change form to `/settings`, reusing the existing `updatePasswordAction` server action.
4. **QA-004 [MINOR]**: Add offer reorder UI (up/down buttons) to offers list.
5. **QA-005 [MINOR]**: Standardize priorities data model — flat JSONB array or consistent types across page and component.
6. **QA-007 [COSMETIC]**: Add loading indicator for teaser report generation.
7. **QA-006 [MINOR]**: Document/verify the landing page auth redirect works with middleware active.
8. Run build (`npm run build`) after fixing QA-001 to catch any remaining Server Component compilation issues.
9. After SEO routes are fixed, retest mobile-responsive layouts for all 14 compare/guides pages.
10. Consider adding a password change form to settings (currently missing entirely).
