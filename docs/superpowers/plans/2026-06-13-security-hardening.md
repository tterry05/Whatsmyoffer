# Security Hardening — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement **100% of agreed security findings** from [`docs/audits/security-review-2026-06-13.md`](../../audits/security-review-2026-06-13.md) in this single plan — **no follow-up PRs, no deferred items**.

**Architecture:** Centralize redirect validation (`lib/auth/safe-redirect.ts`), CSRF (`lib/security/verify-request-origin.ts`), rate limits (`lib/security/rate-limit.ts`), CSP (`lib/security/content-security-policy.ts`), and error sanitization (`lib/errors/sanitize-server-error.ts`). Wire into auth, API routes, proxy, `next.config.ts`, Supabase config, CI, and ops docs. TDD for all new helpers.

**Tech Stack:** Next.js 16 App Router, React 19, Supabase Auth, Vitest 4, `isomorphic-dompurify`, `@hcaptcha/react-hcaptcha` (new deps)

**Source audit:** [`docs/audits/security-review-2026-06-13.md`](../../audits/security-review-2026-06-13.md)

**Complete scope (all 29 tasks):**

| # | Item | Task |
|---|------|------|
| 1 | Open redirect (CRITICAL) | 1–5 |
| 2 | Email redirectTo phishing (HIGH) | 1–5 |
| 3 | Security headers (HIGH) | 6 |
| 4 | Content-Security-Policy (HIGH) | 17–18 |
| 5 | API CSRF (HIGH) | 7–8 |
| 6 | Report quota TOCTOU verify + idempotency (optional hardening) | 20–21 |
| 7 | Auth redirect cookie hardening (LOW) | 5 |
| 8 | Login path rate limit (MEDIUM) | 22 |
| 9 | Supabase password policy (MEDIUM) | 9 |
| 10 | CAPTCHA server + client (MEDIUM) | 9–10, **10b**, 23 |
| 11 | Guide HTML sanitization + ESLint (MEDIUM) | 11 |
| 12 | API key URL logging hygiene (MEDIUM) | 12, 24 |
| 13 | Generic client errors (LOW) | 13, 25 |
| 14 | API rate limits — all routes (LOW) | 14–15, 22 |
| 15 | `NEXT_PUBLIC_` service role guard (LOW) | 10, 16 |
| 16 | Dependabot + `npm audit` CI (INFO) | 16 |
| 17 | Production DB network restrictions (INFO) | 27 |
| 18 | Hosted Supabase dashboard ops (INFO) | 10, 27 |
| 19 | Security regression tests | 28 |
| 20 | DAST / pen-test checklist | 29 |
| 21 | Final verification + audit doc update | 30 |

**Total: 31 tasks** (Tasks 1–30 + Task 10b; Phase 19 Task 30 is final gate).

**Quota RPC note:** Migration `supabase/migrations/20260607000000_report_quota_rpc.sql` already uses `FOR UPDATE`. Task 20 verifies it is applied; Task 21 adds client-side idempotency against double-clicks (optional hardening, still in this plan).

---

## File map

| File | Responsibility |
|------|----------------|
| `lib/auth/safe-redirect.ts` | `sanitizeRedirectPath`, `sanitizeRedirectUrl`, `buildAuthCallbackUrl` |
| `lib/security/verify-request-origin.ts` | JSON + Origin/Referer check for API routes |
| `lib/security/rate-limit.ts` | In-memory per-user rate limiting |
| `lib/content/sanitize-html.ts` | DOMPurify wrapper for static guide HTML |
| `lib/errors/sanitize-server-error.ts` | Log detail server-side, return generic client message |
| `tests/unit/auth/safe-redirect.test.ts` | Redirect validation tests |
| `tests/unit/security/verify-request-origin.test.ts` | CSRF helper tests |
| `tests/unit/security/rate-limit.test.ts` | Rate limit tests |
| `app/auth/callback/route.ts` | Use `sanitizeRedirectPath` |
| `app/(app)/login/page.tsx` | Use `sanitizeRedirectPath` + `buildAuthCallbackUrl` |
| `app/(app)/login/actions.ts` | Validate `emailRedirectTo` with `sanitizeRedirectUrl` |
| `proxy.ts` | Sanitize `next` + hardened cookie flags |
| `next.config.ts` | Security headers |
| `app/api/*/route.ts` (6 routes) | Origin check + rate limits where noted |
| `supabase/config.toml` | Password policy + CAPTCHA block |
| `eslint.config.mjs` | Flag new `dangerouslySetInnerHTML` |
| `docs/implementation/ENV_VARS.md` | HCAPTCHA + service-role guard |
| `docs/LAUNCH_CHECKLIST.md` | Security verification section |
| `lib/security/content-security-policy.ts` | CSP directive builder |
| `lib/security/csp-nonce.ts` | Optional nonce helper if needed for inline JSON-LD |
| `components/auth/HcaptchaWidget.tsx` | hCaptcha client widget for login/sign-up |
| `scripts/check-security-env.sh` | CI grep: no `NEXT_PUBLIC_*SERVICE_ROLE*` |
| `.github/workflows/security-audit.yml` | Weekly + PR `npm audit` |
| `.github/dependabot.yml` | Dependency scanning |

---

## Phase 1 — Safe redirect utility (CRITICAL)

### Task 1: Create `lib/auth/safe-redirect.ts` with tests

**Files:**
- Create: `lib/auth/safe-redirect.ts`
- Create: `tests/unit/auth/safe-redirect.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
// tests/unit/auth/safe-redirect.test.ts
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import {
  sanitizeRedirectPath,
  sanitizeRedirectUrl,
  buildAuthCallbackUrl,
} from "@/lib/auth/safe-redirect";

describe("sanitizeRedirectPath", () => {
  it("allows valid relative paths", () => {
    expect(sanitizeRedirectPath("/workspace")).toBe("/workspace");
    expect(sanitizeRedirectPath("/report/abc?tab=1")).toBe("/report/abc?tab=1");
  });

  it("rejects protocol-relative and absolute URLs", () => {
    expect(sanitizeRedirectPath("//evil.com")).toBe("/workspace");
    expect(sanitizeRedirectPath("https://evil.com")).toBe("/workspace");
  });

  it("rejects backslash and userinfo tricks", () => {
    expect(sanitizeRedirectPath("/\\evil.com")).toBe("/workspace");
    expect(sanitizeRedirectPath("/@evil.com")).toBe("/workspace");
  });

  it("uses custom fallback", () => {
    expect(sanitizeRedirectPath(null, "/dashboard")).toBe("/dashboard");
  });
});

describe("sanitizeRedirectUrl", () => {
  const original = process.env.NEXT_PUBLIC_SITE_URL;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://whatsmyoffer.com";
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_SITE_URL = original;
  });

  it("accepts callback URLs on configured site", () => {
    const result = sanitizeRedirectUrl(
      "https://whatsmyoffer.com/auth/callback?next=%2Fworkspace"
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.url).toBe(
        "https://whatsmyoffer.com/auth/callback?next=%2Fworkspace"
      );
    }
  });

  it("rejects external hosts", () => {
    expect(
      sanitizeRedirectUrl("https://evil.com/auth/callback?next=/workspace").ok
    ).toBe(false);
  });

  it("accepts localhost in development", () => {
    vi.stubEnv("NODE_ENV", "development");
    const result = sanitizeRedirectUrl(
      "http://localhost:3000/auth/callback?next=%2Fworkspace"
    );
    expect(result.ok).toBe(true);
    vi.unstubAllEnvs();
  });
});

describe("buildAuthCallbackUrl", () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://whatsmyoffer.com";
  });

  it("builds a safe callback URL", () => {
    expect(buildAuthCallbackUrl("//evil.com")).toBe(
      "https://whatsmyoffer.com/auth/callback?next=%2Fworkspace"
    );
    expect(buildAuthCallbackUrl("/workspace")).toBe(
      "https://whatsmyoffer.com/auth/callback?next=%2Fworkspace"
    );
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/unit/auth/safe-redirect.test.ts`  
Expected: FAIL — module not found

