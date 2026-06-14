import { createAdminClient } from "@/lib/supabase/admin";
import { logger } from "@/lib/logging/logger";

export interface DeleteAccountResult {
  success: boolean;
  error?: string;
}

export async function deleteUserAccount(
  userId: string,
  options?: { correlationId?: string }
): Promise<DeleteAccountResult> {
  if (!userId) {
    return { success: false, error: "Missing user ID" };
  }

  const log = logger.child({
    correlationId: options?.correlationId,
    userId,
  });

  const admin = createAdminClient();

  const { error: auditError } = await admin.from("audit_events").insert({
    user_id: userId,
    event_type: "account_delete_requested",
    metadata: {},
  });

  if (auditError) {
    log.error("delete_account_db_failed", { error: auditError });
    return { success: false, error: auditError.message };
  }

  const { error: completionAuditError } = await admin.from("audit_events").insert({
    user_id: userId,
    event_type: "account_delete_completed",
    metadata: {},
  });

  if (completionAuditError) {
    log.error("delete_account_db_failed", { error: completionAuditError });
    // Compensate database state: delete the requested event
    await admin
      .from("audit_events")
      .delete()
      .eq("user_id", userId)
      .eq("event_type", "account_delete_requested");
    return { success: false, error: completionAuditError.message };
  }

  const { error: authDeleteError } = await admin.auth.admin.deleteUser(userId);
  if (authDeleteError) {
    log.error("delete_account_auth_failed", { error: authDeleteError });
    // Compensate database state: delete both requested and completed events
    await admin
      .from("audit_events")
      .delete()
      .eq("user_id", userId)
      .in("event_type", ["account_delete_requested", "account_delete_completed"]);
    return { success: false, error: authDeleteError.message };
  }

  return { success: true };
}
