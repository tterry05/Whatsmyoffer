import { idempotencyKeys, tasks } from "@trigger.dev/sdk";
import { generateAiExportArtifact, type AiExportFormat } from "@/lib/ai/ai-export";
import { generateNegotiationScript } from "@/lib/ai/negotiation-script";
import {
  parseOfferEphemeral,
  type AiProviderMetadata,
  type ParsedOffer,
} from "@/lib/ai/provider";
import { env } from "@/lib/env";
import { logger } from "@/lib/logging/logger";
import type { generateFullReportTask } from "@/trigger/generate-full-report";
import type { generateNegotiationScriptTask } from "@/trigger/generate-negotiation-script";
import type { generateAiExportTask } from "@/trigger/generate-ai-export";
import type { parseOfferEphemeralTask } from "@/trigger/parse-offer-ephemeral";

export interface FullReportJobPayload {
  workspaceId: string;
  reportRunId: string;
  userId: string;
  decisionPassId: string;
  inputVersion: number;
}

export interface NegotiationJobPayload {
  userId: string;
  workspaceId: string;
  targetOfferId: string;
  tone: "professional" | "assertive" | "warm";
  audience: "recruiter" | "hiring_manager" | "hr";
  context?: string;
}

export interface NegotiationJobResult {
  script: string;
  targetOfferId: string;
}

export interface AiExportJobPayload {
  userId: string;
  workspaceId: string;
  reportRunId: string;
  format: AiExportFormat;
  reportSnapshot?: Record<string, unknown>;
}

export interface AiExportJobResult {
  content: string;
  format: AiExportFormat;
}

export interface ParseOfferJobPayload {
  userId: string;
  text: string;
}

export interface ParseOfferJobResult {
  parsed: ParsedOffer;
  metadata: AiProviderMetadata;
}

type DispatchFullReportImpl = (payload: FullReportJobPayload) => Promise<{ taskId: string }>;
type DispatchNegotiationImpl = (
  payload: NegotiationJobPayload
) => Promise<NegotiationJobResult>;
type DispatchAiExportImpl = (payload: AiExportJobPayload) => Promise<AiExportJobResult>;
type DispatchParseOfferImpl = (payload: ParseOfferJobPayload) => Promise<ParseOfferJobResult>;

let dispatchImpl: DispatchFullReportImpl | null = null;
let dispatchNegotiationImpl: DispatchNegotiationImpl | null = null;
let dispatchAiExportImpl: DispatchAiExportImpl | null = null;
let dispatchParseOfferImpl: DispatchParseOfferImpl | null = null;

export function setDispatchFullReportImpl(impl: DispatchFullReportImpl | null) {
  dispatchImpl = impl;
}

export function setDispatchNegotiationImpl(impl: DispatchNegotiationImpl | null) {
  dispatchNegotiationImpl = impl;
}

export function setDispatchAiExportImpl(impl: DispatchAiExportImpl | null) {
  dispatchAiExportImpl = impl;
}

export function setDispatchParseOfferImpl(impl: DispatchParseOfferImpl | null) {
  dispatchParseOfferImpl = impl;
}

export async function dispatchParseOfferJob(
  payload: ParseOfferJobPayload
): Promise<ParseOfferJobResult> {
  if (dispatchParseOfferImpl) {
    return dispatchParseOfferImpl(payload);
  }

  if (process.env.VITEST) {
    return parseOfferEphemeral({
      text: payload.text,
      modelRoute: "flash_lite",
    });
  }

  void env.TRIGGER_SECRET_KEY;

  const result = await tasks.triggerAndWait<typeof parseOfferEphemeralTask>(
    "parse-offer-ephemeral",
    payload
  );

  if (!result.ok) {
    throw new Error(
      result.error instanceof Error ? result.error.message : "Offer parsing failed"
    );
  }

  return result.output;
}

export async function dispatchFullReportJob(
  payload: FullReportJobPayload
): Promise<{ taskId: string }> {
  logger.info("trigger_dispatch_initiated", {
    reportRunId: payload.reportRunId,
    workspaceId: payload.workspaceId,
  });

  if (dispatchImpl) {
    return dispatchImpl(payload);
  }

  void env.TRIGGER_SECRET_KEY;

  try {
    const idempotencyKey = await idempotencyKeys.create(`full-report-${payload.reportRunId}`);

    const handle = await tasks.trigger<typeof generateFullReportTask>(
      "generate-full-report",
      payload,
      {
        idempotencyKey,
        idempotencyKeyTTL: "24h",
        tags: [`user_${payload.userId}`, `report_${payload.reportRunId}`],
      }
    );

    return { taskId: handle.id };
  } catch (error) {
    logger.error("trigger_dispatch_failed", {
      error,
      reportRunId: payload.reportRunId,
      workspaceId: payload.workspaceId,
    });
    throw error;
  }
}

export async function dispatchNegotiationJob(
  payload: NegotiationJobPayload
): Promise<NegotiationJobResult> {
  logger.info("negotiation_dispatch_initiated", {
    workspaceId: payload.workspaceId,
    userId: payload.userId,
    targetOfferId: payload.targetOfferId,
  });

  if (dispatchNegotiationImpl) {
    return dispatchNegotiationImpl(payload);
  }

  if (process.env.VITEST) {
    const script = await generateNegotiationScript({
      workspaceId: payload.workspaceId,
      targetOfferId: payload.targetOfferId,
      tone: payload.tone,
      audience: payload.audience,
      context: payload.context,
    });
    return { script, targetOfferId: payload.targetOfferId };
  }

  void env.TRIGGER_SECRET_KEY;

  const result = await tasks.triggerAndWait<typeof generateNegotiationScriptTask>(
    "generate-negotiation-script",
    payload
  );

  if (!result.ok) {
    throw new Error(
      result.error instanceof Error ? result.error.message : "Negotiation generation failed"
    );
  }

  return {
    script: result.output.script,
    targetOfferId: result.output.targetOfferId,
  };
}

export async function dispatchAiExportJob(
  payload: AiExportJobPayload
): Promise<AiExportJobResult> {
  logger.info("ai_export_dispatch_initiated", {
    workspaceId: payload.workspaceId,
    userId: payload.userId,
    reportRunId: payload.reportRunId,
    format: payload.format,
  });

  if (dispatchAiExportImpl) {
    return dispatchAiExportImpl(payload);
  }

  if (process.env.VITEST) {
    if (!payload.reportSnapshot) {
      throw new Error("reportSnapshot is required for AI export in test mode");
    }
    const artifact = await generateAiExportArtifact({
      workspaceId: payload.workspaceId,
      reportRunId: payload.reportRunId,
      format: payload.format,
      reportSnapshot: payload.reportSnapshot,
    });
    return artifact;
  }

  void env.TRIGGER_SECRET_KEY;

  const result = await tasks.triggerAndWait<typeof generateAiExportTask>(
    "generate-ai-export",
    payload
  );

  if (!result.ok) {
    throw new Error(
      result.error instanceof Error ? result.error.message : "Export generation failed"
    );
  }

  return {
    content: result.output.exportArtifact.content,
    format: result.output.exportArtifact.format,
  };
}
