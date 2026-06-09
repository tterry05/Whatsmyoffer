import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DeleteAccountButton } from "@/components/workspace/DeleteAccountButton";
import { PasswordChangeForm } from "./PasswordChangeForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-lg px-6 py-10">
      <h1 className="font-display text-3xl text-brand-text">Settings</h1>
      <p className="mt-2 text-sm text-brand-muted">Manage your account and data.</p>

      <div className="surface mt-8 rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-brand-text">Account</h2>
        <p className="mt-2 text-sm text-brand-muted">
          Signed in as <span className="text-brand-text">{user.email}</span>
        </p>
      </div>

      <div className="surface mt-6 rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-brand-text">Password</h2>
        <PasswordChangeForm />
      </div>

      <div className="surface mt-6 rounded-2xl border-brand-rose/20 p-5">
        <h2 className="text-sm font-semibold text-brand-rose">Delete all data</h2>
        <p className="mt-2 text-sm text-brand-muted">
          Permanently removes your account, workspaces, offers, reports, and Decision Pass history.
          Backups age out per infrastructure retention policy.
        </p>
        <DeleteAccountButton />
      </div>
    </div>
  );
}
