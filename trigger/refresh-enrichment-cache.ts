import { schedules } from "@trigger.dev/sdk";
import { refreshTier1EnrichmentCache } from "@/lib/enrichment/tier1-refresh";

export const refreshEnrichmentCacheSchedule = schedules.task({
  id: "refresh-enrichment-cache",
  cron: "0 6 1 * *",
  run: async () => {
    return refreshTier1EnrichmentCache();
  },
});
