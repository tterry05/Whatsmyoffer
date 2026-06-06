import { task } from "@trigger.dev/sdk";
import { GEMINI_MODEL_FLASH } from "@/lib/ai/provider";
import { generateNegotiationScript } from "@/lib/ai/negotiation-script";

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
  }) => {
    const script = await generateNegotiationScript({
      workspaceId: payload.workspaceId,
      targetOfferId: payload.targetOfferId,
      tone: payload.tone,
      audience: payload.audience,
      context: payload.context,
    });

    return {
      targetOfferId: payload.targetOfferId,
      script,
      providerMetadata: {
        provider: "google",
        model: GEMINI_MODEL_FLASH,
      },
    };
  },
});
