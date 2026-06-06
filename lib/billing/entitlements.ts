/**
 * WARNING: Race conditions in quota validation and incrementing.
 * When validating quota or incrementing report_runs_used during concurrent report generation,
 * you MUST lock the corresponding decision pass row using:
 *
 *   SELECT ... FOR UPDATE on decision_passes
 *
 * inside a database transaction BEFORE calling these validation helpers and updating the quota.
 * This prevents two concurrent requests from both seeing reportRunsUsed < reportLimit
 * and bypassing the check, exceeding the quota.
 */

export interface DecisionPass {
  status: "pending" | "active" | "expired" | "refunded" | "cancelled";
  startsAt: Date | string | null;
  expiresAt: Date | string | null;
  reportLimit: number;
  reportRunsUsed: number;
}

export type EntitlementResult =
  | { ok: true }
  | { ok: false; error: string; code: "PASS_INACTIVE" | "QUOTA_EXCEEDED" };

/**
 * Checks if a Decision Pass is active for a given comparison date.
 * A pass is active if its status is 'active' and the comparison date is within
 * the startsAt and expiresAt bounds (inclusive).
 */
export function isDecisionPassActive(
  pass: Pick<DecisionPass, "status" | "startsAt" | "expiresAt">,
  comparisonDate: Date = new Date()
): boolean {
  if (pass.status !== "active") {
    return false;
  }
  if (!pass.startsAt || !pass.expiresAt) {
    return false;
  }
  const start = typeof pass.startsAt === "string" ? new Date(pass.startsAt) : pass.startsAt;
  const expire = typeof pass.expiresAt === "string" ? new Date(pass.expiresAt) : pass.expiresAt;

  return comparisonDate >= start && comparisonDate <= expire;
}

/**
 * Validates if a user can start generating a full report.
 * Checks that their decision pass is active and they have remaining quota.
 */
export function canStartFullReport(
  pass: DecisionPass,
  comparisonDate: Date = new Date()
): EntitlementResult {
  if (!isDecisionPassActive(pass, comparisonDate)) {
    return {
      ok: false,
      error: "Decision pass is not active",
      code: "PASS_INACTIVE",
    };
  }

  if (pass.reportRunsUsed >= pass.reportLimit) {
    return {
      ok: false,
      error: "Report quota has been reached",
      code: "QUOTA_EXCEEDED",
    };
  }

  return { ok: true };
}

/**
 * Increments quota usage if the report run completed successfully.
 * Only full reports ('full_report') consume quota when status is 'completed'.
 *
 * Note: AI export and negotiation runs do not consume full report quota.
 */
export function consumeReportRun<T extends DecisionPass>(
  pass: T,
  reportRun: { status: string; runKind?: string }
): T {
  if (
    reportRun.status === "completed" &&
    (reportRun.runKind === undefined || reportRun.runKind === "full_report")
  ) {
    return {
      ...pass,
      reportRunsUsed: pass.reportRunsUsed + 1,
    };
  }
  return pass;
}
