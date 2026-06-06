import { isDecisionPassActive } from "@/lib/billing/entitlements";
import type { createClient } from "@/lib/supabase/server";

type SupabaseServerClient = ReturnType<typeof createClient>;

export interface ActiveDecisionPassRow {
  id: string;
  status: string;
  starts_at: string;
  expires_at: string;
  report_limit?: number;
  report_runs_used?: number;
}

export async function fetchActiveDecisionPass(
  supabase: SupabaseServerClient,
  userId: string
): Promise<ActiveDecisionPassRow | null> {
  const { data: activePass } = await supabase
    .from("decision_passes")
    .select("id, status, starts_at, expires_at, report_limit, report_runs_used")
    .eq("user_id", userId)
    .eq("status", "active")
    .gte("expires_at", new Date().toISOString())
    .order("expires_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (
    !activePass ||
    !isDecisionPassActive({
      status: activePass.status,
      startsAt: activePass.starts_at,
      expiresAt: activePass.expires_at,
    })
  ) {
    return null;
  }

  return activePass;
}