- [ ] **Step 3: Implement `lib/auth/safe-redirect.ts`**

```ts
import { env } from "@/lib/env";

export const DEFAULT_REDIRECT_PATH = "/workspace";

const DEV_HOSTS = new Set(["localhost:3000", "127.0.0.1:3000"]);

function getAllowedRedirectHosts(): Set<string> {
  const hosts = new Set<string>();
  try {
    hosts.add(new URL(env.NEXT_PUBLIC_SITE_URL).host);
  } catch {
    hosts.add("whatsmyoffer.app");
  }
  if (process.env.NODE_ENV === "development") {
    for (const host of DEV_HOSTS) hosts.add(host);
  }
  return hosts;
}

/** Allow only same-site relative paths. Rejects protocol-relative, backslash, and userinfo tricks. */
export function sanitizeRedirectPath(
  raw: string | null | undefined,
  fallback = DEFAULT_REDIRECT_PATH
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

export type RedirectUrlResult =
  | { ok: true; url: string }
  | { ok: false; error: string };

/** Validate full URLs passed to Supabase (emailRedirectTo, OAuth redirectTo). */
export function sanitizeRedirectUrl(raw: string): RedirectUrlResult {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return { ok: false, error: "Invalid redirect URL" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, error: "Invalid redirect URL" };
  }

  const allowedHosts = getAllowedRedirectHosts();
  if (!allowedHosts.has(parsed.host)) {
    return { ok: false, error: "Invalid redirect URL" };
  }

  const next = parsed.searchParams.get("next");
  if (next !== null) {
    const safeNext = sanitizeRedirectPath(next);
    parsed.searchParams.set("next", safeNext);
  }

  return { ok: true, url: parsed.toString() };
}

export function buildAuthCallbackUrl(nextPath: string): string {
  const site = env.NEXT_PUBLIC_SITE_URL;
  const safeNext = sanitizeRedirectPath(nextPath);
  const url = new URL("/auth/callback", site);
  url.searchParams.set("next", safeNext);
  return url.toString();
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/unit/auth/safe-redirect.test.ts`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add lib/auth/safe-redirect.ts tests/unit/auth/safe-redirect.test.ts
git commit -m "feat(security): add safe redirect helpers with unit tests"
```

---

### Task 2: Wire redirect sanitizer into auth callback

**Files:**
- Modify: `app/auth/callback/route.ts`

- [ ] **Step 1: Replace manual `startsWith` check**

```ts
import { sanitizeRedirectPath } from "@/lib/auth/safe-redirect";

// Replace lines 8-12 with:
const next = sanitizeRedirectPath(searchParams.get("next"));
```

Remove the old `let next` + `if (!next.startsWith("/"))` block entirely.

- [ ] **Step 2: Run tests**

Run: `npx vitest run tests/unit/auth/safe-redirect.test.ts && npm run build`  
Expected: PASS

- [ ] **Step 3: Commit**

```bash
git add app/auth/callback/route.ts
git commit -m "fix(security): sanitize post-auth redirect in callback route"
```

---

### Task 3: Wire redirect sanitizer into login page

**Files:**
- Modify: `app/(app)/login/page.tsx`

- [ ] **Step 1: Import helpers and sanitize `next`**

Add imports:

```ts
import {
  buildAuthCallbackUrl,
  sanitizeRedirectPath,
} from "@/lib/auth/safe-redirect";
```

Replace line 24:

```ts
const next = sanitizeRedirectPath(searchParams.get("next"));
```

Replace `router.push(next)` in `handleLogin` (keep as-is — `next` is now sanitized).

Replace sign-up `emailRedirectTo` argument:

```ts
const result = await signUpWithPasswordAction(
  email,
  password,
  buildAuthCallbackUrl(next)
);
```

Replace Google OAuth `redirectTo`:

```ts
redirectTo: buildAuthCallbackUrl(next),
```

Remove the now-unused `authRedirectOrigin` constant if nothing else references it.

- [ ] **Step 2: Verify build**

Run: `npm run build`  
Expected: PASS

- [ ] **Step 3: Commit**

```bash
git add app/(app)/login/page.tsx
git commit -m "fix(security): sanitize login redirects and OAuth callback URLs"
```

---

### Task 4: Validate `emailRedirectTo` in sign-up server action

**Files:**
- Modify: `app/(app)/login/actions.ts`

- [ ] **Step 1: Add server-side URL validation**

```ts
import { sanitizeRedirectUrl } from "@/lib/auth/safe-redirect";

export async function signUpWithPasswordAction(
  email: string,
  password: string,
  emailRedirectTo: string
): Promise<AuthActionResult> {
  const validation = validatePassword(password);
  if (!validation.ok) {
    return { ok: false, error: validation.message };
  }

  const redirectValidation = sanitizeRedirectUrl(emailRedirectTo);
  if (!redirectValidation.ok) {
    return { ok: false, error: redirectValidation.error };
  }

  const supabase = createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: redirectValidation.url },
  });
  // ... rest unchanged
}
```

- [ ] **Step 2: Run tests + build**

Run: `npx vitest run tests/unit/auth/safe-redirect.test.ts && npm run build`  
Expected: PASS

- [ ] **Step 3: Commit**

```bash
git add app/(app)/login/actions.ts
git commit -m "fix(security): validate emailRedirectTo in sign-up action"
```

---

### Task 5: Sanitize `next` in proxy + harden redirect cookie

**Files:**
- Modify: `proxy.ts`

- [ ] **Step 1: Import and sanitize authenticated login redirect**

Add import:

```ts
import { sanitizeRedirectPath } from "@/lib/auth/safe-redirect";
```

Replace lines 69-70:

```ts
redirectUrl.pathname = sanitizeRedirectPath(
  request.nextUrl.searchParams.get("next")
);
redirectUrl.searchParams.delete("next");
```

- [ ] **Step 2: Harden both `auth_redirect_count` cookie sets** (lines ~61 and ~86)

Replace both `cookies.set("auth_redirect_count", ...)` calls with:

```ts
redirectResponse.cookies.set("auth_redirect_count", String(redirectCount), {
  maxAge: 10,
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
});
```

- [ ] **Step 3: Verify build**

Run: `npm run build`  
Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add proxy.ts
git commit -m "fix(security): sanitize proxy redirects and harden redirect cookie"
```

---

## Phase 2 — Security headers (HIGH)

### Task 6: Add security headers to `next.config.ts`

**Files:**
- Modify: `next.config.ts`

- [ ] **Step 1: Add `headers()` function**

```ts
import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

if (process.env.NODE_ENV === "production") {
  securityHeaders.push({
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  });
}

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
```

- [ ] **Step 2: Verify build**

Run: `npm run build`  
Expected: PASS

- [ ] **Step 3: Commit**

```bash
git add next.config.ts
git commit -m "feat(security): add standard HTTP security headers"
```

---

## Phase 3 — CSRF protection for API routes (HIGH)

### Task 7: Create `verifySameOriginRequest` helper with tests

