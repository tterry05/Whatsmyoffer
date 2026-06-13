import { canStartFullReport } from "@/lib/billing/entitlements";
import { reserveFullReportRun } from "@/lib/billing/report-run-quota";
import { dispatchFullReportJob } from "@/lib/trigger/dispatch";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { logger } from "@/lib/logging/logger";
import {
  csrfForbiddenResponse,
  verifySameOriginRequest,
} from "@/lib/security/verify-request-origin";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/security/rate-limit";
import { clientErrorMessage } from "@/lib/errors/sanitize-server-error";

export async function POST(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return csrfForbiddenResponse();
  }

  const requestId = crypto.randomUUID();
  const routeLogger = logger.child({ requestId, route: "api/reports/generate" });

  try {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) {
      throw authError;
    }
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rl = checkRateLimit(`reports-generate:${user.id}`, 5, 10 * 60 * 1000);
    if (!rl.ok) return rateLimitExceededResponse(rl.retryAfterSec);

    let body: { workspaceId?: string };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const workspaceId = body.workspaceId;
    if (!workspaceId) {
      return NextResponse.json({ error: "workspaceId is required" }, { status: 400 });
    }

    routeLogger.info("report_generation_requested", { workspaceId, userId: user.id });

    const { data: workspace, error: workspaceError } = await supabase
      .from("workspaces")
      .select("id, user_id, input_version")
      .eq("id", workspaceId)
      .single();

    if (workspaceError) {
      if (workspaceError.code === "PGRST116") {
        return NextResponse.json({ error: "Workspace not found or unauthorized" }, { status: 404 });
      }
      throw workspaceError;
    }
    if (!workspace || workspace.user_id !== user.id) {
      return NextResponse.json({ error: "Workspace not found or unauthorized" }, { status: 404 });
    }

    const { data: activePass, error: passError } = await supabase
      .from("decision_passes")
      .select("id, status, starts_at, expires_at, report_limit, report_runs_used")
      .eq("user_id", user.id)
      .eq("status", "active")
      .gte("expires_at", new Date().toISOString())
      .order("expires_at", { ascending: false })
      .limit(1)
      .single();

    if (passError) {
      if (passError.code === "PGRST116") {
        return NextResponse.json({ error: "No active Decision Pass" }, { status: 402 });
      }
      throw passError;
    }
    if (!activePass) {
      return NextResponse.json({ error: "No active Decision Pass" }, { status: 402 });
    }

    const entitlement = canStartFullReport({
      status: activePass.status,
      startsAt: activePass.starts_at,
      expiresAt: activePass.expires_at,
      reportLimit: activePass.report_limit,
      reportRunsUsed: activePass.report_runs_used,
    });

    if (!entitlement.ok) {
      routeLogger.warn("quota_exceeded", { userId: user.id, workspaceId });
      return NextResponse.json({ error: entitlement.error, code: entitlement.code }, { status: 402 });
    }

    // Idempotency: return existing in-flight run instead of creating duplicate
    const { data: inFlight } = await supabase
      .from("report_runs")
      .select("id, status")
      .eq("workspace_id", workspaceId)
      .eq("input_version", workspace.input_version)
      .eq("run_kind", "full_report")
      .in("status", ["queued", "running"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (inFlight) {
      routeLogger.info("report_generation_idempotent_return", {
        reportRunId: inFlight.id,
        workspaceId,
      });
      return NextResponse.json({
        reportRunId: inFlight.id,
        status: inFlight.status,
        idempotent: true,
      });
    }

    const reserved = await reserveFullReportRun({
      userId: user.id,
      workspaceId,
      decisionPassId: activePass.id,
      inputVersion: workspace.input_version,
    });

    if (!reserved.ok) {
      const status =
        reserved.code === "quota_exceeded" || reserved.code === "pass_inactive" ? 402 : 500;
      if (status === 402) {
        routeLogger.warn("quota_exceeded", { userId: user.id, workspaceId });
      } else {
        routeLogger.error("quota_reservation_failed", {
          userId: user.id,
          workspaceId,
          code: reserved.code,
          message: reserved.message,
        });
      }
      return NextResponse.json(
        {
          error:
            status === 402
              ? reserved.message
              : "Failed to generate report",
          code: reserved.code === "quota_exceeded" ? "QUOTA_EXCEEDED" : reserved.code,
        },
        { status }
      );
    }

    const dispatch = await dispatchFullReportJob({
      workspaceId,
      reportRunId: reserved.reportRunId,
      userId: user.id,
      decisionPassId: activePass.id,
      inputVersion: workspace.input_version,
    });

    routeLogger.info("report_generation_dispatched", {
      reportRunId: reserved.reportRunId,
      taskId: dispatch.taskId,
    });

    return NextResponse.json({
      reportRunId: reserved.reportRunId,
      status: "queued",
      taskId: dispatch.taskId,
    });
  } catch (error) {
    routeLogger.error("report_generation_failed", { error });
    return NextResponse.json(
      { error: clientErrorMessage("report_generation_failed", error, "Failed to generate report"), errorId: requestId },
      { status: 500 }
    );
  }
}

