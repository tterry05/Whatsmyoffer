import { describe, expect, it } from "vitest";

import {
  workspaceEntryLabel,
  workspaceEntryShortLabel,
} from "@/lib/feature-flags/workspace-entry";
import { EARLY_ACCESS_HREF, WORKSPACE_LOGIN_HREF } from "@/lib/feature-flags/constants";

describe("workspace entry helpers", () => {
  it("uses login path labels when live", () => {
    expect(workspaceEntryLabel(true)).toBe("Sign in to workspace");
    expect(workspaceEntryShortLabel(true)).toBe("Sign in");
  });

  it("uses waitlist labels when not live", () => {
    expect(workspaceEntryLabel(false)).toBe("Join the waitlist");
    expect(workspaceEntryShortLabel(false)).toBe("Join waitlist");
  });

  it("exposes stable href constants", () => {
    expect(WORKSPACE_LOGIN_HREF).toBe("/login?next=/workspace");
    expect(EARLY_ACCESS_HREF).toBe("/early-access");
  });
});