**Files:**
- Create: `lib/security/verify-request-origin.ts`
- Create: `tests/unit/security/verify-request-origin.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
// tests/unit/security/verify-request-origin.test.ts
import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { verifySameOriginRequest } from "@/lib/security/verify-request-origin";

function makeRequest(init: {
  origin?: string;
  referer?: string;
  contentType?: string;
}): Request {
  const headers = new Headers();
  if (init.origin) headers.set("origin", init.origin);
  if (init.referer) headers.set("referer", init.referer);
  headers.set("content-type", init.contentType ?? "application/json");
  return new Request("https://whatsmyoffer.com/api/test", {
    method: "POST",
    headers,
  });
}

describe("verifySameOriginRequest", () => {
  const originalSite = process.env.NEXT_PUBLIC_SITE_URL;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://whatsmyoffer.com";
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_SITE_URL = originalSite;
  });

  it("accepts matching Origin", () => {
    expect(
      verifySameOriginRequest(
        makeRequest({ origin: "https://whatsmyoffer.com" })
      )
    ).toBe(true);
  });

  it("rejects foreign Origin", () => {
    expect(
      verifySameOriginRequest(makeRequest({ origin: "https://evil.com" }))
    ).toBe(false);
  });

  it("accepts matching Referer when Origin absent", () => {
    expect(
      verifySameOriginRequest(
        makeRequest({ referer: "https://whatsmyoffer.com/workspace" })
      )
    ).toBe(true);
  });

  it("rejects non-JSON content type", () => {
    expect(
      verifySameOriginRequest(
        makeRequest({
          origin: "https://whatsmyoffer.com",
          contentType: "text/plain",
        })
      )
    ).toBe(false);
  });

  it("rejects when both Origin and Referer are missing", () => {
    expect(verifySameOriginRequest(makeRequest({}))).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests — expect FAIL**

Run: `npx vitest run tests/unit/security/verify-request-origin.test.ts`

- [ ] **Step 3: Implement helper**

```ts
import { env } from "@/lib/env";

const LOCAL_DEV_ORIGINS = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
];

function getAllowedOrigins(): Set<string> {
  const origins = new Set<string>();
  try {
    origins.add(new URL(env.NEXT_PUBLIC_SITE_URL).origin);
  } catch {
    origins.add("https://whatsmyoffer.app");
  }
  if (process.env.NODE_ENV === "development") {
    for (const origin of LOCAL_DEV_ORIGINS) origins.add(origin);
  }
  return origins;
}

/**
 * CSRF defense for cookie-authenticated API routes.
 * Requires application/json and a matching Origin or Referer.
 */
export function verifySameOriginRequest(request: Request): boolean {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return false;
  }

  const allowed = getAllowedOrigins();
  const origin = request.headers.get("origin");
  if (origin) {
    return allowed.has(origin);
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return allowed.has(new URL(referer).origin);
    } catch {
      return false;
    }
  }

  return false;
}

export function csrfForbiddenResponse() {
  return Response.json({ error: "Forbidden" }, { status: 403 });
}
```

- [ ] **Step 4: Run tests — expect PASS**

Run: `npx vitest run tests/unit/security/verify-request-origin.test.ts`

- [ ] **Step 5: Commit**

```bash
git add lib/security/verify-request-origin.ts tests/unit/security/verify-request-origin.test.ts
git commit -m "feat(security): add same-origin verification for API routes"
```

---

### Task 8: Apply CSRF check to all state-changing API routes

**Files:**
- Modify: `app/api/account/delete/route.ts`
- Modify: `app/api/reports/generate/route.ts`
- Modify: `app/api/stripe/checkout/route.ts`
- Modify: `app/api/parse-offer/route.ts`
- Modify: `app/api/negotiation/generate/route.ts`
- Modify: `app/api/exports/generate/route.ts`

**Do NOT modify:** `app/api/stripe/webhook/route.ts` (Stripe server-to-server; uses signature verification).

- [ ] **Step 1: Add guard at top of each POST handler** (after `requestId` setup, before auth)

```ts
import {
  csrfForbiddenResponse,
  verifySameOriginRequest,
} from "@/lib/security/verify-request-origin";

