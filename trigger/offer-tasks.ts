import { consumeQuotaForReportRun } from "@/lib/billing/consume-quota";
import { createProductionEnrichmentProvider } from "@/lib/enrichment/providers";
import {
  HARD_FAIL_CATEGORIES,
  type EnrichmentCategory,
  type EnrichmentProvider,
} from "@/lib/enrichment/providers";
import { createAdminClient } from "@/lib/supabase/admin";

export interface ReportRunRecord {
  id: string;
  status: string;
  runKind: string;
  consumedQuota: boolean;
  quotaConsumedAt: string | null;
  decisionPassId: string | null;
  reportSnapshot: Record<string, unknown>;
}

export interface DecisionPassRecord {
  status: "pending" | "active" | "expired" | "refunded" | "cancelled";
  startsAt: string | null;
  expiresAt: string | null;
  reportLimit: number;
  reportRunsUsed: number;
}

export interface FullReportTaskInput {
  workspaceId: string;
  reportRunId: string;
  companyName: string;
  city?: string;
  state?: string;
  reportRun: ReportRunRecord;
  decisionPass: DecisionPassRecord | null;
  enrichmentProvider?: EnrichmentProvider;
}

export async function runFullEnrichment(
  input: Pick<FullReportTaskInput, "companyName" | "city" | "state" | "enrichmentProvider">
): Promise<{ categories: EnrichmentCategory[]; degraded: boolean }> {
  const provider = input.enrichmentProvider ?? createProductionEnrichmentProvider();
  const categories = [...HARD_FAIL_CATEGORIES, "company_health"] as EnrichmentCategory[];
  let degraded = false;

  for (const category of categories) {
    const result = await provider.fetchCategory(category, {
      companyName: input.companyName,
      city: input.city,
      state: input.state,
    });
    if (result.degraded) {
      degraded = true;
    }
  }

  return { categories, degraded };
}

export async function generateFullReportSnapshot(
  input: FullReportTaskInput
): Promise<{
  status: "completed" | "failed";
  reportRun: ReportRunRecord;
  decisionPass: DecisionPassRecord | null;
  failureCode?: string;
}> {
  try {
    await runFullEnrichment(input);
  } catch (error) {
    return {
      status: "failed",
      reportRun: {
        ...input.reportRun,
        status: "failed",
      },
      decisionPass: input.decisionPass,
      failureCode: error instanceof Error ? error.message : "enrichment_failed",
    };
  }

  const completedRun: ReportRunRecord = {
    ...input.reportRun,
    status: "completed",
    reportSnapshot: {
      workspaceId: input.workspaceId,
      reportRunId: input.reportRunId,
      rankings: [],
      narrative: "Modeled comparison snapshot.",
    },
  };

  const quotaResult = consumeQuotaForReportRun(
    {
      id: completedRun.id,
      status: completedRun.status,
      runKind: completedRun.runKind,
      consumedQuota: completedRun.consumedQuota,
      quotaConsumedAt: completedRun.quotaConsumedAt,
      decisionPassId: completedRun.decisionPassId,
    },
    input.decisionPass
  );

  return {
    status: "completed",
    reportRun: {
      ...completedRun,
      consumedQuota: quotaResult.reportRun.consumedQuota,
      quotaConsumedAt: quotaResult.reportRun.quotaConsumedAt,
    },
    decisionPass: quotaResult.pass
      ? {
          status: quotaResult.pass.status,
          startsAt:
            typeof quotaResult.pass.startsAt === "string"
              ? quotaResult.pass.startsAt
              : quotaResult.pass.startsAt?.toISOString() ?? null,
          expiresAt:
            typeof quotaResult.pass.expiresAt === "string"
              ? quotaResult.pass.expiresAt
              : quotaResult.pass.expiresAt?.toISOString() ?? null,
          reportLimit: quotaResult.pass.reportLimit,
          reportRunsUsed: quotaResult.pass.reportRunsUsed,
        }
      : null,
  };
}

