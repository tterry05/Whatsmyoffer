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
  return { taskId: `local-${payload.reportRunId}` };
}
