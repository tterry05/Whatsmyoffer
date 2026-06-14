import { task } from "@trigger.dev/sdk";
import { GEMINI_MODEL_FLASH } from "@/lib/ai/provider";
import { generateNegotiationScript } from "@/lib/ai/negotiation-script";
import { logger } from "@/lib/logging/logger";

export const generateNegotiationScriptTask = task({
  id: "generate-negotiation-script",
  maxDuration: 120,
  retry: {
    maxAttempts: 2,
    factor: 2,
    minTimeoutInMs: 1_000,
    maxTimeoutInMs: 15_000,
  },
  run: async (payload: {
    userId: string;
    workspaceId: string;
    targetOfferId: string;
    tone: "professional" | "assertive" | "warm";
    audience: "recruiter" | "hiring_manager" | "hr";
    context?: string;
  }, { ctx }) => {
    const triggerRunId = ctx?.run?.id;
    const log = logger.child({ triggerRunId, taskId: "generate-negotiation-script", userId: payload.userId, workspaceId: payload.workspaceId });
    log.info("negotiation_task_started");
    try {
      const script = await generateNegotiationScript({
        workspaceId: payload.workspaceId,
        targetOfferId: payload.targetOfferId,
        tone: payload.tone,
        audience: payload.audience,
        context: payload.context,
      });

      log.info("negotiation_task_completed");

      return {
        targetOfferId: payload.targetOfferId,
        script,
        providerMetadata: {
          provider: "google",
          model: GEMINI_MODEL_FLASH,
        },
      };
    } catch (error) {
      log.error("negotiation_task_failed", { error });
      throw error;
    }
  },
});
