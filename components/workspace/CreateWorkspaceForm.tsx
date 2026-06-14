"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createWorkspaceAction } from "@/app/(app)/workspace/actions";

export function CreateWorkspaceForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        const workspace = await createWorkspaceAction({ name });
        router.push(`/workspace/${workspace.id}`);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to create workspace");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="surface rounded-2xl p-5">
      <h2 className="font-display text-lg text-brand-text">New decision workspace</h2>
      <p className="mt-1 text-sm text-brand-muted">
        One workspace per offer decision cycle — current job plus up to five new offers.
      </p>
      {error ? (
        <p className="mt-3 rounded-lg border border-brand-rose/30 bg-brand-rose/10 px-3 py-2 text-sm text-brand-rose">
          {error}
        </p>
      ) : null}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Spring 2026 offers"
          required
          className="flex-1 rounded-xl border border-white/10 bg-brand-surface-2 px-4 py-2.5 text-sm text-brand-text placeholder:text-brand-muted focus:border-brand-gold/40 focus:outline-none"
        />
        <button
          type="submit"
          disabled={pending || !name.trim()}
          className="rounded-full border border-brand-gold/30 bg-brand-gold/15 px-5 py-2.5 text-sm font-semibold text-brand-gold transition-colors hover:bg-brand-gold/25 disabled:opacity-50"
        >
          {pending ? "Creating…" : "Create workspace"}
        </button>
      </div>
    </form>
  );
}
