import { schemaTask, tags } from "@trigger.dev/sdk";
import { z } from "zod";
import { parseOfferEphemeral } from "@/lib/ai/provider";
import { aiGenerationQueue } from "@/trigger/queues";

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
  run: async (payload) => {
    await tags.add(`user_${payload.userId}`);
    return parseOfferEphemeral({
      text: payload.text,
      modelRoute: "flash_lite",
    });
  },
});
