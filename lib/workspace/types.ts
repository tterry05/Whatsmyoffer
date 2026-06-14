export const WORKSPACE_PRIORITY_KEYS = [
  "compensation",
  "location",
  "growth",
  "family",
  "worklife",
] as const;

export type WorkspacePriorityKey = (typeof WORKSPACE_PRIORITY_KEYS)[number];

export interface EntitlementInfo {
  active: boolean;
  pass: {
    id: string;
    expiresAt: string;
    reportLimit: number;
    reportRunsUsed: number;
    remaining: number;
  } | null;
}