// First lines inside POST:
if (!verifySameOriginRequest(request)) {
  return csrfForbiddenResponse();
}
```

For `app/api/account/delete/route.ts`, change signature to `POST(request: Request)` to accept the request parameter.

- [ ] **Step 2: Audit client fetch callers**

Search for `fetch("/api/` in `app/` and `components/`. Ensure each POST uses:

```ts
fetch("/api/...", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  credentials: "include",
  body: JSON.stringify(...),
});
```

Fix any caller missing `Content-Type: application/json`.

**Fix `components/workspace/DeleteAccountButton.tsx`:**

```ts
const res = await fetch("/api/account/delete", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  credentials: "include",
  body: JSON.stringify({}),
});
```

- [ ] **Step 3: Run full test suite + build**

Run: `npm test && npm run build`  
Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add app/api/
git commit -m "fix(security): enforce same-origin checks on state-changing API routes"
```

---

## Phase 4 — Supabase auth config (MEDIUM)

### Task 9: Strengthen password policy in `supabase/config.toml`

**Files:**
- Modify: `supabase/config.toml` (lines ~175-178)

- [ ] **Step 1: Update password settings**

```toml
minimum_password_length = 8
password_requirements = "lower_upper_letters_digits_symbols"
```

- [ ] **Step 2: Add CAPTCHA block** (after auth rate_limit section, ~line 196)

```toml
# Enable for production. Requires HCAPTCHA_SECRET in env for local supabase start.
# Disable locally if you do not have hCaptcha test keys.
[auth.captcha]
enabled = false
provider = "hcaptcha"
secret = "env(HCAPTCHA_SECRET)"
```

Use `enabled = false` in repo config so local `supabase start` does not break. Document enabling in hosted dashboard for production.

- [ ] **Step 3: Commit**

```bash
git add supabase/config.toml
git commit -m "chore(security): align Supabase password policy with app validation"
```

---

### Task 10: Document CAPTCHA + service-role guard in env docs

**Files:**
- Modify: `docs/implementation/ENV_VARS.md`
- Modify: `.env.example`
- Modify: `docs/LAUNCH_CHECKLIST.md`

- [ ] **Step 1: Add to ENV_VARS.md under Launch hardening**

```markdown
## Launch hardening (optional local, required production)

| Variable | Scope | Source | Used by |
|----------|-------|--------|---------|
| `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` | Client + server | [hCaptcha dashboard](https://dashboard.hcaptcha.com/) → Sites → Sitekey | Login/sign-up widget (`HcaptchaWidget`) |
| `HCAPTCHA_SECRET` | Server (Supabase only) | Same dashboard → Secret | Supabase Auth CAPTCHA verification (hosted dashboard + `supabase/config.toml`) |

**Where each key goes:**
- `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` → `.env.local`, **Vercel** (required for widget to render)
- `HCAPTCHA_SECRET` → **Supabase Dashboard** → Authentication → Attack Protection → CAPTCHA secret (not Next.js `lib/env.ts`)

**Local dev:** Leave both unset and keep `[auth.captcha] enabled = false` in `supabase/config.toml` — auth works without CAPTCHA. For local CAPTCHA testing, use [hCaptcha test keys](https://docs.hcaptcha.com/#test-keys).

**Never** prefix `SUPABASE_SERVICE_ROLE_KEY` with `NEXT_PUBLIC_`. The anon key is the only Supabase key safe for client bundles.

Signup walkthrough: [`SETUP_GUIDE.md` §1.7](../SETUP_GUIDE.md#17-hcaptcha-auth-captcha).
```

- [ ] **Step 2: Add both vars to `.env.example`**

```bash
# --- Auth CAPTCHA (production — see SETUP_GUIDE.md §1.7) ---
# Client widget (Vercel + .env.local):
# NEXT_PUBLIC_HCAPTCHA_SITE_KEY=your-hcaptcha-sitekey
# Server secret (Supabase dashboard only — NOT in Next.js env):
# HCAPTCHA_SECRET=your-hcaptcha-secret
```

- [ ] **Step 3: Add LAUNCH_CHECKLIST section 8** (CAPTCHA bullets — Task 27 expands this later)

```markdown
## 8. Security hardening (pre-launch)

- [ ] hCaptcha: `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` on Vercel; secret in Supabase dashboard (see SETUP_GUIDE §1.7)
- [ ] Hosted Supabase → Authentication → Password: min 8 chars, complexity enabled
- [ ] Hosted Supabase → Authentication → CAPTCHA: hCaptcha enabled
- [ ] Hosted Supabase → URL Configuration: redirect allowlist includes `{SITE_URL}/auth/callback`
```

- [ ] **Step 4: Commit**

```bash
git add docs/implementation/ENV_VARS.md .env.example docs/LAUNCH_CHECKLIST.md
git commit -m "docs(security): document CAPTCHA env vars and service-role guard"
```

---

### Task 10b: hCaptcha signup walkthrough in SETUP_GUIDE

**Files:**
- Modify: `docs/SETUP_GUIDE.md`

Add a full operator section matching the style of §3 Google OAuth and §5 enrichment keys. CAPTCHA is **not** a Trigger.dev key.

- [ ] **Step 1: Add rows to API keys inventory table** (§ top table, after Trigger.dev rows)

```markdown
| `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` | [hCaptcha](https://www.hcaptcha.com/) | [Dashboard](https://dashboard.hcaptcha.com/) → Sites | Login/sign-up widget (Vercel + `.env.local`) |
```

Add under **Dashboard-only**:

```markdown
| hCaptcha secret (`HCAPTCHA_SECRET`) | hCaptcha dashboard → Secret; paste into Supabase → Authentication → Attack Protection → CAPTCHA |
```

- [ ] **Step 2: Add new subsection under §1 Supabase** — `### 1.7 hCaptcha (auth CAPTCHA)`

Insert after §1.6 Resend SMTP (or at end of §1 before §2):

```markdown
### 1.7 hCaptcha (auth CAPTCHA)

Protects sign-up and sign-in from automated abuse. Required for production launch.

#### 1.7.1 Create hCaptcha account and site

1. Sign up at [hcaptcha.com](https://www.hcaptcha.com/).
2. Open [dashboard.hcaptcha.com](https://dashboard.hcaptcha.com/) → **Sites** → **New site**.
3. **Hostname:** add `localhost` (local testing), your production domain (e.g. `whatsmyoffer.com`), and Vercel preview domain if you test previews.
4. Copy **Sitekey** → this is `NEXT_PUBLIC_HCAPTCHA_SITE_KEY`.
5. Copy **Secret** → this is `HCAPTCHA_SECRET` (server-only).

**Test keys (local only):** [hCaptcha test keys](https://docs.hcaptcha.com/#test-keys) — sitekey `10000000-ffff-ffff-ffff-000000000001`, secret `0x0000000000000000000000000000000000000000`.

#### 1.7.2 Configure Next.js (client widget)

Add to `.env.local` and **Vercel → Project → Environment Variables**:

```bash
NEXT_PUBLIC_HCAPTCHA_SITE_KEY=your-sitekey
```

Restart `npm run dev` after changing. The login page renders `HcaptchaWidget` only when this var is set.

#### 1.7.3 Configure Supabase (server verification)

**Hosted (production):**

1. Supabase Dashboard → **Authentication** → **Attack Protection** (or **Settings** → **CAPTCHA**).
2. Enable **hCaptcha**.
3. Paste **Secret key** (`HCAPTCHA_SECRET`) — not the sitekey.
4. Save.

**Local (`supabase start`):**

1. Add to `supabase/.env` or shell env: `HCAPTCHA_SECRET=your-secret` (or test secret).
2. In `supabase/config.toml`, set `[auth.captcha] enabled = true` only when testing CAPTCHA locally.
3. Default repo config keeps `enabled = false` so local auth works without keys.

#### 1.7.4 Verify

1. Set `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` in `.env.local`.
2. Open `/login` — hCaptcha checkbox should appear.
3. Sign up — confirmation email should send; Supabase rejects missing/invalid `captchaToken` when CAPTCHA is enabled.

| Symptom | Fix |
|---------|-----|
| Widget missing | Set `NEXT_PUBLIC_HCAPTCHA_SITE_KEY`; restart dev server |
| `captcha verification failed` | Secret in Supabase must match sitekey pair; check hostname allowlist in hCaptcha dashboard |
| Local auth broken after enabling | Set `enabled = false` in `config.toml` or add test keys |
```

- [ ] **Step 3: Add to §2 Local environment file** template block

```bash
# Auth CAPTCHA (optional local — required production)
NEXT_PUBLIC_HCAPTCHA_SITE_KEY=
# HCAPTCHA_SECRET goes in Supabase dashboard, not here
```

- [ ] **Step 4: Add to §8 Vercel deployment** env list

```markdown
- `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` — required when CAPTCHA enabled in production
```

- [ ] **Step 5: Add to Complete `.env` checklist** table at bottom of SETUP_GUIDE

- [ ] **Step 6: Commit**

```bash
git add docs/SETUP_GUIDE.md
git commit -m "docs(security): add hCaptcha signup and Supabase CAPTCHA setup guide"
```

---

## Phase 5 — HTML sanitization for guides (MEDIUM)

### Task 11: Add DOMPurify sanitization for guide content

**Files:**
- Create: `lib/content/sanitize-html.ts`
- Modify: `package.json` (add dependency)
- Modify: `app/guides/[slug]/page.tsx`

**Note:** `app/compare/[slug]/page.tsx` does **not** use `dangerouslySetInnerHTML` for body content — only JSON-LD. No change needed there.

- [ ] **Step 1: Install dependency**

```bash
npm install isomorphic-dompurify --legacy-peer-deps
```

- [ ] **Step 2: Create sanitizer**

```ts
// lib/content/sanitize-html.ts
import DOMPurify from "isomorphic-dompurify";

const GUIDE_HTML_ALLOWED_TAGS = [
  "p", "br", "strong", "em", "ul", "ol", "li", "a", "h3", "h4", "code",
];

export function sanitizeGuideHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: GUIDE_HTML_ALLOWED_TAGS,
    ALLOWED_ATTR: ["href", "title", "target", "rel"],
  });
}
```

- [ ] **Step 3: Use in guides page**

```ts
import { sanitizeGuideHtml } from "@/lib/content/sanitize-html";

// Replace line 230:
dangerouslySetInnerHTML={{ __html: sanitizeGuideHtml(section.content) }}
```

- [ ] **Step 4: Add ESLint restricted syntax** in `eslint.config.mjs`

```ts
{
  rules: {
    "no-restricted-syntax": [
      "warn",
      {
        selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
        message:
          "Avoid dangerouslySetInnerHTML. Use sanitizeGuideHtml() or safeJsonLd().",
      },
    ],
  },
},
```

Add this as a new config object in the `defineConfig([...])` array after the spread imports.

- [ ] **Step 5: Run build**

Run: `npm run build`  
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json lib/content/sanitize-html.ts app/guides/[slug]/page.tsx eslint.config.mjs
git commit -m "feat(security): sanitize guide HTML and warn on dangerouslySetInnerHTML"
```

---

## Phase 6 — API key logging hygiene (MEDIUM — docs only)

### Task 12: Document log sanitization for query-param API keys

**Files:**
- Modify: `docs/SETUP_GUIDE.md`

- [ ] **Step 1: Add subsection under enrichment or observability**

```markdown
### Log sanitization (API keys in URLs)

Several enrichment providers require API keys in query strings (Finnhub, EPA AirNow, FBI Crime, Google Distance Matrix). These calls are server-side only over HTTPS. Ensure production log pipelines (Vercel, Supabase, Trigger.dev) do **not** log full request URLs with query strings. Google Distance Matrix does not support header-based API keys — query param is required.
```

- [ ] **Step 2: Commit**

```bash
git add docs/SETUP_GUIDE.md
git commit -m "docs(security): note log sanitization for query-param API keys"
```

---

## Phase 7 — Generic client error messages (LOW)

### Task 13: Add server error sanitization helper

**Files:**
- Create: `lib/errors/sanitize-server-error.ts`
- Modify: `app/api/reports/generate/route.ts`
- Modify: `app/api/stripe/webhook/route.ts` (signature failure response only)

- [ ] **Step 1: Create helper**

```ts
import { logger } from "@/lib/logging/logger";

export function clientErrorMessage(
  logKey: string,
  error: unknown,
  fallback = "An unexpected error occurred"
): string {
  logger.error(logKey, {
    error: error instanceof Error ? error : new Error(String(error)),
  });
  return fallback;
}
```

- [ ] **Step 2: In `reports/generate/route.ts` catch blocks**

Replace any `error.message` returned to client with:

```ts
return NextResponse.json(
  { error: clientErrorMessage("report_generation_failed", err), errorId: requestId },
  { status: 500 }
);
```

Keep intentional 4xx messages (`Unauthorized`, `workspaceId is required`, `Workspace not found`) as-is.

- [ ] **Step 3: In `stripe/webhook/route.ts` signature catch**

Replace:

```ts
return new Response(`Webhook signature verification failed: ${message}`, { status: 400 });
```

With:

```ts
clientErrorMessage("stripe_webhook_signature_failed", err, "Webhook signature verification failed");
return new Response("Webhook signature verification failed", { status: 400 });
```

- [ ] **Step 4: In `workspace/actions.ts`**

Replace **only** DB error passthroughs like `throw new Error(error.message)` with:

```ts
import { clientErrorMessage } from "@/lib/errors/sanitize-server-error";

// Pattern:
clientErrorMessage("workspace_db_error", error);
throw new Error("Something went wrong. Please try again.");
```

Do **not** change user-facing validation throws (`"Unauthorized"`, `"Workspace offer limit exceeded"`, field validation messages).

- [ ] **Step 5: Run tests + build**

Run: `npm test && npm run build`

- [ ] **Step 6: Commit**

```bash
git add lib/errors/sanitize-server-error.ts app/api/reports/generate/route.ts app/api/stripe/webhook/route.ts app/(app)/workspace/actions.ts
git commit -m "fix(security): return generic errors to clients, log details server-side"
```

---

## Phase 8 — API rate limiting (LOW)

### Task 14: Create rate limit helper with tests

**Files:**
- Create: `lib/security/rate-limit.ts`
- Create: `tests/unit/security/rate-limit.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { checkRateLimit } from "@/lib/security/rate-limit";

describe("checkRateLimit", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows requests under the limit", () => {
    expect(checkRateLimit("user:1:parse", 3, 60_000).ok).toBe(true);
    expect(checkRateLimit("user:1:parse", 3, 60_000).ok).toBe(true);
    expect(checkRateLimit("user:1:parse", 3, 60_000).ok).toBe(true);
  });

  it("blocks requests over the limit", () => {
    checkRateLimit("user:2:parse", 2, 60_000);
    checkRateLimit("user:2:parse", 2, 60_000);
    expect(checkRateLimit("user:2:parse", 2, 60_000).ok).toBe(false);
  });

  it("resets after window", () => {
    checkRateLimit("user:3:parse", 1, 60_000);
    expect(checkRateLimit("user:3:parse", 1, 60_000).ok).toBe(false);
    vi.advanceTimersByTime(60_001);
    expect(checkRateLimit("user:3:parse", 1, 60_000).ok).toBe(true);
  });
});
```

- [ ] **Step 2: Implement**

```ts
const buckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { ok: true } | { ok: false; retryAfterSec: number } {
  const now = Date.now();
  const entry = buckets.get(key);

  if (!entry || entry.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }

  if (entry.count >= limit) {
    return {
      ok: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }

  entry.count += 1;
  return { ok: true };
}

export function rateLimitExceededResponse(retryAfterSec: number) {
  return Response.json(
    { error: "Too many requests" },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSec) },
    }
  );
}
```

- [ ] **Step 3: Run tests**

Run: `npx vitest run tests/unit/security/rate-limit.test.ts`

- [ ] **Step 4: Commit**

```bash
git add lib/security/rate-limit.ts tests/unit/security/rate-limit.test.ts
git commit -m "feat(security): add in-memory rate limit helper"
```

---

### Task 15: Apply rate limits to **all** state-changing API routes

**Files:**
- Modify: `app/api/parse-offer/route.ts` — 10 per user / 10 min
- Modify: `app/api/reports/generate/route.ts` — 5 per user / 10 min
- Modify: `app/api/account/delete/route.ts` — 3 per user / hour
- Modify: `app/api/stripe/checkout/route.ts` — 10 per user / 10 min
- Modify: `app/api/negotiation/generate/route.ts` — 10 per user / 10 min
- Modify: `app/api/exports/generate/route.ts` — 10 per user / 10 min

**Do NOT rate-limit:** `app/api/stripe/webhook/route.ts` (Stripe server-to-server).

- [ ] **Step 1: Add limits after auth succeeds** (pattern per route):

```ts
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/security/rate-limit";

