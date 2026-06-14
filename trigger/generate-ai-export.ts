import { task } from "@trigger.dev/sdk";
import { generateAiExportArtifact } from "@/lib/ai/ai-export";
import { createAdminClient } from "@/lib/supabase/admin";
import { logger } from "@/lib/logging/logger";

export const generateAiExportTask = task({
  id: "generate-ai-export",
  maxDuration: 300,
  retry: {
    maxAttempts: 2,
    factor: 2,
    minTimeoutInMs: 1_000,
    maxTimeoutInMs: 20_000,
  },
  run: async (payload: {
    userId: string;
    workspaceId: string;
    reportRunId: string;
    format: "summary_pdf" | "comparison_table" | "negotiation_brief";
  }, { ctx }) => {
    const triggerRunId = ctx?.run?.id;
    const log = logger.child({ triggerRunId, taskId: "generate-ai-export", userId: payload.userId, workspaceId: payload.workspaceId, reportRunId: payload.reportRunId });
    log.info("ai_export_task_started");
    try {
      const supabase = createAdminClient();
      const { data: reportRun, error } = await supabase
        .from("report_runs")
        .select("id, status, report_snapshot")
        .eq("id", payload.reportRunId)
        .eq("user_id", payload.userId)
        .eq("workspace_id", payload.workspaceId)
        .single();

      if (error || !reportRun) {
        throw new Error("Completed report run not found");
      }

      if (reportRun.status !== "completed") {
        throw new Error("AI export requires a completed report run");
      }

      const artifact = await generateAiExportArtifact({
        workspaceId: payload.workspaceId,
        reportRunId: payload.reportRunId,
        format: payload.format,
        reportSnapshot: (reportRun.report_snapshot as Record<string, unknown>) ?? {},
      });

      log.info("ai_export_task_completed");

      return {
        reportRunId: payload.reportRunId,
        format: payload.format,
        status: "completed",
        exportArtifact: artifact,
      };
    } catch (error) {
      log.error("ai_export_task_failed", { error });
      throw error;
    }
  },
});
