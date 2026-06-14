import { queue } from "@trigger.dev/sdk";

export const enrichmentQueue = queue({
  name: "wmo-enrichment",
  concurrencyLimit: 5,
});

export const aiGenerationQueue = queue({
  name: "wmo-ai-generation",
  concurrencyLimit: 3,
});
