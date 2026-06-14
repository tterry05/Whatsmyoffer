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

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private serializeValue(val: any): any {
    if (Array.isArray(val)) {
      return val.map((item) => this.serializeValue(item));
    }
    if (val instanceof Error) {
      const { name, message, stack, ...rest } = val;
      const serializedRest: Record<string, unknown> = {};
      for (const k of Object.keys(rest)) {
        serializedRest[k] = this.serializeValue((rest as Record<string, unknown>)[k]);
      }
      if ("cause" in val && val.cause !== undefined) {
        serializedRest.cause = this.serializeValue(val.cause);
      }
      if ("errors" in val) {
        const errors = (val as Record<string, unknown>).errors;
        if (Array.isArray(errors)) {
          serializedRest.errors = errors.map((e) => this.serializeValue(e));
        }
      }
      return {
        name,
        message,
        stack,
        ...serializedRest,
      };
    }
    if (val && typeof val === "object" && !Array.isArray(val)) {
      if (typeof val.toJSON === "function") {
        return val.toJSON();
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const res: Record<string, any> = {};
      for (const k of Object.keys(val)) {
        try {
          res[k] = this.serializeValue((val as Record<string, unknown>)[k]);
        } catch {
          res[k] = "[Unserializable]";
        }
      }
      return res;
    }
    return val;
  }

  private write(level: LogLevel, msg: string, details?: LogContext) {
    if (details instanceof Error) {
      details = { error: details };
    }
    const isProd = process.env.NODE_ENV === "production";
    const rawMinLevel = process.env.LOG_LEVEL;
    const levels: Record<LogLevel, number> = { debug: 0, info: 1, warn: 2, error: 3 };
    const minLevel = (rawMinLevel && rawMinLevel in levels)
      ? (rawMinLevel as LogLevel)
      : (isProd ? "info" : "debug");

    if (levels[level] < levels[minLevel]) {
      return;
    }

    const rawPayload = {
      level,
      msg,
      ...this.context,
      ...details,
      ts: new Date().toISOString(),
    };

    const payload = this.serializeValue(rawPayload);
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

  redact(val: unknown, maxLen = 100): string | null {
    if (val === null || val === undefined) return null;
    const str = typeof val === "string" ? val : String(val);
    if (str.length <= maxLen) return "[redacted]";
    return `[redacted: ${str.length} chars]`;
  }
}

export const logger = new Logger();
