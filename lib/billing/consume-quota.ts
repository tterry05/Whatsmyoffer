import { consumeReportRun, type DecisionPass } from "@/lib/billing/entitlements";

export interface ReportRunQuotaRow {
  id: string;
  status: string;
  runKind: string;
  consumedQuota: boolean;
  quotaConsumedAt: string | null;
  decisionPassId: string | null;
}

export interface ConsumeQuotaResult {
  consumed: boolean;
  pass: DecisionPass | null;
  reportRun: ReportRunQuotaRow;
}

/**
 * Idempotent quota consumption for a completed full report run.
 * No-ops when consumedQuota is already true or the run did not succeed.
 */
export function consumeQuotaForReportRun(
  reportRun: ReportRunQuotaRow,
  pass: DecisionPass | null
): ConsumeQuotaResult {
  if (
    reportRun.consumedQuota ||
    reportRun.runKind !== "full_report" ||
    reportRun.status !== "completed" ||
    !pass
  ) {
    return { consumed: false, pass, reportRun };
  }

  const updatedPass = consumeReportRun(pass, {
    status: reportRun.status,
    runKind: reportRun.runKind,
  });

  const consumed = updatedPass.reportRunsUsed > pass.reportRunsUsed;

  return {
    consumed,
    pass: consumed ? updatedPass : pass,
    reportRun: consumed
      ? {
          ...reportRun,
          consumedQuota: true,
          quotaConsumedAt: new Date().toISOString(),
        }
      : reportRun,
  };
}
