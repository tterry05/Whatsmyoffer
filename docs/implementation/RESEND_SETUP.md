# Resend + Supabase Auth email

> **Full walkthrough:** [`docs/SETUP_GUIDE.md`](../SETUP_GUIDE.md#16-resend-auth-email-via-supabase-smtp)

What's My Offer does **not** send auth email from Next.js. Supabase Auth handles sign-up confirmation and password reset via **custom SMTP → Resend**. No `.env` or application code changes are required.

## Resend

1. [resend.com](https://resend.com) → add and **verify** your domain (DNS: SPF/DKIM).
2. **API Keys** → create key (`re_...`) with sending access on that domain.

## Supabase SMTP

**Authentication** → **SMTP Settings** → Enable custom SMTP:

| Field | Value |
|-------|-------|
| Sender email | `noreply@yourdomain.com` |
| Sender name | `What's My Offer` |
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | Resend API key (`re_...`) |

## Also configure

- **Authentication** → **Rate Limits** — raise email cap (default ~30/h after custom SMTP).
- **Authentication** → **URL Configuration** — `Site URL` + `/auth/callback` redirect URLs (same as OAuth).
- **Authentication** → **Email Templates** — optional branding for confirm signup / reset password.

## Test

- **Sign up:** `/login` → sign up → email arrives via Resend → link opens → `/auth/callback` → workspace.
- **Password reset:** `/login/forgot-password` → reset email → `/auth/callback?next=/login/reset-password` → set new password → workspace.

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `Error sending confirmation mail` | Domain not verified in Resend |
| No emails in Resend logs | Wrong SMTP host/port; API key not in Password field |
| ~30 emails then silence | Increase Supabase email rate limit |

Reference: [Resend Supabase SMTP docs](https://resend.com/docs/send-with-supabase-smtp)
