import { cache } from "react";
import {
  EARLY_ACCESS_HREF,
  WORKSPACE_LOGIN_HREF,
} from "@/lib/feature-flags/constants";
import { isGoLiveEnabled } from "@/lib/feature-flags/read";

export const getWorkspaceEntryHref = cache(async (): Promise<string> => {
  return (await isGoLiveEnabled()) ? WORKSPACE_LOGIN_HREF : EARLY_ACCESS_HREF;
});

export function workspaceEntryLabel(goLive: boolean): string {
  return goLive ? "Sign in to workspace" : "Join the waitlist";
}

export function workspaceEntryShortLabel(goLive: boolean): string {
  return goLive ? "Sign in" : "Join waitlist";
}