const rl = checkRateLimit(`parse-offer:${user.id}`, 10, 10 * 60 * 1000);
if (!rl.ok) return rateLimitExceededResponse(rl.retryAfterSec);
```

Use keys: `parse-offer:`, `reports-generate:`, `account-delete:`, `stripe-checkout:`, `negotiation-generate:`, `exports-generate:`.

- [ ] **Step 2: Run full suite**

Run: `npm test && npm run build`

- [ ] **Step 3: Commit**

```bash
git add app/api/
git commit -m "feat(security): rate-limit all state-changing API routes"
```

---

## Phase 9 — CI security scanning (LOW)

### Task 16: Dependabot + `npm audit` workflow + env guard script

**Files:**
- Create: `.github/dependabot.yml`
- Create: `.github/workflows/security-audit.yml`
- Create: `scripts/check-security-env.sh`
- Modify: `package.json` (add script)
- Modify: `docs/LAUNCH_CHECKLIST.md`

- [ ] **Step 1: Create Dependabot config**

```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: npm
    directory: "/"
    schedule:
      interval: weekly
    open-pull-requests-limit: 10
```

- [ ] **Step 2: Create security audit workflow**

```yaml
# .github/workflows/security-audit.yml
name: Security Audit

on:
  pull_request:
  push:
    branches: [master, main, product-development]
  schedule:
    - cron: "0 6 * * 1"

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci --legacy-peer-deps
      - run: npm audit --audit-level=high
      - run: bash scripts/check-security-env.sh
```

- [ ] **Step 3: Create env guard script**

```bash
#!/usr/bin/env bash
# scripts/check-security-env.sh
set -euo pipefail

if rg -q 'NEXT_PUBLIC_.*SERVICE_ROLE' --glob '!.git' . 2>/dev/null; then
  echo "FAIL: Found NEXT_PUBLIC_*SERVICE_ROLE* in repo"
  exit 1
fi

if rg -q 'SUPABASE_SERVICE_ROLE_KEY\s*=\s*["\x27][^"\x27]{20,}' --glob '*.ts' --glob '*.tsx' . 2>/dev/null; then
  echo "FAIL: Possible hardcoded service role key"
  exit 1
fi

