import { schemaTask } from "@trigger.dev/sdk";
import { z } from "zod";
import {
  ALL_ENRICHMENT_CATEGORIES,
  createProductionEnrichmentProvider,
  type EnrichmentCategory,
} from "@/lib/enrichment/providers";
import { enrichmentQueue } from "@/trigger/queues";

const enrichmentCategoryEnum = z.enum(
  [...ALL_ENRICHMENT_CATEGORIES] as [EnrichmentCategory, ...EnrichmentCategory[]]
);

const FetchEnrichmentPayloadSchema = z.object({
  category: enrichmentCategoryEnum,
  dedupeKey: z.string().min(1),
  context: z.object({
    companyName: z.string().min(1),
    city: z.string().optional(),
    state: z.string().optional(),
    familyPriority: z.boolean().optional(),
  }),
});

export const fetchEnrichmentCategoryTask = schemaTask({
  id: "fetch-enrichment-category",
  schema: FetchEnrichmentPayloadSchema,
  queue: enrichmentQueue,
  maxDuration: 180,
  retry: {
    maxAttempts: 4,
    factor: 2,
    minTimeoutInMs: 1_000,
    maxTimeoutInMs: 30_000,
  },
  run: async (payload) => {
    const provider = createProductionEnrichmentProvider();
    const result = await provider.fetchCategory(payload.category, payload.context);
    return {
      ...result,
      dedupeKey: payload.dedupeKey,
    };
  },
});
