import type { SupabaseClient } from "@supabase/supabase-js";

const DEFAULT_WORKSPACE_NAME = "My offer decision";

/**
 * Returns the user's sole workspace id, creating it if missing.
 * v1 invariant: one workspace per user.
 */
export async function getOrCreateUserWorkspaceId(
  supabase: SupabaseClient,
  userId: string,
  name = DEFAULT_WORKSPACE_NAME
): Promise<string> {
  const { data: existing, error: readError } = await supabase
    .from("workspaces")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();

  if (readError) {
    throw new Error(readError.message);
  }

  if (existing?.id) {
    return existing.id;
  }

  const { data: created, error: insertError } = await supabase
    .from("workspaces")
    .insert({ user_id: userId, name })
    .select("id")
    .single();

  if (insertError || !created) {
    throw new Error(insertError?.message ?? "Failed to create workspace");
  }

  return created.id;
}
