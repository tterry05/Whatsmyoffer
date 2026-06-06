import {
  AbortTaskRunError,
  batch,
  idempotencyKeys,
  metadata,
  queue,
  schedules,
  schemaTask,
  tags,
  task,
} from "@trigger.dev/sdk";
import { generateObject, generateText } from "ai";
import { z } from "zod";

/**
 * Trigger.dev blueprint for What's My Offer.
 *
 * Production: copy patterns into `trigger/offer-tasks.ts` + `trigger.config.ts`
 * (see `trigger.config.blueprint.ts`). Keep business logic in testable `lib/` modules.
 *
 * ## Skill alignment (read ALL before implementing Task 10)
 *
 * | Skill | Applied in this file |
 * |-------|----------------------|
 * | trigger-setup | `trigger/` dir, `npx trigger dev`, env vars |
 * | trigger-config | `trigger.config.blueprint.ts`, build extensions |
 * | trigger-tasks | schemaTask, queues, batch.triggerByTaskAndWait, schedules, idempotency, metadata, tags, AbortTaskRunError |
 * | trigger-agents | Orchestrator-workers (`run-full-enrichment`), prompt chaining (`parse-offer-ephemeral`), routing (Flash Lite vs Flash) |
 * | trigger-realtime | metadata progress + tags on report tasks; frontend uses `runs.subscribeToRun` |
 * | trigger-cost-savings | maxDuration, queue concurrency limits, monthly cron (not daily) |
 *
 * @see docs/implementation/SKILLS.md
 * @see docs/implementation/ENRICHMENT_DATA.md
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

const EnrichmentCategorySchema = z.enum([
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
]);

/**
 * Enrichment failure tiers — copy to `lib/enrichment/providers.ts` (ENRICHMENT_DATA.md §11).
 * Workers return success with `degraded: true` for degraded categories; only hard-fail categories throw.
 */
export const HARD_FAIL_CATEGORIES = [
  "tax",
  "cost_of_living",
  "salary_benchmark",
  "benefits_benchmark",
  "local_economy",
] as const;

export const DEGRADED_CATEGORIES = [
  "news_macro",
  "quality_of_life",
  "healthcare_access",
] as const;

/** company_health: empty Glassdoor/Blind = degraded unknown sentiment; hard-fail only on scrape/API outage with no WARN/EDGAR. */
export const CONDITIONAL_CATEGORIES = ["schools_family"] as const;

export type EnrichmentCategory = z.infer<typeof EnrichmentCategorySchema>;

export function isHardFailCategory(category: EnrichmentCategory): boolean {
  return (HARD_FAIL_CATEGORIES as readonly string[]).includes(category);
}

export function isDegradedCategory(category: EnrichmentCategory): boolean {
  return (
    (DEGRADED_CATEGORIES as readonly string[]).includes(category) ||
    category === "company_health"
  );
}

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

const AiExportPayloadSchema = z.object({
  userId: z.string().uuid(),
  workspaceId: z.string().uuid(),
  reportRunId: z.string().uuid(),
  format: z.enum(["summary_pdf", "comparison_table", "negotiation_brief"]),
});

const ParseOfferPayloadSchema = z.object({
  userId: z.string().uuid(),
  workspaceId: z.string().uuid(),
  input: z.object({
    kind: z.enum(["text", "provider_file"]),
    content: z.string(),
    mimeType: z.string().optional(),
  }),
});

const FetchEnrichmentPayloadSchema = z.object({
  category: EnrichmentCategorySchema,
  workspaceId: z.string().uuid(),
  userId: z.string().uuid(),
  inputs: z.unknown(),
});

/** Per trigger-tasks + trigger-cost-savings: cap enrichment API fan-out. */
export const enrichmentQueue = queue({
  name: "wmo-enrichment",
  concurrencyLimit: 5,
});

