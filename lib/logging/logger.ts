import "server-only";

export type LogLevel = "debug" | "info" | "warn" | "error";

export interface LogContext {
  requestId?: string;
  correlationId?: string;
  userId?: string;
  workspaceId?: string;
  offerId?: string;
  reportRunId?: string;
  taskId?: string;
  triggerRunId?: string;
  stripeEventId?: string;
  route?: string;
  action?: string;
  eventType?: string;
  provider?: string;
  category?: string;
  durationMs?: number;
  status?: string | number;
  failureCode?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

export class Logger {
  constructor(private context: LogContext = {}) {}

  child(newContext: LogContext): Logger {
    return new Logger({ ...this.context, ...newContext });
  }

  debug(msg: string, details?: LogContext) {
    this.write("debug", msg, details);
  }

  info(msg: string, details?: LogContext) {
    this.write("info", msg, details);
  }

  warn(msg: string, details?: LogContext) {
    this.write("warn", msg, details);
  }

  error(msg: string, details?: LogContext) {
    this.write("error", msg, details);
  }

  private write(level: LogLevel, msg: string, details?: LogContext) {
    const isProd = process.env.NODE_ENV === "production";
    const minLevel = process.env.LOG_LEVEL || (isProd ? "info" : "debug");

    const levels: Record<LogLevel, number> = { debug: 0, info: 1, warn: 2, error: 3 };
    if (levels[level] < levels[minLevel as LogLevel]) {
      return;
    }

    const payload = {
      level,
      msg,
      ...this.context,
      ...details,
      ts: new Date().toISOString(),
    };

    const output = JSON.stringify(payload);
    if (level === "error") {
      console.error(output);
    } else if (level === "warn") {
      console.warn(output);
    } else if (level === "info") {
      console.info(output);
    } else {
      console.log(output);
    }
  }

  redact(val: string | undefined | null, maxLen = 100): string | null {
    if (!val) return null;
    if (val.length <= maxLen) return "[redacted]";
    return `[redacted: ${val.length} chars]`;
  }
}

export const logger = new Logger();
