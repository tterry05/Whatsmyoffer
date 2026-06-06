import { createAdminClient } from "@/lib/supabase/admin";

export interface DeleteAccountResult {
  success: boolean;
  error?: string;
}

export async function deleteUserAccount(userId: string): Promise<DeleteAccountResult> {
  if (!userId) {
    return { success: false, error: "Missing user ID" };
  }

  const admin = createAdminClient();

  const { error: auditError } = await admin.from("audit_events").insert({
    user_id: userId,
    event_type: "account_delete_requested",
    metadata: {},
  });

  if (auditError) {
    return { success: false, error: auditError.message };
  }

  const { error: authDeleteError } = await admin.auth.admin.deleteUser(userId);
  if (authDeleteError) {
    return { success: false, error: authDeleteError.message };
  }

  const { error: completionAuditError } = await admin.from("audit_events").insert({
    user_id: userId,
    event_type: "account_delete_completed",
    metadata: {},
  });

  if (completionAuditError) {
    return { success: false, error: completionAuditError.message };
  }

  return { success: true };
}