export async function executeFullReportJob(input: {
  workspaceId: string;
  reportRunId: string;
  userId: string;
  decisionPassId: string;
  enrichmentProvider?: EnrichmentProvider;
}): Promise<{ status: "completed" | "failed"; failureCode?: string }> {
  const supabase = createAdminClient();

  const { data: reportRun, error: reportError } = await supabase
    .from("report_runs")
    .select(
      "id, status, run_kind, consumed_quota, quota_consumed_at, decision_pass_id, workspace_id"
    )
    .eq("id", input.reportRunId)
    .eq("user_id", input.userId)
    .single();

  if (reportError || !reportRun) {
    throw new Error("Report run not found");
  }

  if (reportRun.status !== "queued" && reportRun.status !== "running") {
    return { status: "failed", failureCode: "invalid_report_run_status" };
  }

  const { data: decisionPass, error: passError } = await supabase
    .from("decision_passes")
    .select("id, status, starts_at, expires_at, report_limit, report_runs_used")
    .eq("id", input.decisionPassId)
    .eq("user_id", input.userId)
    .single();

  if (passError || !decisionPass) {
    throw new Error("Decision pass not found");
  }

  const { data: primaryOffer, error: offerError } = await supabase
    .from("offers")
    .select("company_name, city, state")
    .eq("workspace_id", input.workspaceId)
    .order("offer_order", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (offerError || !primaryOffer?.company_name) {
    throw new Error("Workspace must contain at least one offer with a company name");
  }

  await supabase
    .from("report_runs")
    .update({ status: "running", started_at: new Date().toISOString() })
    .eq("id", input.reportRunId);

  const snapshot = await generateFullReportSnapshot({
    workspaceId: input.workspaceId,
    reportRunId: input.reportRunId,
    companyName: primaryOffer.company_name,
    city: primaryOffer.city ?? undefined,
    state: primaryOffer.state ?? undefined,
    reportRun: {
      id: reportRun.id,
      status: "running",
      runKind: reportRun.run_kind,
      consumedQuota: reportRun.consumed_quota,
      quotaConsumedAt: reportRun.quota_consumed_at,
      decisionPassId: reportRun.decision_pass_id,
      reportSnapshot: {},
    },
    decisionPass: {
      status: decisionPass.status,
      startsAt: decisionPass.starts_at,
      expiresAt: decisionPass.expires_at,
      reportLimit: decisionPass.report_limit,
      reportRunsUsed: decisionPass.report_runs_used,
    },
    enrichmentProvider: input.enrichmentProvider,
  });

  if (snapshot.status === "failed") {
    await supabase
      .from("report_runs")
      .update({
        status: "failed",
        completed_at: new Date().toISOString(),
        failure_code: snapshot.failureCode ?? "enrichment_failed",
      })
      .eq("id", input.reportRunId);

    return { status: "failed", failureCode: snapshot.failureCode };
  }

  await supabase
    .from("report_runs")
    .update({
      status: "completed",
      consumed_quota: snapshot.reportRun.consumedQuota,
      quota_consumed_at: snapshot.reportRun.quotaConsumedAt,
      completed_at: new Date().toISOString(),
      report_snapshot: snapshot.reportRun.reportSnapshot,
      provider_metadata: { source: "trigger/generate-full-report" },
    })
    .eq("id", input.reportRunId);

  if (snapshot.decisionPass) {
    await supabase
      .from("decision_passes")
      .update({ report_runs_used: snapshot.decisionPass.reportRunsUsed })
      .eq("id", input.decisionPassId);
  }

  return { status: "completed" };
}

export function buildNegotiationPrompt(competitorLabels: string[]): string {
  const sanitized = competitorLabels.map((label, index) => `Offer ${index + 1}`);
  return `Compare ${sanitized.join(", ")} without naming employers unless explicitly allowed.`;
}
