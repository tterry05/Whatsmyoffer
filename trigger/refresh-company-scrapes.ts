import { schedules } from "@trigger.dev/sdk";
import { refreshCompanyScrapes } from "@/lib/enrichment/company-scrape-refresh";
import { logger } from "@/lib/logging/logger";

export const refreshCompanyScrapesSchedule = schedules.task({
  id: "refresh-company-scrapes",
  cron: "0 6 * * 1",
  run: async (payload, { ctx }) => {
    const triggerRunId = ctx?.run?.id;
    const log = logger.child({ triggerRunId, taskId: "refresh-company-scrapes" });
    log.info("company_scrape_refresh_started");
    try {
      const result = await refreshCompanyScrapes();
      log.info("company_scrape_refresh_completed", result);
      return result;
    } catch (error) {
      log.error("company_scrape_refresh_failed", { error });
      throw error;
    }
  },
});
