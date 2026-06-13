# Security Review Report — What's My Offer

**Project:** What's My Offer (WMO)  
**Original scan date:** 2026-06-13  
**Second-opinion review:** 2026-06-13 (codebase verified against findings)  
**Implementation plan:** [`docs/superpowers/plans/2026-06-13-security-hardening.md`](../superpowers/plans/2026-06-13-security-hardening.md) — **complete implementation spec (30 tasks, no follow-up PRs)**  
**Implementation status:** Complete (2026-06-13)  
**Manual test checklist:** [`docs/audits/security-manual-test-checklist.md`](./security-manual-test-checklist.md)  
**Scope:** Entire codebase (TypeScript, SQL migrations, configs)  
**Frameworks:** Next.js 16, React 19, Supabase, Trigger.dev v3, Stripe, Gemini API  

---

## Second-opinion summary

I **agree with most of the original report** and recommend implementing the fixes below. A few items need correction:

| Original finding | Verdict |
|------------------|---------|
| Open redirect (`next` param) | **Agree — CRITICAL.** Real issue; also affects more files than the original report listed. |
| Email `emailRedirectTo` phishing | **Agree — HIGH**, with caveat: Supabase dashboard redirect allowlist is a partial mitigation; app-side validation is still required. |
| Report quota TOCTOU race | **Disagree — false alarm.** `reserve_full_report_run` already uses `SELECT … FOR UPDATE` in repo migrations. Downgrade to verified safe. |
| Missing security headers | **Agree — HIGH.** |
| API routes missing CSRF | **Agree — HIGH** for destructive/paid endpoints; **MEDIUM** for others. SameSite=Lax is partial protection only. |
| `dangerouslySetInnerHTML` latent XSS | **Agree — MEDIUM** (guides/comparisons only; JSON-LD via `safeJsonLd()` is fine). |
| Auth redirect loop cookie | **Agree — LOW** (not MEDIUM). Cookie already has `maxAge: 10`; impact is limited. |
| API keys in query strings | **Agree — LOW/MEDIUM** (server-side only; some APIs require query auth). |
| Weak Supabase password config | **Agree — MEDIUM** for `config.toml`; also verify hosted Supabase Auth settings at launch. |
| No CAPTCHA | **Agree — MEDIUM** (pre-launch hardening). |
| Error message leakage | **Agree — LOW.** |
| Missing API rate limits | **Agree — LOW.** |
| `NEXT_PUBLIC_` service role guard | **Agree — LOW** (preventive). |
| Dev DB network restrictions | **Agree — INFO** (production ops checklist). |
| INFO positives (RLS, Stripe webhook, anon key) | **Agree — verified.** |

**Dependency audit:** No disagreements — current versions look fine.  
**Secrets scan:** No disagreements — no hardcoded credentials found.

---

## Implementation backlog (agreed fixes)

Use this section as the handoff list for the implementation agent. **Nothing below has been applied yet.**

### Priority 0 — CRITICAL

#### 1. Sanitize `next` redirect parameter everywhere

**Problem:** `startsWith("/")` is insufficient. Client-side `router.push(next)` with `next=//evil.com` is a protocol-relative open redirect. Server-side `${origin}${next}` is weaker than it looks and should not be the only guard.

**Affected files:**
- `app/auth/callback/route.ts` — server redirect after OAuth/email confirm
- `app/(app)/login/page.tsx` — `router.push(next)` after password login; `next` in sign-up/OAuth `redirectTo`
- `proxy.ts` — sets `redirectUrl.pathname` from `next` when authenticated user hits `/login`

**Recommended fix:** Add a shared helper (e.g. `lib/auth/safe-redirect.ts`) and use it in all three places:

```ts
const DEFAULT_REDIRECT = "/workspace";

/** Allow only same-site relative paths. Rejects protocol-relative, backslash, and userinfo tricks. */
export function sanitizeRedirectPath(
  raw: string | null | undefined,
  fallback = DEFAULT_REDIRECT
): string {
  const candidate = raw?.trim();
  if (!candidate) return fallback;

  if (
    !candidate.startsWith("/") ||
    candidate.startsWith("//") ||
    candidate.includes("\\") ||
    candidate.includes("@")
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(candidate, "https://redirect-validator.invalid");
    if (parsed.origin !== "https://redirect-validator.invalid") return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
```

For **full URLs** passed to Supabase (`emailRedirectTo`, OAuth `redirectTo`), add `sanitizeRedirectUrl()` that parses with `new URL()` and checks host against an allowlist derived from `NEXT_PUBLIC_SITE_URL` plus localhost dev hosts (`localhost:3000`, `127.0.0.1:3000`). Reject anything else.

**Tests:** Add unit tests in `tests/unit/auth/safe-redirect.test.ts` covering `//evil.com`, `/\\evil.com`, `/@evil.com`, `https://evil.com`, valid `/workspace`, `/report/abc?tab=1`.

---

### Priority 1 — HIGH

#### 2. Validate `emailRedirectTo` in sign-up server action

**File:** `app/(app)/login/actions.ts`

