"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { getBrowserSupabaseConfig } from "@/lib/supabase/client-config";

export function AppSignOutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const supabase = useMemo(() => {
    try {
      const config = getBrowserSupabaseConfig();
      if (!config) return null;
      return createBrowserClient(config.url, config.anonKey);
    } catch {
      return null;
    }
  }, []);

  async function handleSignOut() {
    if (!supabase) return;
    setLoading(true);
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={loading || !supabase}
      className="rounded-full border border-white/10 px-3 py-1.5 text-xs font-medium text-brand-muted transition-colors hover:border-brand-rose/30 hover:text-brand-rose disabled:opacity-50"
    >
      {loading ? "Signing out…" : "Sign out"}
    </button>
  );
}
