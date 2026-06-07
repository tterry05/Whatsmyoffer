import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logging/logger";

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
  logger.info("quota_check_started", { userId: input.userId, workspaceId: input.workspaceId, decisionPassId: input.decisionPassId });
  const supabase = input.useAdminClient ? createAdminClient() : createClient();

  const { data, error } = await supabase.rpc("reserve_full_report_run", {
    p_user_id: input.userId,
    p_workspace_id: input.workspaceId,
    p_decision_pass_id: input.decisionPassId,
    p_input_version: input.inputVersion,
    p_provider_metadata: input.providerMetadata ?? { source: "api/reports/generate" },
  });

  if (error) {
    const mapped = mapReserveError(error.message);
    if (mapped.code === "quota_exceeded") {
      logger.warn("quota_exceeded", { userId: input.userId, workspaceId: input.workspaceId, decisionPassId: input.decisionPassId });
    } else {
      logger.error("quota_reservation_failed", { userId: input.userId, workspaceId: input.workspaceId, decisionPassId: input.decisionPassId, error: error.message });
    }
    return mapped;
  }

  if (typeof data !== "string") {
    logger.error("quota_reservation_failed", { userId: input.userId, workspaceId: input.workspaceId, decisionPassId: input.decisionPassId, error: "Invalid report run id returned from RPC" });
    return { ok: false, code: "unknown", message: "Invalid report run id returned from RPC" };
  }

  logger.info("quota_reserved", { reportRunId: data, userId: input.userId, workspaceId: input.workspaceId, decisionPassId: input.decisionPassId });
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
  logger.info("quota_consume_started", { reportRunId: input.reportRunId, decisionPassId: input.decisionPassId });
  const supabase = createAdminClient();

  try {
    const { data, error } = await supabase.rpc("consume_full_report_quota", {
      p_report_run_id: input.reportRunId,
      p_decision_pass_id: input.decisionPassId,
      p_user_id: input.userId,
    });

    if (error) {
      throw new Error(error.message);
    }

    const payload = (data ?? {}) as { consumed?: boolean; report_runs_used?: number };
    if (payload.consumed !== true) {
      logger.error("quota_consumption_failed", { reportRunId: input.reportRunId, decisionPassId: input.decisionPassId, error: "RPC returned consumed: false" });
    } else {
      logger.info("quota_consumed", { reportRunId: input.reportRunId, decisionPassId: input.decisionPassId });
    }

    return {
      consumed: payload.consumed === true,
      reportRunsUsed: payload.report_runs_used ?? 0,
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : "Unknown error";
    logger.error("quota_consumption_failed", { reportRunId: input.reportRunId, decisionPassId: input.decisionPassId, error: errMsg });
    throw err;
  }
}
