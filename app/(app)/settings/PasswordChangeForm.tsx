"use client";

import { useState } from "react";
import { changePasswordAction } from "@/app/(app)/login/actions";

export function PasswordChangeForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);
    try {
      const result = await changePasswordAction(currentPassword, newPassword);
      if (result.ok) {
        setMessage(result.message ?? "Password updated.");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setError(result.error);
      }
    } catch {
      setError("Failed to update password.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-brand-surface-2 px-3 py-2 text-sm text-brand-text placeholder:text-brand-muted focus:border-brand-gold/40 focus:outline-none";

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-3">
      <input
        className={inputClass}
        type="password"
        placeholder="Current password"
        value={currentPassword}
        onChange={(e) => setCurrentPassword(e.target.value)}
        required
      />
      <input
        className={inputClass}
        type="password"
        placeholder="New password"
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
        required
        minLength={8}
      />
      <input
        className={inputClass}
        type="password"
        placeholder="Confirm new password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        required
        minLength={8}
      />
      {error && (
        <p className="text-sm text-brand-rose">{error}</p>
      )}
      {message && (
        <p className="text-sm text-brand-teal">{message}</p>
      )}
      <button
        type="submit"
        disabled={loading}
        className="rounded-full border border-brand-gold/30 bg-brand-gold/15 px-4 py-2 text-sm font-semibold text-brand-gold disabled:opacity-50"
      >
        {loading ? "Updating..." : "Update password"}
      </button>
    </form>
  );
}
