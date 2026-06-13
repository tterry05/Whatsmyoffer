import { schedules } from "@trigger.dev/sdk";
import { refreshTier1EnrichmentCache } from "@/lib/enrichment/tier1-refresh";
import { logger } from "@/lib/logging/logger";

export const refreshEnrichmentCacheSchedule = schedules.task({
  id: "refresh-enrichment-cache",
  cron: "0 6 1 * *",
  run: async (payload, { ctx }) => {
    const triggerRunId = ctx?.run?.id;
    const log = logger.child({ triggerRunId, taskId: "refresh-enrichment-cache" });
    log.info("tier1_refresh_started");
    try {
      const result = await refreshTier1EnrichmentCache();
      log.info("tier1_refresh_completed", result);
      return result;
    } catch (error) {
      log.error("tier1_refresh_failed", { error });
      throw error;
    }
  },
});
