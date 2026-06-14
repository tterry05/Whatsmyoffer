import { deleteUserAccount } from "@/lib/account/delete-account";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { logger } from "@/lib/logging/logger";
import {
  csrfForbiddenResponse,
  verifySameOriginRequest,
} from "@/lib/security/verify-request-origin";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return csrfForbiddenResponse();
  }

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

  const rl = checkRateLimit(`account-delete:${user.id}`, 3, 60 * 60 * 1000);
  if (!rl.ok) return rateLimitExceededResponse(rl.retryAfterSec);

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
