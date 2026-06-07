import { createAdminClient } from "@/lib/supabase/admin";
import { logger } from "@/lib/logging/logger";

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
    logger.error("delete_account_db_failed", { error: auditError, userId });
    return { success: false, error: auditError.message };
  }

  const { error: completionAuditError } = await admin.from("audit_events").insert({
    user_id: userId,
    event_type: "account_delete_completed",
    metadata: {},
  });

  if (completionAuditError) {
    logger.error("delete_account_db_failed", { error: completionAuditError, userId });
    return { success: false, error: completionAuditError.message };
  }

  const { error: authDeleteError } = await admin.auth.admin.deleteUser(userId);
  if (authDeleteError) {
    logger.error("delete_account_auth_failed", { error: authDeleteError, userId });
    return { success: false, error: authDeleteError.message };
  }

  return { success: true };
}
