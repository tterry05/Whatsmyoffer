"use client";

import { useState, Suspense, useMemo } from "react";
import Link from "next/link";
import { createBrowserClient } from "@supabase/ssr";
import { useRouter, useSearchParams } from "next/navigation";
import { getBrowserSupabaseConfig } from "@/lib/supabase/client-config";

const inputClass =
  "w-full rounded-xl border border-white/10 bg-brand-surface-2 px-3 py-2.5 text-sm text-brand-text placeholder:text-brand-muted focus:border-brand-gold/40 focus:outline-none";

function LoginForm() {
  const supabaseConfig = useMemo(() => getBrowserSupabaseConfig(), []);
  const supabase = useMemo(
    () =>
      supabaseConfig
        ? createBrowserClient(supabaseConfig.url, supabaseConfig.anonKey)
        : null,
    [supabaseConfig]
  );
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/workspace";
  const callbackError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    callbackError === "auth_callback_failed"
      ? "Google sign-in could not be completed. Check Supabase Google OAuth settings."
      : null
  );
  const [message, setMessage] = useState<string | null>(null);

  if (!supabase) {
    return (
      <div className="surface w-full max-w-md space-y-4 rounded-2xl p-8">
        <h2 className="text-center font-display text-xl text-brand-text">
          Authentication is not configured
        </h2>
        <p className="text-center text-sm text-brand-muted">
          Set <code className="text-xs text-brand-gold">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code className="text-xs text-brand-gold">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in your
          environment, then restart the app.
        </p>
      </div>
    );
  }

  const authRedirectOrigin =
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
    } else {
      router.push(next);
      router.refresh();
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    const { error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${authRedirectOrigin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });

    if (authError) {
      setError(authError.message);
    } else {
      setMessage("Success! Please check your email to confirm your account.");
    }
    setLoading(false);
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    setMessage(null);

    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${authRedirectOrigin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
    }
  };

  return (
    <div className="surface w-full max-w-md space-y-8 rounded-2xl p-8">
      <div>
        <Link href="/" className="mb-6 inline-flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-brand-gold/25 bg-brand-gold/10 font-display text-sm font-semibold text-brand-gold">
            W
          </span>
          <span className="font-display text-[15px] tracking-tight text-brand-text">
            What&apos;s My Offer
          </span>
        </Link>
        <h2 className="font-display text-3xl tracking-tight text-brand-text">
          Sign in to your workspace
        </h2>
        <p className="mt-2 text-sm text-brand-muted">
          Compare offers, run reports, and negotiate from strength.
        </p>
      </div>

      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={loading}
        className="flex w-full items-center justify-center gap-3 rounded-xl border border-white/10 bg-brand-surface-2 px-4 py-2.5 text-sm font-medium text-brand-text transition-colors hover:border-white/20 disabled:opacity-50"
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
            fill="#4285F4"
          />
          <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#34A853"
          />
          <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            fill="#FBBC05"
          />
          <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            fill="#EA4335"
          />
        </svg>
        Continue with Google
      </button>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-white/10" />
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="bg-brand-surface px-2 text-brand-muted">or use email</span>
        </div>
      </div>

      <form className="space-y-6" onSubmit={handleLogin}>
        {error ? (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
          </div>
        ) : null}
        {message ? (
          <div className="rounded-xl border border-brand-teal/30 bg-brand-teal/10 p-4 text-sm text-brand-teal">
            {message}
          </div>
        ) : null}
        <div className="space-y-4">
          <div>
            <label htmlFor="email-address" className="sr-only">
              Email address
            </label>
            <input
              id="email-address"
              name="email"
              type="email"
              autoComplete="email"
              required
              className={inputClass}
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="password" className="sr-only">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className={inputClass}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="submit"
            disabled={loading}
            className="flex w-full justify-center rounded-full border border-brand-gold/40 bg-brand-gold/20 px-4 py-2.5 text-sm font-semibold text-brand-gold transition-colors hover:bg-brand-gold/30 disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
          <button
            type="button"
            onClick={handleSignUp}
            disabled={loading}
            className="flex w-full justify-center rounded-full border border-white/10 bg-brand-surface-2 px-4 py-2.5 text-sm font-medium text-brand-text transition-colors hover:border-white/20 disabled:opacity-50"
          >
            Sign up
          </button>
        </div>
      </form>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] flex-col items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
      <Suspense
        fallback={
          <div className="surface flex w-full max-w-md items-center justify-center rounded-2xl p-8">
            <div className="text-sm text-brand-muted">Loading login page...</div>
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </div>
  );
}
