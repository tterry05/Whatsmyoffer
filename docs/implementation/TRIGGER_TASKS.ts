import { AbortTaskRunError, batch, queue, schedules, task } from "@trigger.dev/sdk";
import { Output, generateText } from "ai";
import { z } from "zod";

/**
 * Trigger.dev blueprint for What's My Offer.
 *
 * This file is documentation-grade TypeScript. Production implementation should
 * move shared logic into testable service modules and keep Trigger tasks thin.
 */

const FieldStateSchema = z.enum(["known", "unknown", "needs_review"]);
const FieldSourceSchema = z.enum(["manual", "parsed", "enriched", "system"]);

const OfferFieldValueSchema = z.object({
  value: z.unknown().nullable(),
  state: FieldStateSchema,
  source: FieldSourceSchema,
  confidence: z.number().min(0).max(1).optional(),
  reviewedAt: z.string().datetime().optional(),
});

const ParsedOfferSchema = z.object({
  schemaVersion: z.literal(1),
  fields: z.record(z.string(), OfferFieldValueSchema),
  summary: z.object({
    companyName: z.string().nullable(),
    title: z.string().nullable(),
    city: z.string().nullable(),
    state: z.string().nullable(),
    baseSalary: z.number().nullable(),
  }),
});

const EnrichmentPayloadSchema = z.object({
  workspaceId: z.string().uuid(),
  reportRunId: z.string().uuid(),
  userId: z.string().uuid(),
});

const FullReportPayloadSchema = z.object({
  workspaceId: z.string().uuid(),
  reportRunId: z.string().uuid(),
  userId: z.string().uuid(),
  decisionPassId: z.string().uuid(),
  inputVersion: z.number().int().positive(),
});

const NegotiationPayloadSchema = z.object({
  userId: z.string().uuid(),
  workspaceId: z.string().uuid(),
  targetOfferId: z.string().uuid(),
  tone: z.enum(["professional", "assertive", "warm"]),
  audience: z.enum(["recruiter", "hiring_manager", "hr"]),
});

export const enrichmentQueue = queue({
  name: "wmo-enrichment",
  concurrencyLimit: 5,
});

export const aiGenerationQueue = queue({
  name: "wmo-ai-generation",
  concurrencyLimit: 3,
});

/**
 * Ephemeral offer parsing.
 *
 * The application should receive the uploaded PDF/object or pasted text in a
 * backend API route, pass it to the AI provider, and persist only this
 * structured result after user review. Do not store raw files or extracted text.
 */
export const parseOfferEphemeral = task({
  id: "parse-offer-ephemeral",
  queue: aiGenerationQueue,
  retry: {
    maxAttempts: 2,
    factor: 2,
    minTimeoutInMs: 1_000,
    maxTimeoutInMs: 10_000,
  },
  run: async (payload: {
    userId: string;
    workspaceId: string;
    input: { kind: "text" | "provider_file"; content: string; mimeType?: string };
  }) => {
    const result = await generateText({
      model: "google/gemini-3.1-flash-lite-preview",
      output: Output.object({ schema: ParsedOfferSchema }),
      prompt: [
        "Extract job offer fields from the provided content.",
        "Return unknown for fields that are not explicitly present.",
        "Never coerce unknown numeric fields to 0.",
        "Use needs_review for low-confidence values.",
        "Do not include raw source text in the output.",
        "",
        `Input kind: ${payload.input.kind}`,
        `Content: ${payload.input.content}`,
      ].join("\n"),
    });

    return {
      userId: payload.userId,
      workspaceId: payload.workspaceId,
      parsed: result.output,
      providerMetadata: {
        provider: "google",
        model: "gemini-3.1-flash-lite-preview",
        usage: result.usage,
      },
    };
  },
});

export const fetchEnrichmentCategory = task({
  id: "fetch-enrichment-category",
  queue: enrichmentQueue,
  retry: {
    maxAttempts: 4,
    factor: 2,
    minTimeoutInMs: 1_000,
    maxTimeoutInMs: 30_000,
  },
  run: async (payload: {
    category:
      | "tax"
      | "cost_of_living"
      | "salary_benchmark"
      | "benefits_benchmark"
      | "company_health"
      | "news_macro"
      | "local_economy"
      | "quality_of_life"
      | "healthcare_access"
      | "schools_family";
    workspaceId: string;
    userId: string;
    inputs: unknown;
  }) => {
    /**
     * Production code should delegate to a provider interface:
     *   enrichmentProviders[payload.category].fetch(payload.inputs)
     *
     * Tests should mock that provider interface, not call live APIs.
     */
    return {
      category: payload.category,
      provider: "configured-provider",
      sourceVersion: "runtime",
      fetchedAt: new Date().toISOString(),
      confidence: 0.75,
      payload: {
        placeholder: "provider result shape is category-specific",
      },
    };
  },
});

