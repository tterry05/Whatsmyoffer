import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type ReserveReportRunErrorCode =
  | "pass_not_found"
  | "pass_inactive"
  | "quota_exceeded"
  | "workspace_not_found"
  | "unknown";

export interface ReserveReportRunResult {
  ok: true;
  reportRunId: string;
}

export interface ReserveReportRunError {
  ok: false;
  code: ReserveReportRunErrorCode;
  message: string;
}

function mapReserveError(message: string): ReserveReportRunError {
  const normalized = message.toLowerCase();
  if (normalized.includes("pass_not_found")) {
    return { ok: false, code: "pass_not_found", message };
  }
  if (normalized.includes("pass_inactive")) {
    return { ok: false, code: "pass_inactive", message };
  }
  if (normalized.includes("quota_exceeded")) {
    return { ok: false, code: "quota_exceeded", message };
  }
  if (normalized.includes("workspace_not_found")) {
    return { ok: false, code: "workspace_not_found", message };
  }
  return { ok: false, code: "unknown", message };
}

/**
 * Atomically reserves a full report run under row lock on the decision pass.
 */
export async function reserveFullReportRun(input: {
  userId: string;
  workspaceId: string;
  decisionPassId: string;
  inputVersion: number;
  providerMetadata?: Record<string, unknown>;
  useAdminClient?: boolean;
}): Promise<ReserveReportRunResult | ReserveReportRunError> {
  const supabase = input.useAdminClient ? createAdminClient() : createClient();

  const { data, error } = await supabase.rpc("reserve_full_report_run", {
    p_user_id: input.userId,
    p_workspace_id: input.workspaceId,
    p_decision_pass_id: input.decisionPassId,
    p_input_version: input.inputVersion,
    p_provider_metadata: input.providerMetadata ?? { source: "api/reports/generate" },
  });

  if (error) {
    return mapReserveError(error.message);
  }

  if (typeof data !== "string") {
    return { ok: false, code: "unknown", message: "Invalid report run id returned from RPC" };
  }

  return { ok: true, reportRunId: data };
}

export interface ConsumeQuotaRpcResult {
  consumed: boolean;
  reportRunsUsed: number;
}

/**
 * Atomically marks quota consumed for a completed full report run.
 */
export async function consumeFullReportQuota(input: {
  reportRunId: string;
  decisionPassId: string;
  userId: string;
}): Promise<ConsumeQuotaRpcResult> {
  const supabase = createAdminClient();

  const { data, error } = await supabase.rpc("consume_full_report_quota", {
    p_report_run_id: input.reportRunId,
    p_decision_pass_id: input.decisionPassId,
    p_user_id: input.userId,
  });

  if (error) {
    throw new Error(error.message);
  }

  const payload = (data ?? {}) as { consumed?: boolean; report_runs_used?: number };
  return {
    consumed: payload.consumed === true,
    reportRunsUsed: payload.report_runs_used ?? 0,
  };
}