echo "OK: security env checks passed"
```

- [ ] **Step 4: Add npm script** in `package.json`:

```json
"security:check": "bash scripts/check-security-env.sh"
```

- [ ] **Step 5: Add LAUNCH_CHECKLIST bullets** (section 8):

```markdown
- [ ] `npm audit --audit-level=high` passes
- [ ] `npm run security:check` passes
```

- [ ] **Step 6: Commit**

```bash
git add .github/dependabot.yml .github/workflows/security-audit.yml scripts/check-security-env.sh package.json docs/LAUNCH_CHECKLIST.md
git commit -m "chore(security): add Dependabot, npm audit CI, and env guard script"
```

---

## Phase 10 — Content-Security-Policy (HIGH)

### Task 17: Create CSP builder with tests

**Files:**
- Create: `lib/security/content-security-policy.ts`
- Create: `tests/unit/security/content-security-policy.test.ts`

**Context:** No Stripe.js client bundle (checkout redirects to hosted Stripe). Client needs: self, Supabase auth/realtime, Vercel Analytics/Speed Insights, inline JSON-LD scripts (`'unsafe-inline'` required unless nonces added later).

- [ ] **Step 1: Write failing tests**

```ts
import { describe, expect, it } from "vitest";
import { buildContentSecurityPolicy } from "@/lib/security/content-security-policy";