export const runFullEnrichment = task({
  id: "run-full-enrichment",
  retry: {
    maxAttempts: 2,
    factor: 2,
    minTimeoutInMs: 2_000,
    maxTimeoutInMs: 20_000,
  },
  run: async (payload: z.infer<typeof EnrichmentPayloadSchema>) => {
    const parsedPayload = EnrichmentPayloadSchema.parse(payload);

    const categories = [
      "tax",
      "cost_of_living",
      "salary_benchmark",
      "benefits_benchmark",
      "company_health",
      "news_macro",
      "local_economy",
      "quality_of_life",
      "healthcare_access",
      "schools_family",
    ] as const;

    const { runs } = await batch.triggerByTaskAndWait(
      categories.map((category) => ({
        task: fetchEnrichmentCategory,
        payload: {
          category,
          workspaceId: parsedPayload.workspaceId,
          userId: parsedPayload.userId,
          inputs: { reportRunId: parsedPayload.reportRunId },
        },
      }))
    );

    const failed = runs.filter((run) => !run.ok);
    if (failed.length > 0) {
      throw new AbortTaskRunError(
        `Full enrichment failed for ${failed.length} provider categories. Do not consume report quota.`
      );
    }

    return {
      reportRunId: parsedPayload.reportRunId,
      results: runs.map((run) => {
        if (!run.ok) {
          throw new Error("Unreachable after failed-run guard");
        }
        return run.output;
      }),
    };
  },
});

export const generateFullReport = task({
  id: "generate-full-report",
  queue: aiGenerationQueue,
  retry: {
    maxAttempts: 2,
    factor: 2,
    minTimeoutInMs: 2_000,
    maxTimeoutInMs: 30_000,
  },
  run: async (payload: z.infer<typeof FullReportPayloadSchema>) => {
    const parsedPayload = FullReportPayloadSchema.parse(payload);

    /**
     * Production steps:
     * 1. Load report run with service role and verify it is queued/running.
     * 2. Verify decision pass is still active and quota remains.
     * 3. Mark report run as running.
     * 4. Run enrichment.
     * 5. Run deterministic math service.
     * 6. Generate narrative.
     * 7. Persist report snapshot.
     * 8. Increment decision_passes.report_runs_used and set consumed_quota=true
     *    only after snapshot persistence succeeds.
     * 9. On failure, mark failed and do not consume quota.
     */

    const enrichmentResult = await runFullEnrichment.triggerAndWait({
      workspaceId: parsedPayload.workspaceId,
      reportRunId: parsedPayload.reportRunId,
      userId: parsedPayload.userId,
    });

    if (!enrichmentResult.ok) {
      throw new AbortTaskRunError(
        `Report enrichment failed. Quota must remain unchanged. ${enrichmentResult.error.message}`
      );
    }

    const narrative = await generateText({
      model: "google/gemini-3.5-flash",
      prompt: [
        "Create a concise What's My Offer full report narrative.",
        "Include decision-support language, not tax/legal/financial advice.",
        "Explain adjusted value drivers, risk flags, and negotiation targets.",
        "Do not invent fields absent from the structured inputs.",
        "",
        `Workspace: ${parsedPayload.workspaceId}`,
        `Input version: ${parsedPayload.inputVersion}`,
        `Enrichment: ${JSON.stringify(enrichmentResult.output.results)}`,
      ].join("\n"),
    });

    return {
      reportRunId: parsedPayload.reportRunId,
      status: "completed",
      consumedQuota: true,
      providerMetadata: {
        enrichment: enrichmentResult.output.results.map((item) => ({
          category: item.category,
          provider: item.provider,
          sourceVersion: item.sourceVersion,
          fetchedAt: item.fetchedAt,
        })),
        narrative: {
          provider: "google",
          model: "gemini-3.5-flash",
          usage: narrative.usage,
        },
      },
      reportSnapshot: {
        schemaVersion: 1,
        inputVersion: parsedPayload.inputVersion,
        narrative: narrative.text,
      },
    };
  },
});

export const generateNegotiationScript = task({
  id: "generate-negotiation-script",
  queue: aiGenerationQueue,
  retry: {
    maxAttempts: 2,
    factor: 2,
    minTimeoutInMs: 1_000,
    maxTimeoutInMs: 15_000,
  },
  run: async (payload: z.infer<typeof NegotiationPayloadSchema>) => {
    const parsedPayload = NegotiationPayloadSchema.parse(payload);

    const result = await generateText({
      model: "google/gemini-3.5-flash",
      prompt: [
        "Draft a salary negotiation email.",
        `Tone: ${parsedPayload.tone}`,
        `Audience: ${parsedPayload.audience}`,
        "Keep it concise and professional.",
        "Do not name competing companies unless the user explicitly opted in.",
        "Include an educational disclaimer in surrounding product UI, not inside the email body.",
        "",
        `Target offer: ${parsedPayload.targetOfferId}`,
        `Workspace: ${parsedPayload.workspaceId}`,
      ].join("\n"),
    });

    return {
      targetOfferId: parsedPayload.targetOfferId,
      script: result.text,
      providerMetadata: {
        provider: "google",
        model: "gemini-3.5-flash",
        usage: result.usage,
      },
    };
  },
});

export const refreshEnrichmentCache = schedules.task({
  id: "refresh-enrichment-cache",
  cron: "0 8 1 * *",
  retry: {
    maxAttempts: 2,
    factor: 2,
    minTimeoutInMs: 5_000,
    maxTimeoutInMs: 60_000,
  },
  run: async () => {
    /**
     * Production code should:
     * 1. Load supported locations and benchmark dimensions.
     * 2. Refresh cheap/cacheable enrichment only.
     * 3. Store source version and fetched timestamp.
     * 4. Leave expensive user-specific enrichment to paid report generation.
     */
    return {
      status: "scheduled-cache-refresh-blueprint",
      refreshedAt: new Date().toISOString(),
    };
  },
});