Validate `emailRedirectTo` in `signUpWithPasswordAction` before calling `supabase.auth.signUp`. Use the shared `sanitizeRedirectUrl()` helper; return `{ ok: false, error: "Invalid redirect URL" }` on failure.

Also validate the constructed OAuth/sign-up URLs on the client only as UX; **server action is the enforcement point**.

#### 3. Add security headers

**File:** `next.config.ts`

Add headers via `async headers()`:

```ts
{ key: "X-Frame-Options", value: "DENY" },
{ key: "X-Content-Type-Options", value: "nosniff" },
{ key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
{ key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
```

Add **HSTS only in production** (check `process.env.NODE_ENV === "production"`) to avoid pinning localhost during dev:

```ts
{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
```

**Follow-up (included in implementation plan — Task 17–18):** Content-Security-Policy with Report-Only → enforce workflow after Stripe/Supabase compatibility testing.

#### 4. CSRF protection for state-changing API routes

**Affected routes:**
- `app/api/account/delete/route.ts` — **highest priority** (destructive)
- `app/api/reports/generate/route.ts` — paid feature
- `app/api/stripe/checkout/route.ts`
- `app/api/parse-offer/route.ts` — expensive (Gemini)
- `app/api/negotiation/generate/route.ts`
- `app/api/exports/generate/route.ts`

**Recommended fix (pick one approach):**
1. **Preferred:** Migrate to Next.js Server Actions (built-in Origin header check), or
2. Require `Content-Type: application/json` **and** verify `Origin`/`Referer` matches `NEXT_PUBLIC_SITE_URL`, or
3. Issue a CSRF token (cookie + header double-submit).

At minimum before launch: protect `POST /api/account/delete` and `POST /api/reports/generate`.

Also confirm Supabase session cookie uses `SameSite=Lax` or `Strict` in hosted dashboard (Lax alone does not block top-level form POST CSRF).

---

### Priority 2 — MEDIUM

#### 5. Harden auth redirect loop cookie

**File:** `proxy.ts`

When setting `auth_redirect_count`, add cookie flags:

```ts
redirectResponse.cookies.set("auth_redirect_count", String(redirectCount), {
  maxAge: 10,
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
});
```

Optional: rate-limit `/login` at edge (Vercel) if redirect abuse appears in logs.

#### 6. Supabase password policy (local + hosted)

**File:** `supabase/config.toml`

```toml
minimum_password_length = 8
password_requirements = "lower_upper_letters_digits_symbols"
```

**Also:** Mirror these settings in **hosted Supabase Dashboard → Authentication → Providers → Email** before launch. App-side `validatePassword()` in `lib/auth/password-policy.ts` already enforces 8+ chars; server config must match so direct Auth API calls cannot bypass.

#### 7. Enable CAPTCHA before launch

**File:** `supabase/config.toml` + hosted dashboard

```toml
[auth.captcha]
enabled = true
provider = "hcaptcha"  # or turnstile
secret = "env(HCAPTCHA_SECRET)"
```

Add `HCAPTCHA_SECRET` to env docs and Vercel/Trigger secrets.

#### 8. Defense-in-depth for guide/comparison HTML

**Files:** `app/guides/[slug]/page.tsx`, `app/compare/[slug]/page.tsx`

`section.content` comes from static TS (`lib/content/guides.ts`, `lib/content/comparisons.ts`) — **not exploitable today**.

Recommended:
- Add build-time or render-time sanitization (e.g. `isomorphic-dompurify`) before `dangerouslySetInnerHTML`
- Add ESLint rule / code review note to flag new `dangerouslySetInnerHTML` usage

**No change needed** for JSON-LD paths using `safeJsonLd()` in `lib/seo.ts`.

#### 9. API key logging hygiene

**Files:** `lib/enrichment/providers/google-maps.ts`, `lib/enrichment/finnhub.ts`, `lib/enrichment/sources/epa-airnow.ts`, `lib/enrichment/sources/fbi-crime.ts`

Where APIs support header auth, prefer headers over query params. Where query auth is required, document in `docs/SETUP_GUIDE.md` that log pipelines must strip query strings. No code change required for Finnhub/EPA/FBI if their APIs mandate query auth.

---

### Priority 3 — LOW / INFO

#### 10. Generic client error messages

Return generic messages to clients; log details server-side with existing `requestId` / structured logger. Focus on:
- `app/api/stripe/webhook/route.ts`
- `app/api/reports/generate/route.ts`
- `app/(app)/workspace/actions.ts` (DB `error.message` passthrough)

#### 11. API rate limiting

Add edge or middleware rate limits for:
- `POST /api/parse-offer`
- `POST /api/reports/generate`
- `POST /api/account/delete`

#### 12. Prevent accidental `NEXT_PUBLIC_` service role exposure

Document in `docs/implementation/ENV_VARS.md` that `SUPABASE_SERVICE_ROLE_KEY` must never use `NEXT_PUBLIC_` prefix. Optional: CI grep check for `NEXT_PUBLIC_.*SERVICE_ROLE`.

