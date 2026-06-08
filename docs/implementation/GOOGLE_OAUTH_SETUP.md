# Google OAuth via Supabase

> **Full walkthrough:** [`docs/SETUP_GUIDE.md`](../SETUP_GUIDE.md#3-google-oauth-sign-in)

What's My Offer uses **Supabase Auth** for Google sign-in. You configure Google in the Supabase dashboard — no Google client secret is stored in this Next.js repo.

## 1. Google Cloud Console

1. Open [Google Cloud Console](https://console.cloud.google.com/) → APIs & Services → Credentials.
2. Create an **OAuth 2.0 Client ID** (Web application).
3. Add **Authorized JavaScript origins** (app origins, no path):
   - `http://localhost:3000`
   - `https://whatsmyoffer.com`
   - `https://www.whatsmyoffer.com`
4. Add **Authorized redirect URIs** (Supabase callback only — not your Next.js URL):
   - `https://kxhuxzhdnzwelikhxgza.supabase.co/auth/v1/callback`
5. Copy the **Client ID** and **Client secret**.

## 2. Supabase Auth provider

1. Supabase Dashboard → **Authentication** → **Providers** → **Google**.
2. Enable Google and paste the Client ID + Client secret.
3. Save.

## 3. Supabase URL configuration

Authentication → **URL Configuration**:

| Setting | Value |
|---------|-------|
| Site URL | Canonical production origin (e.g. `https://www.whatsmyoffer.com` if DNS serves `www`) |
| Redirect URLs | `http://localhost:3000/auth/callback` |
| | `https://whatsmyoffer.com/auth/callback` |
| | `https://www.whatsmyoffer.com/auth/callback` |
| | `https://whatsmyoffer.app/auth/callback` (if used) |

The app exchanges the OAuth code at `app/auth/callback/route.ts`, then redirects to `/workspace` (or the `next` query param). Session refresh runs in `proxy.ts` via `lib/supabase/proxy.ts`.

## 4. Local test

```bash
npm run dev
```

Open `http://localhost:3000/login` → **Continue with Google**.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| Lands on production `/?code=...` from localhost | Add `http://localhost:3000/auth/callback` to Supabase redirect URLs |
| Redirect loop or `auth_callback_failed` | Add every origin’s `/auth/callback` to Supabase redirect URLs |
| Google error `redirect_uri_mismatch` | Ensure Google Console redirect URI is exactly `https://kxhuxzhdnzwelikhxgza.supabase.co/auth/v1/callback` |
| User created but no `public.users` row | Confirm `on_auth_user_created` trigger exists (initial migration) |
