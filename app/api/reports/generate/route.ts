import { canStartFullReport } from "@/lib/billing/entitlements";
import { reserveFullReportRun } from "@/lib/billing/report-run-quota";
import { dispatchFullReportJob } from "@/lib/trigger/dispatch";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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

  const { data: workspace, error: workspaceError } = await supabase
    .from("workspaces")
    .select("id, user_id, input_version")
    .eq("id", workspaceId)
    .single();

  if (workspaceError || !workspace || workspace.user_id !== user.id) {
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

  if (passError || !activePass) {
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
    return NextResponse.json({ error: entitlement.error, code: entitlement.code }, { status: 402 });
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
    return NextResponse.json(
      {
        error: reserved.message,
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

  return NextResponse.json({
    reportRunId: reserved.reportRunId,
    status: "queued",
    taskId: dispatch.taskId,
  });
}