/** Per trigger-tasks: separate AI generation from enrichment I/O. */
export const aiGenerationQueue = queue({
  name: "wmo-ai-generation",
  concurrencyLimit: 3,
});

const ENRICHMENT_CATEGORIES = EnrichmentCategorySchema.options;

/** Must only run inside an active Trigger.dev task — `tags.add` requires run context. */
async function tagReportRun(userId: string, reportRunId: string) {
  await tags.add(`user_${userId}`);
  await tags.add(`report_${reportRunId}`);
}

/**
 * Ephemeral offer parsing (trigger-agents: prompt chaining).
 *
 * API route receives PDF/text → passes to task → structured output only after validation.
 * Do not store raw files or extracted text (PRD §8).
 */
export const parseOfferEphemeral = schemaTask({
  id: "parse-offer-ephemeral",
  schema: ParseOfferPayloadSchema,
  queue: aiGenerationQueue,
  maxDuration: 120,
  retry: {
    maxAttempts: 2,
    factor: 2,
    minTimeoutInMs: 1_000,
    maxTimeoutInMs: 10_000,
  },
  run: async (payload) => {
    await tags.add(`user_${payload.userId}`);

    /** Model IDs live in `lib/ai/provider.ts` — do not hardcode in production tasks. */
    const { object: parsed, usage } = await generateObject({
      model: "google/gemini-3.1-flash-lite-preview",
      schema: ParsedOfferSchema,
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
      parsed,
      providerMetadata: {
        provider: "google",
        model: "gemini-3.1-flash-lite-preview",
        usage,
      },
    };
  },
});

/**
 * Single enrichment category worker (trigger-agents: parallelization).
 * Delegates to lib/enrichment/providers.ts in production.
 */
export const fetchEnrichmentCategory = schemaTask({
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
    /**
     * enrichmentProviders[payload.category].fetch(payload.inputs)
     * Cache-first per ENRICHMENT_DATA.md; live API on cache miss for paid reports.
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

/**
 * Orchestrator-workers fan-out (trigger-agents + trigger-tasks batch.triggerByTaskAndWait).
 * Never use Promise.all with triggerAndWait (CONVENTIONS.md).
 */
export const runFullEnrichment = schemaTask({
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
    await tagReportRun(payload.userId, payload.reportRunId);
    metadata.set("step", "enrichment").set("progress", 0);

    const { runs } = await batch.triggerByTaskAndWait(
      ENRICHMENT_CATEGORIES.map((category) => ({
        task: fetchEnrichmentCategory,
        payload: {
          category,
          workspaceId: payload.workspaceId,
          userId: payload.userId,
          inputs: { reportRunId: payload.reportRunId },
        },
      }))
    );

    const results = ENRICHMENT_CATEGORIES.map((category, index) => {
      const run = runs[index];
      if (run.ok) {
        return run.output;
      }

      if (isHardFailCategory(category)) {
        throw new AbortTaskRunError(
          `Hard-fail enrichment category ${category} failed. Do not consume report quota.`
        );
      }

      if (isDegradedCategory(category)) {
        return {
          category,
          provider: "degraded",
          sourceVersion: "unavailable",
          fetchedAt: new Date().toISOString(),
          confidence: 0,
          degraded: true,
          payload: { status: "unknown" },
        };
      }

      /** schools_family: skipped when family priority unset — worker returns skip marker */
      return {
        category,
        provider: "skipped",
        sourceVersion: "n/a",
        fetchedAt: new Date().toISOString(),
        confidence: 0,
        skipped: true,
        payload: {},
      };
    });

    metadata.set("step", "enrichment").set("progress", 100);

    return {
      reportRunId: payload.reportRunId,
      results,
    };
  },
});

/**
 * Paid full report (trigger-agents: orchestrator + prompt chaining gates).
 * Idempotent per reportRunId (trigger-tasks idempotencyKeys).
 */
export const generateFullReport = schemaTask({
  id: "generate-full-report",
  schema: FullReportPayloadSchema,
  queue: aiGenerationQueue,
  maxDuration: 900,
  retry: {
    maxAttempts: 2,
    factor: 2,
    minTimeoutInMs: 2_000,
    maxTimeoutInMs: 30_000,
  },
  run: async (payload) => {
    await tagReportRun(payload.userId, payload.reportRunId);
    metadata
      .set("step", "validate")
      .set("progress", 5)
      .set("reportRunId", payload.reportRunId);

    /**
     * 1. Load report run (service role); verify queued/running.
     * 2. Verify Decision Pass active + quota.
     * 3. Mark report run running.
     */

    metadata.set("step", "enrichment").set("progress", 15);

    const enrichmentResult = await runFullEnrichment.triggerAndWait({
      workspaceId: payload.workspaceId,
      reportRunId: payload.reportRunId,
      userId: payload.userId,
    });

    if (!enrichmentResult.ok) {
      throw new AbortTaskRunError(
        `Report enrichment failed. Quota must remain unchanged. ${enrichmentResult.error.message}`
      );
    }

    metadata.set("step", "math").set("progress", 55);
    // deterministic adjusted value service (lib/math/adjusted-value.ts)

    metadata.set("step", "narrative").set("progress", 70);

    const narrative = await generateText({
      model: "google/gemini-3.5-flash",
      prompt: [
        "Create a concise What's My Offer full report narrative.",
        "Include decision-support language, not tax/legal/financial advice.",
        "Explain adjusted value drivers, risk flags, and negotiation targets.",
        "Do not invent fields absent from the structured inputs.",
        "",
        `Workspace: ${payload.workspaceId}`,
        `Input version: ${payload.inputVersion}`,
        `Enrichment: ${JSON.stringify(enrichmentResult.output.results)}`,
      ].join("\n"),
    });

    metadata.set("step", "persist").set("progress", 90);
    /**
     * 7. Persist report snapshot + enrichment_snapshot.
     * 8. consumeReportQuota(reportRunId, decisionPassId) — atomic, idempotent:
     *    UPDATE report_runs SET consumed_quota=true, quota_consumed_at=now()
     *      WHERE id=$1 AND consumed_quota=false RETURNING id;
     *    UPDATE decision_passes SET report_runs_used = report_runs_used + 1
     *      WHERE id=$2 AND report_runs_used < report_limit
     *      AND EXISTS (SELECT 1 FROM report_runs WHERE id=$1 AND consumed_quota=true);
     *    (wrap in transaction; FOR UPDATE on decision_passes row)
     * 9. On failure: mark failed; quota unchanged.
     */

    metadata.set("step", "completed").set("progress", 100);

    return {
      reportRunId: payload.reportRunId,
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
        inputVersion: payload.inputVersion,
        narrative: narrative.text,
      },
    };
  },
});

/** Trigger with idempotency — one successful completion per report run. */
export async function triggerGenerateFullReport(
  payload: z.infer<typeof FullReportPayloadSchema>
) {
  const key = await idempotencyKeys.create(`full-report-${payload.reportRunId}`);
  return generateFullReport.trigger(payload, {
    idempotencyKey: key,
    idempotencyKeyTTL: "24h",
    tags: [`user_${payload.userId}`, `report_${payload.reportRunId}`],
  });
}

export const generateNegotiationScript = schemaTask({
  id: "generate-negotiation-script",
  schema: NegotiationPayloadSchema,
  queue: aiGenerationQueue,
  maxDuration: 120,
  retry: {
    maxAttempts: 2,
    factor: 2,
    minTimeoutInMs: 1_000,
    maxTimeoutInMs: 15_000,
  },
  run: async (payload) => {
    await tags.add(`user_${payload.userId}`);

    const result = await generateText({
      model: "google/gemini-3.5-flash",
      prompt: [
        "Draft a salary negotiation email.",
        `Tone: ${payload.tone}`,
        `Audience: ${payload.audience}`,
        "Keep it concise and professional.",
        "Do not name competing companies unless the user explicitly opted in.",
        "Include an educational disclaimer in surrounding product UI, not inside the email body.",
        "",
        `Target offer: ${payload.targetOfferId}`,
        `Workspace: ${payload.workspaceId}`,
      ].join("\n"),
    });

    return {
      targetOfferId: payload.targetOfferId,
      script: result.text,
      providerMetadata: {
        provider: "google",
        model: "gemini-3.5-flash",
        usage: result.usage,
      },
    };
  },
});

/**
 * AI export artifact (summary PDF / comparison table / negotiation brief).
 * run_kind: ai_export in report_runs schema.
 */
export const generateAiExport = schemaTask({
  id: "generate-ai-export",
  schema: AiExportPayloadSchema,
  queue: aiGenerationQueue,
  maxDuration: 300,
  retry: {
    maxAttempts: 2,
    factor: 2,
    minTimeoutInMs: 1_000,
    maxTimeoutInMs: 20_000,
  },
  run: async (payload) => {
    await tagReportRun(payload.userId, payload.reportRunId);
    metadata.set("step", "ai_export").set("format", payload.format);

    /**
     * Load completed report snapshot; generate export artifact.
     * Store export reference in report_runs or workspace — not raw offer text.
     */
    return {
      reportRunId: payload.reportRunId,
      format: payload.format,
      status: "completed",
      exportArtifact: {
        placeholder: "signed-url or storage key after implementation",
      },
    };
  },
});

/**
 * Scheduled Tier 1/2 enrichment refresh (trigger-tasks schedules.task).
 * Monthly cron per trigger-cost-savings — not daily full re-scrape.
 * @see ENRICHMENT_DATA.md §5.1
 */
export const refreshEnrichmentCache = schedules.task({
  id: "refresh-enrichment-cache",
  cron: "0 8 1 * *",
  maxDuration: 3600,
  retry: {
    maxAttempts: 2,
    factor: 2,
    minTimeoutInMs: 5_000,
    maxTimeoutInMs: 60_000,
  },
  run: async (payload) => {
    metadata.set("step", "tier1_refresh").set("scheduledAt", payload.timestamp.toISOString());

    /**
     * Tier 1 only — government/bulk datasets (ENRICHMENT_DATA.md §11).
     * Service role upserts enrichment_cache. No user access to this table.
     */
    return {
      status: "tier1-cache-refresh-blueprint",
      refreshedAt: new Date().toISOString(),
      scheduleId: payload.scheduleId,
    };
  },
});

/**
 * Weekly Apify scrapes for company sentiment (Glassdoor, Blind, Levels.fyi, Layoffs.fyi).
 * @see ENRICHMENT_DATA.md Tier 2
 */
export const refreshCompanyScrapes = schedules.task({
  id: "refresh-company-scrapes",
  cron: "0 6 * * 1",
  maxDuration: 3600,
  retry: {
    maxAttempts: 2,
    factor: 2,
    minTimeoutInMs: 5_000,
    maxTimeoutInMs: 120_000,
  },
  run: async (payload) => {
    metadata.set("step", "company_scrapes").set("scheduledAt", payload.timestamp.toISOString());

    /**
     * 1. DISTINCT company slugs from offers touched in last 90 days (service role query).
     * 2. Cap 200 companies per run (trigger-cost-savings).
     * 3. lib/enrichment/scrapers/apify.ts → Glassdoor, Blind, Levels, Layoffs.
     * 4. Upsert enrichment_cache; expires_at = now + 7 days.
     */
    return {
      status: "company-scrape-refresh-blueprint",
      refreshedAt: new Date().toISOString(),
      scheduleId: payload.scheduleId,
    };
  },
});

/** Re-export plain task type for tests that import task symbols. */
export { task };
