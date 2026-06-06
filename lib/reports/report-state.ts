export interface WorkspaceInputState {
  inputVersion: number;
}

export interface ReportRunState {
  status: "queued" | "running" | "completed" | "failed" | "cancelled";
  inputVersion: number;
  runKind: "teaser" | "full_report" | "negotiation" | "ai_export";
}

export function isReportStale(
  report: Pick<ReportRunState, "inputVersion" | "status" | "runKind">,
  workspace: WorkspaceInputState
): boolean {
  if (report.runKind !== "full_report" || report.status !== "completed") {
    return false;
  }
  return report.inputVersion < workspace.inputVersion;
}

export function shouldShowStaleBanner(
  latestCompletedFullReport: ReportRunState | null,
  workspace: WorkspaceInputState
): boolean {
  if (!latestCompletedFullReport) {
    return false;
  }
  return isReportStale(latestCompletedFullReport, workspace);
}

export function nextInputVersion(currentVersion: number): number {
  return currentVersion + 1;
}
