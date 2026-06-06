import { generateReportNarrative } from "@/lib/ai/report-narrative";
import { consumeQuotaForReportRun } from "@/lib/billing/consume-quota";
import { createProductionEnrichmentProvider } from "@/lib/enrichment/providers";
import {
  ALL_ENRICHMENT_CATEGORIES,
  type EnrichmentCategory,
  type EnrichmentProvider,
  type EnrichmentResult,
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
  familyPriority?: boolean;
  reportRun: ReportRunRecord;
  decisionPass: DecisionPassRecord | null;
  enrichmentProvider?: EnrichmentProvider;
  narrativeGenerator?: typeof generateReportNarrative;
}

export async function runFullEnrichment(
  input: Pick<
    FullReportTaskInput,
    "companyName" | "city" | "state" | "familyPriority" | "enrichmentProvider"
  >
): Promise<{ categories: EnrichmentCategory[]; results: EnrichmentResult[]; degraded: boolean }> {
  const provider = input.enrichmentProvider ?? createProductionEnrichmentProvider();
  const categories = [...ALL_ENRICHMENT_CATEGORIES];

  const results = await Promise.all(
    categories.map((category) =>
      provider.fetchCategory(category, {
        companyName: input.companyName,
        city: input.city,
        state: input.state,
        familyPriority: input.familyPriority,
      })
    )
  );

  const degraded = results.some((result) => result.degraded);

  return { categories, results, degraded };
}

export async function generateFullReportSnapshot(
  input: FullReportTaskInput
): Promise<{
  status: "completed" | "failed";
  reportRun: ReportRunRecord;
  decisionPass: DecisionPassRecord | null;
  failureCode?: string;
}> {
  let enrichment: Awaited<ReturnType<typeof runFullEnrichment>>;
  try {
    enrichment = await runFullEnrichment(input);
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

  const generateNarrative = input.narrativeGenerator ?? generateReportNarrative;
  let narrative: string;
  try {
    narrative = await generateNarrative({
      workspaceId: input.workspaceId,
      companyName: input.companyName,
      city: input.city,
      state: input.state,
      enrichmentResults: enrichment.results,
    });
  } catch (error) {
    return {
      status: "failed",
      reportRun: {
        ...input.reportRun,
        status: "failed",
      },
      decisionPass: input.decisionPass,
      failureCode: error instanceof Error ? error.message : "narrative_failed",
    };
  }

  const completedRun: ReportRunRecord = {
    ...input.reportRun,
    status: "completed",
    reportSnapshot: {
      schemaVersion: 1,
      workspaceId: input.workspaceId,
      reportRunId: input.reportRunId,
      rankings: [],
      narrative,
      enrichment: enrichment.results.map((result) => ({
        category: result.category,
        provider: result.provider,
        degraded: result.degraded,
        payload: result.payload,
      })),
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
  narrativeGenerator?: typeof generateReportNarrative;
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

  const { data: workspace, error: workspaceError } = await supabase
    .from("workspaces")
    .select("priorities")
    .eq("id", input.workspaceId)
    .single();

  if (workspaceError) {
    throw new Error("Workspace not found");
  }

  const familyPriority = workspaceHasFamilyPriority(workspace?.priorities);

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
    familyPriority,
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
    narrativeGenerator: input.narrativeGenerator,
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

function workspaceHasFamilyPriority(priorities: unknown): boolean {
  if (!priorities || typeof priorities !== "object") {
    return false;
  }

  const items = (priorities as { items?: unknown }).items;
  if (!Array.isArray(items)) {
    return false;
  }

  return items.some(
    (item) =>
      typeof item === "string" &&
      (item === "family" || item === "schools" || item === "family_schools")
  );
}

export function buildNegotiationPrompt(competitorLabels: string[]): string {
  const sanitized = competitorLabels.map((label, index) => `Offer ${index + 1}`);
  return `Compare ${sanitized.join(", ")} without naming employers unless explicitly allowed.`;
}
