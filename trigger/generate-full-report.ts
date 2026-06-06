import { task } from "@trigger.dev/sdk";
import { executeFullReportJob } from "@/trigger/offer-tasks";

export const generateFullReportTask = task({
  id: "generate-full-report",
  maxDuration: 900,
  retry: {
    maxAttempts: 2,
    factor: 2,
    minTimeoutInMs: 2_000,
    maxTimeoutInMs: 30_000,
  },
  run: async (payload: {
    workspaceId: string;
    reportRunId: string;
    userId: string;
    decisionPassId: string;
    inputVersion: number;
  }) => {
    return executeFullReportJob({
      workspaceId: payload.workspaceId,
      reportRunId: payload.reportRunId,
      userId: payload.userId,
      decisionPassId: payload.decisionPassId,
    });
  },
});
