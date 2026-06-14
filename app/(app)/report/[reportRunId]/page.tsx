import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceEntitlementAction } from "@/app/(app)/workspace/actions";
import { FullReportViewer } from "@/components/report/FullReportViewer";
import { REPORT_PRIVACY_NOTICE } from "@/lib/copy/privacy";
import { shouldShowStaleBanner } from "@/lib/reports/report-state";
import { getOrCreateUserWorkspaceId } from "@/lib/workspace/single-workspace";
import { logger } from "@/lib/logging/logger";
import { isReportSnapshotStructurallyValid } from "@/lib/reports/validate-snapshot";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ reportRunId: string }>;
}

export default async function ReportViewerPage({ params }: PageProps) {
  const { reportRunId } = await params;
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=/report/${reportRunId}`);
  }

  const { data: reportRun, error } = await supabase
    .from("report_runs")
    .select("id, workspace_id, status, run_kind, input_version, report_snapshot, completed_at")
    .eq("id", reportRunId)
    .eq("user_id", user.id)
    .single();

  if (error || !reportRun) {
    notFound();
  }

  const workspaceId = await getOrCreateUserWorkspaceId(supabase, user.id);

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id, name, input_version")
    .eq("id", reportRun.workspace_id)
    .eq("user_id", user.id)
    .single();

  if (!workspace) {
    notFound();
  }

  const entitlement = await getWorkspaceEntitlementAction();
  const snapshot = (reportRun.report_snapshot as Record<string, unknown>) ?? {};

  if (
    reportRun.status === "completed" &&
    !isReportSnapshotStructurallyValid(snapshot)
  ) {
    logger.warn("report_snapshot_invalid", {
      reportRunId,
      workspaceId: reportRun.workspace_id,
      userId: user.id,
    });
  }

  const showStale =
    shouldShowStaleBanner(
      {
        status: reportRun.status,
        inputVersion: reportRun.input_version,
        runKind: reportRun.run_kind,
      },
      { inputVersion: workspace.input_version }
    ) ?? false;

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="font-display text-3xl text-brand-text">Full report</h1>
      <p className="mt-1 text-sm text-brand-muted">
        {reportRun.run_kind.replace("_", " ")} · Input v{reportRun.input_version}
        {reportRun.completed_at
          ? ` · ${new Date(reportRun.completed_at).toLocaleDateString("en-US")}`
          : ""}
      </p>      <p className="mt-3 text-xs leading-6 text-brand-muted">{REPORT_PRIVACY_NOTICE}</p>
      {reportRun.status === "completed" ? (
        <div className="mt-8">
          <FullReportViewer
            snapshot={snapshot}
            workspaceId={workspaceId}
            workspaceName={workspace.name}
            showStale={showStale}
            canRerun={entitlement.active}
          />
        </div>
      ) : (
        <p className="mt-6 text-sm text-brand-muted">
          Report status: {reportRun.status}. Refresh when generation completes.
        </p>
      )}
    </div>
  );
}