describe("buildContentSecurityPolicy", () => {
  it("includes supabase connect-src", () => {
    const csp = buildContentSecurityPolicy({
      siteUrl: "https://whatsmyoffer.com",
      supabaseUrl: "https://abc.supabase.co",
    });
    expect(csp).toContain("connect-src 'self' https://abc.supabase.co wss://abc.supabase.co");
  });

  it("includes frame-ancestors none", () => {
    const csp = buildContentSecurityPolicy({
      siteUrl: "https://whatsmyoffer.com",
      supabaseUrl: "https://abc.supabase.co",
    });
    expect(csp).toContain("frame-ancestors 'none'");
  });

  it("allows stripe checkout form-action", () => {
    const csp = buildContentSecurityPolicy({
      siteUrl: "https://whatsmyoffer.com",
      supabaseUrl: "https://abc.supabase.co",
    });
    expect(csp).toContain("form-action 'self' https://checkout.stripe.com");
  });
});
```

- [ ] **Step 2: Implement**

```ts
// lib/security/content-security-policy.ts
export function buildContentSecurityPolicy(input: {
  siteUrl: string;
  supabaseUrl: string;
  isDev?: boolean;
}): string {
  const supabaseHost = new URL(input.supabaseUrl).host;
  const vercelAnalytics = [
    "https://vitals.vercel-insights.com",
    "https://va.vercel-scripts.com",
  ];

  const connectSrc = [
    "'self'",
    `https://${supabaseHost}`,
    `wss://${supabaseHost}`,
    ...vercelAnalytics,
  ];

  if (input.isDev) {
    connectSrc.push("http://localhost:*", "ws://localhost:*");
  }

  const directives = [
    "default-src 'self'",
    // JSON-LD inline scripts in app/layout.tsx + Next.js hydration
    `script-src 'self' 'unsafe-inline' ${vercelAnalytics.join(" ")}`.trim(),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self'",
    `connect-src ${connectSrc.join(" ")}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self' https://checkout.stripe.com",
    "object-src 'none'",
  ];

  return directives.join("; ");
}
```

- [ ] **Step 3: Run tests**

Run: `npx vitest run tests/unit/security/content-security-policy.test.ts`

- [ ] **Step 4: Commit**

```bash
git add lib/security/content-security-policy.ts tests/unit/security/content-security-policy.test.ts
git commit -m "feat(security): add Content-Security-Policy builder"
```

---

### Task 18: Deploy CSP via `next.config.ts` (Report-Only → enforce)

**Files:**
- Modify: `next.config.ts`

- [ ] **Step 1: Import CSP builder and add header** (append to `securityHeaders` array from Task 6)

```ts
import { buildContentSecurityPolicy } from "./lib/security/content-security-policy";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://whatsmyoffer.app";
const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  process.env.SUPABASE_URL ??
  "https://placeholder.supabase.co";

const csp = buildContentSecurityPolicy({
  siteUrl,
  supabaseUrl,
  isDev: process.env.NODE_ENV === "development",
});

// Phase A — ship Report-Only first (Task 18 step 1):
securityHeaders.push({
  key: "Content-Security-Policy-Report-Only",
  value: csp,
});

// Phase B — after manual browser smoke (Task 30), swap to enforcing header:
// securityHeaders.push({ key: "Content-Security-Policy", value: csp });
```

- [ ] **Step 2: Manual CSP smoke** (document results in commit message)

1. `npm run dev` → open `/`, `/login`, `/workspace` — no CSP console violations
2. Sign-in flow works (Supabase auth requests not blocked)
3. Stripe checkout redirect works
4. Vercel Analytics loads (check Network tab for `vitals.vercel-insights.com`)

- [ ] **Step 3: Switch to enforcing CSP** after smoke passes

Replace `Content-Security-Policy-Report-Only` with `Content-Security-Policy`.

- [ ] **Step 4: Commit**

```bash
git add next.config.ts
git commit -m "feat(security): add Content-Security-Policy header"
```

---

## Phase 11 — Report quota verification + idempotency

### Task 20: Verify quota RPC migration is applied

**Files:**
- Create: `tests/unit/billing/quota-rpc-migration.test.ts`
- Modify: `docs/LAUNCH_CHECKLIST.md`

- [ ] **Step 1: Add migration assertion test** (reads SQL file — no DB required)

```ts
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("reserve_full_report_run migration", () => {
  it("uses SELECT FOR UPDATE on decision_passes", () => {
    const sql = readFileSync(
      join(process.cwd(), "supabase/migrations/20260607000000_report_quota_rpc.sql"),
      "utf8"
    );
    expect(sql).toContain("for update");
    expect(sql).toContain("reserve_full_report_run");
  });
});
```

- [ ] **Step 2: Add LAUNCH_CHECKLIST DB bullet**

```markdown
- [ ] Migration `20260607000000_report_quota_rpc.sql` applied (`reserve_full_report_run` exists)
```

- [ ] **Step 3: Run test + commit**

```bash
npx vitest run tests/unit/billing/quota-rpc-migration.test.ts
git add tests/unit/billing/quota-rpc-migration.test.ts docs/LAUNCH_CHECKLIST.md
git commit -m "test(security): assert quota RPC migration uses row locks"
```

---

### Task 21: Report generation idempotency (double-click protection)

**Files:**
- Modify: `app/api/reports/generate/route.ts`
- Create: `tests/unit/security/report-idempotency.test.ts` (optional logic extraction)

- [ ] **Step 1: Before `reserveFullReportRun`, check for in-flight run**

```ts
const { data: inFlight } = await supabase
  .from("report_runs")
  .select("id, status")
  .eq("workspace_id", workspaceId)
  .eq("input_version", workspace.input_version)
  .eq("run_kind", "full_report")
  .in("status", ["queued", "running"])
  .order("created_at", { ascending: false })
  .limit(1)
  .maybeSingle();

if (inFlight) {
  routeLogger.info("report_generation_idempotent_return", {
    reportRunId: inFlight.id,
    workspaceId,
  });
  return NextResponse.json({
    reportRunId: inFlight.id,
    status: inFlight.status,
    idempotent: true,
  });
}
```

- [ ] **Step 2: Run tests + build**

Run: `npm test && npm run build`

- [ ] **Step 3: Commit**

```bash
git add app/api/reports/generate/route.ts
git commit -m "feat(security): return in-flight report run on duplicate generate requests"
```

---

## Phase 12 — Login path rate limiting (MEDIUM)

### Task 22: Rate-limit `/login` in proxy

**Files:**
- Modify: `proxy.ts`
- Modify: `lib/security/rate-limit.ts` (export IP extractor helper)

- [ ] **Step 1: Add IP helper** to `lib/security/rate-limit.ts`

```ts
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") ?? "unknown";
}
```

- [ ] **Step 2: In `proxy.ts`, before login redirect logic**

```ts
import { checkRateLimit, getClientIp, rateLimitExceededResponse } from "@/lib/security/rate-limit";

if (pathname === "/login" || pathname === "/login/forgot-password") {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`login:${ip}`, 30, 5 * 60 * 1000);
  if (!rl.ok) {
    return new NextResponse("Too many requests", {
      status: 429,
      headers: { "Retry-After": String(rl.retryAfterSec) },
    });
  }
}
```

Add `import { NextResponse } from "next/server"` if not present.

- [ ] **Step 3: Commit**

```bash
git add lib/security/rate-limit.ts proxy.ts
git commit -m "feat(security): rate-limit login entry routes by IP"
```

---

## Phase 13 — hCaptcha client integration (MEDIUM)

### Task 23: Add hCaptcha widget to login/sign-up

**Files:**
- Create: `components/auth/HcaptchaWidget.tsx`
- Modify: `app/(app)/login/page.tsx`
- Modify: `app/(app)/login/actions.ts`
- Modify: `lib/env.ts` (optional public site key)
- Modify: `.env.example`, `docs/implementation/ENV_VARS.md`

- [ ] **Step 1: Install dependency**

```bash
npm install @hcaptcha/react-hcaptcha --legacy-peer-deps
```

- [ ] **Step 2: Add optional env** in `lib/env.ts`

```ts
get NEXT_PUBLIC_HCAPTCHA_SITE_KEY(): string | undefined {
  return optionalValue(process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY);
},
```

Server-side `HCAPTCHA_SECRET` stays in Supabase config / env docs only (not `lib/env.ts` unless needed).

- [ ] **Step 3: Create widget component**

```tsx
"use client";

import HCaptcha from "@hcaptcha/react-hcaptcha";
import { useRef } from "react";

export function HcaptchaWidget({
  onVerify,
}: {
  onVerify: (token: string) => void;
}) {
  const ref = useRef<HCaptcha>(null);
  const siteKey = process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY;
  if (!siteKey) return null;

  return (
    <HCaptcha
      ref={ref}
      sitekey={siteKey}
      onVerify={onVerify}
      onExpire={() => ref.current?.resetCaptcha()}
    />
  );
}
```

- [ ] **Step 4: Wire into login page**

Add state `captchaToken` and render `<HcaptchaWidget onVerify={setCaptchaToken} />` above submit buttons.

Pass token to sign-up:

```ts
// In signUpWithPasswordAction, add optional captchaToken param:
const { error } = await supabase.auth.signUp({
  email,
  password,
  options: {
    emailRedirectTo: redirectValidation.url,
    captchaToken: captchaToken || undefined,
  },
});
```

For `signInWithPassword`, pass `options: { captchaToken }` when site key is configured.

- [ ] **Step 5: Cross-check docs** — ensure Task 10 + 10b already updated `.env.example` and `ENV_VARS.md`; do not duplicate. Only add `lib/env.ts` getter if not done.

- [ ] **Step 6: Commit** (code only)

```bash
git add components/auth/HcaptchaWidget.tsx app/(app)/login/page.tsx app/(app)/login/actions.ts lib/env.ts package.json package-lock.json
git commit -m "feat(security): add hCaptcha widget for auth when site key configured"
```

---

## Phase 14 — API key logging audit (MEDIUM)

### Task 24: Audit enrichment providers for URL logging

**Files:**
- Modify: `lib/enrichment/providers/google-maps.ts`
- Modify: `lib/enrichment/finnhub.ts`
- Modify: `lib/enrichment/sources/epa-airnow.ts`
- Modify: `lib/enrichment/sources/fbi-crime.ts`

- [ ] **Step 1: Grep each file for logger calls that include URLs or params**

Run: `rg "logger\.(info|warn|error|debug)" lib/enrichment/providers/google-maps.ts lib/enrichment/finnhub.ts lib/enrichment/sources/`

- [ ] **Step 2: Ensure no log line includes `params.toString()`, full fetch URL, or `key`/`token`/`api_key`**

If any found, replace with redacted log:

```ts
logger.warn("google_maps_http_error", { status: response.status });
// NEVER: { url: fetchUrl }
```

Google Distance Matrix **requires** query-param `key` — do not change fetch URL shape.

- [ ] **Step 3: Commit** (only if changes needed)

```bash
git add lib/enrichment/
git commit -m "fix(security): redact API keys from enrichment provider logs"
```

---

## Phase 15 — Complete error sanitization (LOW)

### Task 25: Sanitize errors in **all** API routes + workspace actions

**Files:**
- Modify: `app/api/stripe/checkout/route.ts`
- Modify: `app/api/parse-offer/route.ts`
- Modify: `app/api/negotiation/generate/route.ts`
- Modify: `app/api/exports/generate/route.ts`
- Modify: `app/api/reports/generate/route.ts` (reserved.message on 500 paths)
- Modify: `app/(app)/workspace/actions.ts` (all DB `error.message` passthroughs)

**Lines to fix in `workspace/actions.ts`** (replace `throw new Error(error.message)` pattern):
72, 385, 430, 497, 592, 620, 653, 681, 723, 732, 828, 882, 911, 954, 1007

- [ ] **Step 1: In each API route catch block**, use:

```ts
import { clientErrorMessage } from "@/lib/errors/sanitize-server-error";

return NextResponse.json(
  { error: clientErrorMessage("route_name_failed", err), errorId: requestId },
  { status: 500 }
);
```

- [ ] **Step 2: In `reports/generate`**, map `reserved.code === "unknown"` to generic message (keep `quota_exceeded` / `pass_inactive` user-facing codes).

- [ ] **Step 3: In `stripe/checkout/route.ts`**, replace client-facing `errorMessage` with generic + `errorId`.

- [ ] **Step 4: Run tests + build**

- [ ] **Step 5: Commit**

```bash
git add app/api/ app/(app)/workspace/actions.ts
git commit -m "fix(security): sanitize all remaining client-facing error messages"
```

---

## Phase 16 — Production ops runbooks (INFO)

### Task 27: Hosted Supabase + network restrictions documentation

**Files:**
- Modify: `docs/SETUP_GUIDE.md`
- Modify: `docs/LAUNCH_CHECKLIST.md`

- [ ] **Step 1: Add `SETUP_GUIDE.md` section — Production security**

```markdown
## Production security (hosted Supabase)

### Authentication
1. **Dashboard → Authentication → Providers → Email**
   - Minimum password length: **8**
   - Password requirements: **lower_upper_letters_digits_symbols**
2. **Dashboard → Authentication → Attack Protection → CAPTCHA**
   - Enable hCaptcha; set secret from `HCAPTCHA_SECRET`
   - Add `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` to Vercel env
3. **Dashboard → Authentication → URL Configuration**
   - Site URL: `{NEXT_PUBLIC_SITE_URL}`
   - Redirect URLs: `{NEXT_PUBLIC_SITE_URL}/auth/callback`, `{NEXT_PUBLIC_SITE_URL}/auth/callback/**`
4. **Session cookies:** confirm `SameSite=Lax` minimum (Strict preferred if OAuth allows)

### Database network restrictions
1. **Dashboard → Project Settings → Database → Network Restrictions**
2. Allow only Vercel deployment egress IPs + developer static IPs
3. Block `0.0.0.0/0` in production

### Log sanitization
See [Log sanitization (API keys in URLs)](#log-sanitization-api-keys-in-urls).
```

- [ ] **Step 2: Expand LAUNCH_CHECKLIST section 8** with every ops checkbox:

```markdown
## 8. Security hardening (pre-launch)

### App (code — this plan)
- [ ] All tasks in `docs/superpowers/plans/2026-06-13-security-hardening.md` complete
- [ ] `npm test && npm run build && npm run security:check` pass
- [ ] `npm audit --audit-level=high` passes

### Hosted Supabase (manual)
- [ ] Password policy: 8+ chars with complexity
- [ ] CAPTCHA enabled with hCaptcha keys
- [ ] Redirect allowlist includes `/auth/callback`
- [ ] DB network restrictions configured (no open `0.0.0.0/0`)
- [ ] Migration `20260607000000_report_quota_rpc.sql` applied

### Production headers
- [ ] `curl -I https://YOUR_DOMAIN` shows X-Frame-Options, CSP, HSTS
- [ ] CSP enforcing (not Report-Only)

### Manual security smoke
- [ ] `/login?next=//evil.com` → lands on `/workspace` (same origin)
- [ ] Cross-origin POST to `/api/account/delete` returns 403
- [ ] Auth sign-up/sign-in works with CAPTCHA enabled
```

- [ ] **Step 3: Commit**

```bash
git add docs/SETUP_GUIDE.md docs/LAUNCH_CHECKLIST.md
git commit -m "docs(security): add production Supabase and network restriction runbook"
```

---

## Phase 17 — Security regression tests

### Task 28: Add integration-style security tests

**Files:**
- Create: `tests/unit/security/csrf-origin.test.ts`
- Extend: `tests/unit/auth/safe-redirect.test.ts` (already from Task 1)

- [ ] **Step 1: Add CSRF unit tests** (already in Task 7 — verify they exist)

- [ ] **Step 2: Add API route handler test** for one route using mocked Request:

```ts
// tests/unit/security/api-csrf-guard.test.ts
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/server", () => ({
  createClient: () => ({
    auth: { getUser: async () => ({ data: { user: { id: "u1" } }, error: null }) },
  }),
}));

describe("account delete CSRF guard", () => {
  it("returns 403 for foreign origin", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://whatsmyoffer.com";
    const { POST } = await import("@/app/api/account/delete/route");
    const req = new Request("https://whatsmyoffer.com/api/account/delete", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://evil.com",
      },
    });
    const res = await POST(req);
    expect(res.status).toBe(403);
  });
});
```

- [ ] **Step 3: Run tests**

Run: `npx vitest run tests/unit/security/`

- [ ] **Step 4: Commit**

```bash
git add tests/unit/security/
git commit -m "test(security): add CSRF guard regression test for account delete"
```

---

## Phase 18 — DAST / pen-test checklist

### Task 29: Create manual security test checklist

**Files:**
- Create: `docs/audits/security-manual-test-checklist.md`

- [ ] **Step 1: Create checklist document**

```markdown
# Security Manual Test Checklist

Run before first real user. Complements static audit `security-review-2026-06-13.md`.

## Auth & redirects
- [ ] Open redirect: `/login?next=//evil.com` → stays on domain
- [ ] Open redirect: `/login?next=https://evil.com` → `/workspace`
- [ ] Email confirm link only redirects to allowed host
- [ ] Google OAuth returns to `/auth/callback` on your domain

## CSRF
- [ ] Foreign-origin POST `/api/account/delete` → 403
- [ ] Foreign-origin POST `/api/reports/generate` → 403
- [ ] Same-origin fetch from app → 200/401 (not 403)

## Headers
- [ ] `curl -I` shows CSP, HSTS (prod), X-Frame-Options DENY

## Rate limits
- [ ] 31st login attempt in 5 min from same IP → 429
- [ ] Parse-offer spam → 429

## CAPTCHA (production)
- [ ] Sign-up without CAPTCHA token fails when enabled
- [ ] Sign-up with valid token succeeds

## Regression
- [ ] Stripe checkout still works
- [ ] Full report generation still works
- [ ] Parse offer still works
```

- [ ] **Step 2: Link from audit doc and LAUNCH_CHECKLIST**

- [ ] **Step 3: Commit**

```bash
git add docs/audits/security-manual-test-checklist.md docs/LAUNCH_CHECKLIST.md docs/audits/security-review-2026-06-13.md
git commit -m "docs(security): add manual DAST/pen-test checklist"
```

---

## Phase 19 — Final verification

### Task 30: Full verification gate + audit doc update

- [ ] **Step 1: Run all verification commands**

```bash
npm install --legacy-peer-deps
npm run security:check
npm test
npm run lint
npm audit --audit-level=high
npm run build
```

Expected: all pass.

- [ ] **Step 2: Manual smoke** — complete `docs/audits/security-manual-test-checklist.md`

- [ ] **Step 3: Switch CSP to enforcing** (Task 18 Phase B) if Report-Only smoke passed

- [ ] **Step 4: Update audit doc** — add at top of `docs/audits/security-review-2026-06-13.md`:

```markdown
**Implementation plan:** [`docs/superpowers/plans/2026-06-13-security-hardening.md`](../superpowers/plans/2026-06-13-security-hardening.md)  
**Implementation status:** Complete (2026-06-13)  
**Manual test checklist:** [`docs/audits/security-manual-test-checklist.md`](./security-manual-test-checklist.md)
```

- [ ] **Step 5: Final commit**

```bash
git add docs/audits/ next.config.ts
git commit -m "chore(security): complete security hardening — CSP enforced, docs updated"
```

---

## Self-review checklist (100% coverage)

| Audit item | Task(s) | Status |
|------------|---------|--------|
| Open redirect (CRITICAL) | 1–5 | |
| Email redirectTo phishing (HIGH) | 1–5 | |
| Missing security headers (HIGH) | 6 | |
| Content-Security-Policy (HIGH) | 17–18, 30 | |
| API CSRF (HIGH) | 7–8, 28 | |
| Report quota TOCTOU verify | 20 | |
| Report idempotency (optional) | 21 | |
| Redirect loop cookie (LOW) | 5 | |
| Login rate limit (MEDIUM) | 22 | |
| Weak password config (MEDIUM) | 9 | |
| CAPTCHA server + client (MEDIUM) | 9–10, **10b**, 23 | |
| dangerouslySetInnerHTML (MEDIUM) | 11 | |
| API keys in URLs + log audit (MEDIUM) | 12, 24 | |
| Error message leakage (LOW) | 13, 25 | |
| API rate limits — all routes (LOW) | 14–15 | |
| NEXT_PUBLIC service role guard (LOW) | 10, 16 | |
| Dependabot + npm audit CI (INFO) | 16 | |
| DB network restrictions (INFO) | 27 | |
| Hosted Supabase ops (INFO) | 10, 27 | |
| Security regression tests | 28 | |
| DAST manual checklist | 29 | |
| Verified positives (RLS, Stripe webhook, anon key) | No change — regression via Task 30 smoke | |

---

## Execution handoff

**Plan saved to:** `docs/superpowers/plans/2026-06-13-security-hardening.md`

**Recommended execution:** Use **subagent-driven-development** — one fresh subagent per task, spec review between tasks.

**Required skills:**
- All tasks: `test-driven-development`, `verification-before-completion`
- Tasks 7–8, 17–18: `next-best-practices`
- Tasks 9–10, 20, 23, 27: `supabase`
- Task 29–30: `agent-browser` (optional, for manual smoke)

**30 tasks across 19 phases.** Single plan — implement everything before marking launch-ready.
