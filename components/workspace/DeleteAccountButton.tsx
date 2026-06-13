"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

export function DeleteAccountButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleDeleteAccount() {
    if (
      !confirm(
        "Permanently delete your account and all workspaces, offers, and reports? This cannot be undone."
      )
    ) {
      return;
    }

    setError(null);
    startTransition(async () => {
      try {
        const res = await fetch("/api/account/delete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({}),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Delete failed");
        router.push("/");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Delete failed");
      }
    });
  }

  return (
    <>
      {error ? <p className="mt-3 text-sm text-brand-rose">{error}</p> : null}
      <button
        type="button"
        onClick={handleDeleteAccount}
        disabled={pending}
        className="mt-4 rounded-full border border-brand-rose/40 bg-brand-rose/10 px-4 py-2 text-sm font-semibold text-brand-rose transition-colors hover:bg-brand-rose/20 disabled:opacity-50"
      >
        {pending ? "Deleting…" : "Delete my account"}
      </button>
    </>
  );
}
