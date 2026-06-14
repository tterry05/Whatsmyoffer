import { schemaTask, tags } from "@trigger.dev/sdk";
import { z } from "zod";
import { parseOfferEphemeral } from "@/lib/ai/provider";
import { aiGenerationQueue } from "@/trigger/queues";
import { logger } from "@/lib/logging/logger";

const ParseOfferPayloadSchema = z.object({
  userId: z.string().uuid(),
  text: z.string().min(1),
});

export const parseOfferEphemeralTask = schemaTask({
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
  run: async (payload, { ctx }) => {
    const triggerRunId = ctx?.run?.id;
    const log = logger.child({ triggerRunId, taskId: "parse-offer-ephemeral", userId: payload.userId });
    log.info("parse_offer_task_started", { textLength: payload.text.length });
    try {
      await tags.add(`user_${payload.userId}`);
      const result = await parseOfferEphemeral({
        text: payload.text,
        modelRoute: "flash_lite",
      });
      log.info("parse_offer_task_completed");
      return result;
    } catch (error) {
      log.error("parse_offer_task_failed", { error });
      throw error;
    }
  },
});
