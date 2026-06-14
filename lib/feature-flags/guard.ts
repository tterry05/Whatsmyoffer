import { isGoLiveEnabled, isGoLiveGatingActive } from "@/lib/feature-flags/read";

export class GoLiveDisabledError extends Error {
  constructor(message = "The workspace is not available yet.") {
    super(message);
    this.name = "GoLiveDisabledError";
  }
}

export async function assertGoLiveEnabled(): Promise<void> {
  if (!isGoLiveGatingActive()) {
    return;
  }
  if (!(await isGoLiveEnabled())) {
    throw new GoLiveDisabledError();
  }
}
