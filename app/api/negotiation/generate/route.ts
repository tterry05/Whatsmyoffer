import { fetchActiveDecisionPass } from "@/lib/billing/active-pass";
import { dispatchNegotiationJob } from "@/lib/trigger/dispatch";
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

  try {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rl = checkRateLimit(`negotiation-generate:${user.id}`, 10, 10 * 60 * 1000);
    if (!rl.ok) return rateLimitExceededResponse(rl.retryAfterSec);

    let body: {
      workspaceId?: string;
      targetOfferId?: string;
      tone?: "professional" | "assertive" | "warm";
      audience?: "recruiter" | "hiring_manager" | "hr";
      context?: string;
    };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const { workspaceId, targetOfferId, tone = "professional", audience = "recruiter", context } =
      body;

    if (!workspaceId || !targetOfferId) {
      return NextResponse.json(
        { error: "workspaceId and targetOfferId are required" },
        { status: 400 }
      );
    }

    reqLogger.info("negotiation_generation_requested", {
      workspaceId,
      targetOfferId,
    });

    const { data: workspace, error: workspaceError } = await supabase
      .from("workspaces")
      .select("id, user_id")
      .eq("id", workspaceId)
      .single();

    if (workspaceError || !workspace || workspace.user_id !== user.id) {
      return NextResponse.json({ error: "Workspace not found or unauthorized" }, { status: 404 });
    }

    const activePass = await fetchActiveDecisionPass(supabase, user.id);
    if (!activePass) {
      return NextResponse.json({ error: "No active Decision Pass" }, { status: 402 });
    }

    const result = await dispatchNegotiationJob({
      userId: user.id,
      workspaceId,
      targetOfferId,
      tone,
      audience,
      context,
    });

    return NextResponse.json({
      script: result.script,
      decisionPassId: activePass.id,
    });
  } catch (error) {
    reqLogger.error("negotiation_generation_failed", { error });
    return NextResponse.json(
      { error: "Failed to generate negotiation script", errorId: requestId },
      { status: 500 }
    );
  }
}
