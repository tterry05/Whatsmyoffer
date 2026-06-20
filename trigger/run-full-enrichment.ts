import {
  AbortTaskRunError,
  batch,
  metadata,
  schemaTask,
  tags,
} from "@trigger.dev/sdk";
import { z } from "zod";
import {
  ALL_ENRICHMENT_CATEGORIES,
  type EnrichmentResult,
} from "@/lib/enrichment/providers";
import {
  buildEnrichmentBatchPlan,
  buildUniqueEnrichmentContexts,
  isEnrichmentDegraded,
  mapEnrichmentResultsToOffers,
  resolveCategoryFailure,
  type OfferEnrichmentTarget,
} from "@/lib/enrichment/orchestrate";
import { createAdminClient } from "@/lib/supabase/admin";
import { fetchEnrichmentCategoryTask } from "@/trigger/fetch-enrichment-category";
import { logger } from "@/lib/logging/logger";

const EnrichmentPayloadSchema = z.object({
  workspaceId: z.string().uuid(),
  reportRunId: z.string().uuid(),
  userId: z.string().uuid(),
});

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

export const runFullEnrichmentTask = schemaTask({
  id: "run-full-enrichment",
  schema: EnrichmentPayloadSchema,
  maxDuration: 600,
  retry: {
    maxAttempts: 2,
    factor: 2,
    minTimeoutInMs: 2_000,
    maxTimeoutInMs: 20_000,
  },
  run: async (payload) => {
    await tags.add(`user_${payload.userId}`);
    await tags.add(`report_${payload.reportRunId}`);
    metadata.set("step", "enrichment").set("progress", 5);

    const supabase = createAdminClient();

    const { data: workspace, error: workspaceError } = await supabase
      .from("workspaces")
      .select("priorities")
      .eq("id", payload.workspaceId)
      .single();

    if (workspaceError) {
      throw new AbortTaskRunError(`Workspace not found: ${workspaceError.message}`);
    }

    const familyPriority = workspaceHasFamilyPriority(workspace?.priorities);

    const { data: offerRows, error: offerError } = await supabase
      .from("offers")
      .select("id, company_name, city, state, base_salary")
      .eq("workspace_id", payload.workspaceId)
      .order("offer_order", { ascending: true });

    if (offerError || !offerRows?.length) {
      throw new AbortTaskRunError("Workspace must contain at least one offer");
    }

    const offers: OfferEnrichmentTarget[] = offerRows
      .filter((row) => row.company_name)
      .map((row) => ({
        id: row.id,
        companyName: row.company_name as string,
        city: row.city,
        state: row.state,
        baseSalary: row.base_salary as number | null,
      }));

    if (offers.length === 0) {
      throw new AbortTaskRunError("Workspace must contain at least one named offer");
    }

    const plan = buildEnrichmentBatchPlan(offers, familyPriority);
    const uniqueContexts = buildUniqueEnrichmentContexts(offers, familyPriority);

    logger.info("enrichment_batch_started", { planSize: plan.length });

    metadata.set("progress", 10).set("enrichmentJobs", plan.length);

    const { runs } = await batch.triggerByTaskAndWait(
      plan.map((item) => ({
        task: fetchEnrichmentCategoryTask,
        payload: {
          category: item.category,
          dedupeKey: item.dedupeKey,
          context: item.context,
        },
      }))
    );

    const resultsByDedupeKey = new Map<string, EnrichmentResult[]>();

    for (const { dedupeKey } of uniqueContexts) {
      resultsByDedupeKey.set(
        dedupeKey,
        ALL_ENRICHMENT_CATEGORIES.map((category) => ({
          category,
          payload: { status: "unknown" },
          degraded: true,
          provider: "missing",
        }))
      );
    }

    let runIndex = 0;
    for (const item of plan) {
      const run = runs[runIndex];
      runIndex += 1;

      const bucket = resultsByDedupeKey.get(item.dedupeKey);
      if (!bucket) continue;

      const categoryIndex = ALL_ENRICHMENT_CATEGORIES.indexOf(item.category);
      if (categoryIndex < 0) continue;

      if (run.ok) {
        const output = run.output as EnrichmentResult & { dedupeKey: string };
        bucket[categoryIndex] = {
          category: output.category,
          payload: output.payload,
          degraded: output.degraded,
          provider: output.provider,
        };
        continue;
      }

      try {
        const errorMessage =
          run.error instanceof Error ? run.error.message : undefined;
        bucket[categoryIndex] = resolveCategoryFailure(item.category, errorMessage);
        logger.warn("enrichment_category_degraded", { category: item.category, error: errorMessage });
      } catch (error) {
        logger.error("enrichment_category_hard_failed", { category: item.category, error });
        throw new AbortTaskRunError(
          error instanceof Error
            ? error.message
            : `Enrichment category ${item.category} failed`
        );
      }
    }

    const enrichmentByOfferId = mapEnrichmentResultsToOffers(offers, resultsByDedupeKey);
    const degraded = isEnrichmentDegraded(enrichmentByOfferId);

    metadata.set("step", "enrichment").set("progress", 100);

    return {
      reportRunId: payload.reportRunId,
      enrichmentByOfferId,
      degraded,
    };
  },
});
