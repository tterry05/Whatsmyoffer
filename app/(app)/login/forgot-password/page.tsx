"use client";

import { Suspense, useMemo, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { AuthPageShell, authInputClass } from "@/components/workspace/AuthPageShell";
import { getBrowserSupabaseConfig } from "@/lib/supabase/client-config";

function ForgotPasswordForm() {
  const supabaseConfig = useMemo(() => getBrowserSupabaseConfig(), []);
  const supabase = useMemo(
    () =>
      supabaseConfig
        ? createBrowserClient(supabaseConfig.url, supabaseConfig.anonKey)
        : null,
    [supabaseConfig]
  );

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  if (!supabase) {
    return (
      <AuthPageShell title="Reset your password" subtitle="Authentication is not configured.">
        <p className="text-center text-sm text-brand-muted">
          Set Supabase environment variables and restart the app.
        </p>
      </AuthPageShell>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

    const { error: authError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent("/login/reset-password")}`,
    });

    if (authError) {
      setError(authError.message);
    } else {
      setMessage(
        "If an account exists for that email, we sent a link to reset your password. Check your inbox."
      );
    }
    setLoading(false);
  };

  return (
    <AuthPageShell
      title="Reset your password"
      subtitle="Enter your email and we will send you a link to choose a new password."
      backHref="/login"
    >
      <form className="space-y-6" onSubmit={handleSubmit}>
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
        <div>
          <label htmlFor="reset-email" className="sr-only">
            Email address
          </label>
          <input
            id="reset-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className={authInputClass}
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="flex w-full justify-center rounded-full border border-brand-gold/40 bg-brand-gold/20 px-4 py-2.5 text-sm font-semibold text-brand-gold transition-colors hover:bg-brand-gold/30 disabled:opacity-50"
        >
          {loading ? "Sending..." : "Send reset link"}
        </button>
      </form>
    </AuthPageShell>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center text-sm text-brand-muted">
          Loading...
        </div>
      }
    >
      <ForgotPasswordForm />
    </Suspense>
  );
}
