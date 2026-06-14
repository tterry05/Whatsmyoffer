import { AbortTaskRunError, metadata, tags, task } from "@trigger.dev/sdk";
import { executeFullReportJob } from "@/trigger/offer-tasks";
import { runFullEnrichmentTask } from "@/trigger/run-full-enrichment";
import { logger } from "@/lib/logging/logger";

export const generateFullReportTask = task({
  id: "generate-full-report",
  maxDuration: 900,
  retry: {
    maxAttempts: 2,
    factor: 2,
    minTimeoutInMs: 2_000,
    maxTimeoutInMs: 30_000,
  },
  run: async (
    payload: {
      workspaceId: string;
      reportRunId: string;
      userId: string;
      decisionPassId: string;
      inputVersion: number;
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    { ctx } = {} as any
  ) => {
    const triggerRunId = ctx?.run?.id;
    const taskLogger = logger.child({
      triggerRunId,
      reportRunId: payload.reportRunId,
      workspaceId: payload.workspaceId,
      userId: payload.userId,
    });

    taskLogger.info("report_task_started", { payload });

    try {
      await tags.add(`user_${payload.userId}`);
      await tags.add(`report_${payload.reportRunId}`);

      metadata.set("step", "validate").set("progress", 5);
      metadata.set("step", "enrichment").set("progress", 15);

      const enrichmentResult = await runFullEnrichmentTask.triggerAndWait({
        workspaceId: payload.workspaceId,
        reportRunId: payload.reportRunId,
        userId: payload.userId,
      });

      if (!enrichmentResult.ok) {
        const errorMessage =
          enrichmentResult.error instanceof Error
            ? enrichmentResult.error.message
            : "unknown error";
        throw new AbortTaskRunError(
          `Report enrichment failed. Quota must remain unchanged. ${errorMessage}`
        );
      }

      metadata.set("step", "narrative").set("progress", 70);

      const result = await executeFullReportJob({
        workspaceId: payload.workspaceId,
        reportRunId: payload.reportRunId,
        userId: payload.userId,
        decisionPassId: payload.decisionPassId,
        enrichmentByOfferId: enrichmentResult.output.enrichmentByOfferId,
      });

      metadata.set("step", "completed").set("progress", 100);

      taskLogger.info("report_task_completed");

      return result;
    } catch (error) {
      taskLogger.error("report_task_failed", { error });
      throw error;
    }
  },
});

