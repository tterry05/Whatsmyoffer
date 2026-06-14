"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";

import { authInputClass } from "@/components/workspace/AuthPageShell";

type WaitlistFormProps = {
  source?: string;
  className?: string;
};

export function WaitlistForm({ source = "early-access", className }: WaitlistFormProps) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source }),
      });

      const payload = (await response.json()) as { error?: string; message?: string };

      if (!response.ok) {
        setError(payload.error ?? "Something went wrong. Please try again.");
        return;
      }

      setMessage(payload.message ?? "You're on the list. We'll email you when we launch.");
      setEmail("");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={className}>
      {error ? (
        <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      ) : null}
      {message ? (
        <div className="mb-4 rounded-xl border border-brand-teal/30 bg-brand-teal/10 p-4 text-sm text-brand-teal">
          {message}
        </div>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="flex-1">
          <input
            id="waitlist-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className={authInputClass}
            placeholder="you@company.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={loading}
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-gold px-6 py-2.5 text-sm font-semibold text-brand-ink transition-colors hover:bg-brand-gold-soft disabled:opacity-50"
        >
          {loading ? "Joining..." : "Join waitlist"}
          <ArrowRight className="size-4" />
        </button>
      </div>
    </form>
  );
}
