import { dispatchParseOfferJob } from "@/lib/trigger/dispatch";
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
  const reqLogger = logger.child({ requestId });

  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(`parse-offer:${user.id}`, 10, 10 * 60 * 1000);
  if (!rl.ok) return rateLimitExceededResponse(rl.retryAfterSec);

  let body: { text?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const text = body.text?.trim();
  if (!text) {
    return NextResponse.json({ error: "Offer text is required" }, { status: 400 });
  }

  reqLogger.info("offer_parsing_started", { textLength: text.length });

  try {
    const { parsed, metadata } = await dispatchParseOfferJob({
      userId: user.id,
      text,
    });

    const fieldsCount = parsed?.fields ? Object.keys(parsed.fields).length : 0;

    reqLogger.info("offer_parsing_completed", {
      model: metadata?.model ?? "unknown",
      fieldsCount,
    });

    return NextResponse.json({
      parsed,
      metadata,
    });
  } catch (error) {
    reqLogger.error("offer_parsing_failed", { error });
    return NextResponse.json(
      { error: "Failed to parse offer", errorId: requestId },
      { status: 500 }
    );
  }
}
