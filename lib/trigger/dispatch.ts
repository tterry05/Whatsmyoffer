import { tasks } from "@trigger.dev/sdk";
import { env } from "@/lib/env";
import type { generateFullReportTask } from "@/trigger/generate-full-report";

export interface FullReportJobPayload {
  workspaceId: string;
  reportRunId: string;
  userId: string;
  decisionPassId: string;
  inputVersion: number;
}

type DispatchFullReportImpl = (payload: FullReportJobPayload) => Promise<{ taskId: string }>;

let dispatchImpl: DispatchFullReportImpl | null = null;

export function setDispatchFullReportImpl(impl: DispatchFullReportImpl | null) {
  dispatchImpl = impl;
}

export async function dispatchFullReportJob(
  payload: FullReportJobPayload
): Promise<{ taskId: string }> {
  if (dispatchImpl) {
    return dispatchImpl(payload);
  }

  void env.TRIGGER_SECRET_KEY;

  const handle = await tasks.trigger<typeof generateFullReportTask>(
    "generate-full-report",
    payload
  );

  return { taskId: handle.id };
}
