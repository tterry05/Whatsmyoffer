"use client";

import { useState } from "react";
import { ArrowRight, Check, Lock } from "lucide-react";

type FormState = "idle" | "submitting" | "success" | "error";

export function WaitlistForm() {
  const [state, setState] = useState<FormState>("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const email = String(formData.get("email") ?? "").trim();

    setState("submitting");
    setMessage("");

    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error ?? "Unable to join the waitlist right now.");
      }

      form.reset();
      setState("success");
      setMessage("You're on the list. We'll reach out when your seat opens.");
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "Something went wrong. Try again.");
    }
  }

  if (state === "success") {
    return (
      <div className="mt-8 rounded-[24px] border border-brand-gold/20 bg-brand-gold/8 px-6 py-8 text-center">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-brand-gold/15 text-brand-gold">
          <Check className="size-5" aria-hidden />
        </div>
        <p className="mt-4 text-sm leading-7 text-brand-text">{message}</p>
      </div>
    );
  }

  return (
    <>
      <form className="mt-8 flex flex-col gap-3 sm:flex-row" onSubmit={handleSubmit}>
        <label htmlFor="waitlist-email" className="sr-only">
          Email address
        </label>
        <input
          id="waitlist-email"
          type="email"
          name="email"
          required
          autoComplete="email"
          placeholder="your@email.com"
          disabled={state === "submitting"}
          className="flex-1 rounded-full border border-white/12 bg-white/6 px-5 py-3.5 text-sm text-brand-text placeholder:text-white/35 focus:border-brand-gold/40 focus:bg-white/9 focus:outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={state === "submitting"}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-gold px-7 py-3.5 text-sm font-semibold text-brand-ink transition-all hover:-translate-y-0.5 hover:bg-brand-gold-soft disabled:cursor-not-allowed disabled:opacity-60"
        >
          {state === "submitting" ? "Submitting…" : "Request access"}
          <ArrowRight className="size-4" aria-hidden />
        </button>
      </form>

      {state === "error" ? (
        <p className="mt-3 text-sm text-brand-rose" role="alert">
          {message}
        </p>
      ) : null}

      <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-white/35">
        <Lock className="size-3" aria-hidden />
        No spam. No sharing. Unsubscribe anytime.
      </p>
    </>
  );
}
