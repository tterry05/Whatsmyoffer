import { schedules } from "@trigger.dev/sdk";
import { refreshCompanyScrapes } from "@/lib/enrichment/company-scrape-refresh";

export const refreshCompanyScrapesSchedule = schedules.task({
  id: "refresh-company-scrapes",
  cron: "0 6 * * 1",
  run: async () => {
    return refreshCompanyScrapes();
  },
});
