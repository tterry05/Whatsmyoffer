import { deleteUserAccount } from "@/lib/account/delete-account";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { logger } from "@/lib/logging/logger";

export async function POST() {
  const requestId = crypto.randomUUID();
  const routeLogger = logger.child({ requestId, route: "api/account/delete" });

  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  routeLogger.info("account_deletion_started", { userId: user.id });

  try {
    const result = await deleteUserAccount(user.id, { correlationId: requestId });
    if (!result.success) {
      routeLogger.error("account_deletion_failed", { error: result.error });
      return NextResponse.json({ error: "Failed to delete account", errorId: requestId }, { status: 500 });
    }

    routeLogger.info("account_deletion_completed");
    return NextResponse.json({ deleted: true });
  } catch (error) {
    routeLogger.error("account_deletion_failed", { error });
    return NextResponse.json({ error: "Failed to delete account", errorId: requestId }, { status: 500 });
  }
}
