import { logger } from "@/lib/logging/logger";
import type { Logger } from "@/lib/logging/logger";

export function clientErrorMessage(
  logKey: string,
  error: unknown,
  fallback = "An unexpected error occurred",
  log?: Logger
): string {
  const targetLog = log ?? logger;
  targetLog.error(logKey, {
    error: error instanceof Error ? error : new Error(String(error)),
  });
  return fallback;
}
