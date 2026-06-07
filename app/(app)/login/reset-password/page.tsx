"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { AuthPageShell, authInputClass } from "@/components/workspace/AuthPageShell";
import { PasswordRequirementsHint } from "@/components/workspace/PasswordRequirementsHint";
import { validatePassword } from "@/lib/auth/password-policy";
import { getBrowserSupabaseConfig } from "@/lib/supabase/client-config";
import { updatePasswordAction } from "../actions";

function ResetPasswordForm() {
  const supabaseConfig = useMemo(() => getBrowserSupabaseConfig(), []);
  const supabase = useMemo(
    () =>
      supabaseConfig
        ? createBrowserClient(supabaseConfig.url, supabaseConfig.anonKey)
        : null,
    [supabaseConfig]
  );
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(() => Boolean(supabase));
  const [hasSession, setHasSession] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;

    void supabase.auth.getSession().then(({ data: { session } }) => {
      setHasSession(!!session);
      setCheckingSession(false);
    });
  }, [supabase]);

  if (!supabase) {
    return (
      <AuthPageShell title="Choose a new password" subtitle="Authentication is not configured.">
        <p className="text-center text-sm text-brand-muted">
          Set Supabase environment variables and restart the app.
        </p>
      </AuthPageShell>
    );
  }

  if (checkingSession) {
    return (
      <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center text-sm text-brand-muted">
        Verifying reset link...
      </div>
    );
  }

  if (!hasSession) {
    return (
      <AuthPageShell
        title="Reset link expired"
        subtitle="Open the link from your email again, or request a new one."
        backHref="/login/forgot-password"
        backLabel="Request a new reset link"
      >
        <p className="text-center text-sm text-brand-muted">
          Password reset links are single-use and expire.{" "}
          <Link href="/login/forgot-password" className="text-brand-gold hover:underline">
            Send another email
          </Link>{" "}
          if you still need to reset your password.
        </p>
      </AuthPageShell>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const validation = validatePassword(password);
    if (!validation.ok) {
      setError(validation.message);
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    const result = await updatePasswordAction(password);

    if (!result.ok) {
      setError(result.error);
      setLoading(false);
      return;
    }

    setMessage("Password updated. Redirecting to your workspace...");
    router.push("/workspace");
    router.refresh();
  };

  return (
    <AuthPageShell
      title="Choose a new password"
      subtitle="Enter a new password for your account."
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
        <div className="space-y-4">
          <div>
            <label htmlFor="new-password" className="sr-only">
              New password
            </label>
            <input
              id="new-password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              aria-describedby="password-requirements"
              className={authInputClass}
              placeholder="New password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <PasswordRequirementsHint />
          </div>
          <div>
            <label htmlFor="confirm-password" className="sr-only">
              Confirm new password
            </label>
            <input
              id="confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              className={authInputClass}
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="flex w-full justify-center rounded-full border border-brand-gold/40 bg-brand-gold/20 px-4 py-2.5 text-sm font-semibold text-brand-gold transition-colors hover:bg-brand-gold/30 disabled:opacity-50"
        >
          {loading ? "Saving..." : "Update password"}
        </button>
      </form>
      <p className="text-center text-sm text-brand-muted">
        <Link href="/login" className="text-brand-gold hover:underline">
          Back to sign in
        </Link>
      </p>
    </AuthPageShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center text-sm text-brand-muted">
          Loading...
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
