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