#### 13. Production Supabase network restrictions

Ops checklist (not code): restrict hosted Postgres to Vercel IP ranges + dev IPs in Supabase dashboard.

#### 14. CI dependency scanning

Add Dependabot or `npm audit` in GitHub Actions (mentioned in original next steps).

---

## Verified safe — no action required

### Report quota TOCTOU (original HIGH — retracted)

The original report said the `reserve_full_report_run` RPC "cannot be fully verified." **It can be.** Migration `supabase/migrations/20260607000000_report_quota_rpc.sql` implements:

```sql
select * into v_pass
from public.decision_passes
where id = p_decision_pass_id
  and user_id = p_user_id
for update;
```

Quota check includes in-flight runs (`queued`/`running`). `consume_full_report_quota` also uses `FOR UPDATE`. **No race-condition fix needed** unless this migration is not applied in the target environment — confirm with `supabase db reset` / migration status at deploy.

Optional hardening (not required): idempotency key on `workspaceId + inputVersion` to prevent duplicate report triggers from double-clicks.

---

## Verified positives (keep as-is)

- **`NEXT_PUBLIC_SUPABASE_ANON_KEY`** — correct public client key; service role isolated in `createAdminClient()`.
- **Stripe webhook** — `constructEvent()` + `processed_stripe_events` idempotency.
- **RLS** — user tables scoped by `auth.uid()`; sensitive tables service-role only.
- **No vulnerable dependencies** at scan time.
- **No hardcoded secrets** in source; env via `lib/env.ts`.

---

## Additional findings (not in original report)

| Severity | Finding | Fix |
|----------|---------|-----|
| HIGH | `app/(app)/login/page.tsx` line 69: `router.push(next)` without validation — exploitable open redirect | Same `sanitizeRedirectPath()` as P0 |
| HIGH | `proxy.ts` lines 69–70: authenticated `/login?next=` sets pathname from raw query | Same `sanitizeRedirectPath()` as P0 |
| MEDIUM | Google OAuth `redirectTo` in `handleGoogleSignIn` embeds unvalidated `next` | Build URL with `sanitizeRedirectPath()` before encoding |
| INFO | Domain inconsistency in original patches (`whatsmyoffer.app` vs `whatsmyoffer.com` in SETUP_GUIDE) | Derive allowlist from `NEXT_PUBLIC_SITE_URL` env, not hardcoded host strings |

---

## Suggested implementation order

1. `lib/auth/safe-redirect.ts` + unit tests
2. Wire sanitizer into `auth/callback`, `login/page.tsx`, `proxy.ts`, `login/actions.ts`
3. Security headers in `next.config.ts`
4. CSRF on `account/delete` and `reports/generate` (minimum)
5. `supabase/config.toml` password + CAPTCHA; mirror in hosted dashboard
6. Cookie flags in `proxy.ts`
7. Remaining LOW/INFO items, CSP (Tasks 17–18), and manual DAST checklist (Task 29) — all in [`docs/superpowers/plans/2026-06-13-security-hardening.md`](../superpowers/plans/2026-06-13-security-hardening.md)

---

## Original detailed findings

The sections below preserve the original scanner output for reference. **Prefer the Implementation backlog above** for what to fix — it reflects verified status and corrected severities.

<details>
<summary>Original findings (2026-06-13 scanner)</summary>

### Findings summary (original counts)

| Severity | Count |
|----------|-------|
| CRITICAL | 1 |
| HIGH | 4 |
| MEDIUM | 5 |
| LOW | 4 |
| INFO | 3 |

### CRITICAL — Open redirect in auth callback

Location: `app/auth/callback/route.ts`. `startsWith("/")` only — see Implementation backlog #1 for full fix.

### HIGH — Email redirectTo phishing

Location: `app/(app)/login/page.tsx`, `app/(app)/login/actions.ts`. See backlog #2.

### HIGH — Report quota TOCTOU

**Retracted** — see Verified safe section.

### HIGH — Missing security headers

See backlog #3.

### HIGH — API routes missing CSRF

See backlog #4.

### MEDIUM — dangerouslySetInnerHTML latent risk

See backlog #8.

### MEDIUM — Auth redirect loop cookie

See backlog #5 (severity lowered to LOW).

### MEDIUM — API keys in URL query params

See backlog #9.

### MEDIUM — Weak password validation in config.toml

See backlog #6.

### MEDIUM — No CAPTCHA

See backlog #7.

### LOW — Error messages leak internals

See backlog #10.

### LOW — Missing rate limiting

See backlog #11.

### LOW — Client Supabase config exposure

See backlog #12.

### LOW — DB network restrictions (dev config)

See backlog #13.

### Original patch proposals

Patches 1–4 from the original report (auth callback, login actions, next.config headers, config.toml passwords) remain directionally correct but should use the **shared redirect helper** and **env-driven host allowlist** instead of hardcoded `whatsmyoffer.app`.

</details>

---

*Static analysis only. Pair with dynamic testing (DAST) and manual auth-flow smoke tests before launch. See `docs/LAUNCH_CHECKLIST.md`.*
