import { consumeQuotaForReportRun } from "@/lib/billing/consume-quota";
import {
  HARD_FAIL_CATEGORIES,
  StubEnrichmentProvider,
  type EnrichmentCategory,
  type EnrichmentProvider,
} from "@/lib/enrichment/providers";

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
  const provider = input.enrichmentProvider ?? new StubEnrichmentProvider();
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

export function buildNegotiationPrompt(competitorLabels: string[]): string {
  const sanitized = competitorLabels.map((label, index) => `Offer ${index + 1}`);
  return `Compare ${sanitized.join(", ")} without naming employers unless explicitly allowed.`;
}
