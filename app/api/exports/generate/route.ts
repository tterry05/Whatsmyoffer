import { fetchActiveDecisionPass } from "@/lib/billing/active-pass";
import { dispatchAiExportJob } from "@/lib/trigger/dispatch";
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

    const rl = checkRateLimit(`exports-generate:${user.id}`, 10, 10 * 60 * 1000);
    if (!rl.ok) return rateLimitExceededResponse(rl.retryAfterSec);

    let body: {
      workspaceId?: string;
      reportRunId?: string;
      format?: "summary_pdf" | "comparison_table" | "negotiation_brief";
    };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const { workspaceId, reportRunId, format = "summary_pdf" } = body;

    if (!workspaceId || !reportRunId) {
      return NextResponse.json(
        { error: "workspaceId and reportRunId are required" },
        { status: 400 }
      );
    }

    reqLogger.info("export_generation_requested", {
      workspaceId,
      reportRunId,
      format,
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

    const { data: reportRun, error: reportError } = await supabase
      .from("report_runs")
      .select("id, status, run_kind, report_snapshot, workspace_id")
      .eq("id", reportRunId)
      .eq("user_id", user.id)
      .eq("workspace_id", workspaceId)
      .single();

    if (reportError || !reportRun) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    if (reportRun.status !== "completed" || reportRun.run_kind !== "full_report") {
      return NextResponse.json(
        { error: "AI export requires a completed full report" },
        { status: 400 }
      );
    }

    const artifact = await dispatchAiExportJob({
      userId: user.id,
      workspaceId,
      reportRunId,
      format,
      reportSnapshot: (reportRun.report_snapshot as Record<string, unknown>) ?? {},
    });

    return NextResponse.json({
      content: artifact.content,
      format: artifact.format,
      decisionPassId: activePass.id,
    });
  } catch (error) {
    reqLogger.error("export_generation_failed", { error });
    return NextResponse.json(
      { error: "Failed to generate export", errorId: requestId },
      { status: 500 }
    );
  }
}
