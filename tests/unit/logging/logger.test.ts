import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Logger } from "@/lib/logging/logger";

describe("Logger", () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let consoleSpy: any;

  beforeEach(() => {
    consoleSpy = {
      log: vi.spyOn(console, "log").mockImplementation(() => {}),
      info: vi.spyOn(console, "info").mockImplementation(() => {}),
      warn: vi.spyOn(console, "warn").mockImplementation(() => {}),
      error: vi.spyOn(console, "error").mockImplementation(() => {}),
    };
    process.env.LOG_LEVEL = "debug";
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.LOG_LEVEL;
  });

  it("outputs structured JSON logs with expected fields", () => {
    const logger = new Logger({ baseKey: "baseVal" });
    logger.info("test_msg", { extraKey: "extraVal" });

    expect(consoleSpy.info).toHaveBeenCalledTimes(1);
    const output = JSON.parse(consoleSpy.info.mock.calls[0][0]);
    expect(output.level).toBe("info");
    expect(output.msg).toBe("test_msg");
    expect(output.baseKey).toBe("baseVal");
    expect(output.extraKey).toBe("extraVal");
    expect(output.ts).toBeDefined();
  });

  it("respects the LOG_LEVEL environment variable", () => {
    process.env.LOG_LEVEL = "warn";
    const logger = new Logger();

    logger.info("should_not_log");
    expect(consoleSpy.info).not.toHaveBeenCalled();

    logger.warn("should_log");
    expect(consoleSpy.warn).toHaveBeenCalled();
  });

  it("creates child loggers that inherit and extend context", () => {
    const parent = new Logger({ parentKey: "parentVal" });
    const child = parent.child({ childKey: "childVal" });

    child.info("child_msg");
    const output = JSON.parse(consoleSpy.info.mock.calls[0][0]);
    expect(output.parentKey).toBe("parentVal");
    expect(output.childKey).toBe("childVal");
  });

  it("redacts inputs correctly", () => {
    const logger = new Logger();
    expect(logger.redact("short")).toBe("[redacted]");
    expect(logger.redact("a".repeat(150))).toBe("[redacted: 150 chars]");
    expect(logger.redact(null)).toBeNull();
  });

  it("handles non-string, null, and undefined inputs in redact()", () => {
    const logger = new Logger();
    expect(logger.redact(null)).toBeNull();
    expect(logger.redact(undefined)).toBeNull();
    expect(logger.redact(123)).toBe("[redacted]");
    expect(logger.redact(true)).toBe("[redacted]");
    expect(logger.redact("a".repeat(120))).toBe("[redacted: 120 chars]");
  });

  it("serializes an array of Error objects recursively", () => {
    const logger = new Logger();
    const error1 = new Error("err1");
    const error2 = new Error("err2");
    
    logger.error("fail", { errorsList: [error1, error2] });

    expect(consoleSpy.error).toHaveBeenCalledTimes(1);
    const output = JSON.parse(consoleSpy.error.mock.calls[0][0]);
    expect(output.errorsList).toBeInstanceOf(Array);
    expect(output.errorsList[0].name).toBe("Error");
    expect(output.errorsList[0].message).toBe("err1");
    expect(output.errorsList[0].stack).toBeDefined();
    expect(output.errorsList[1].name).toBe("Error");
    expect(output.errorsList[1].message).toBe("err2");
    expect(output.errorsList[1].stack).toBeDefined();
  });

  it("serializes AggregateError objects and their nested errors recursively", () => {
    const logger = new Logger();
    const error1 = new Error("sub-error 1");
    const error2 = new Error("sub-error 2");
    const aggregateError = new AggregateError([error1, error2], "bulk failure");

    logger.error("fail", { error: aggregateError });

    expect(consoleSpy.error).toHaveBeenCalledTimes(1);
    const output = JSON.parse(consoleSpy.error.mock.calls[0][0]);
    expect(output.error).toBeDefined();
    expect(output.error.name).toBe("AggregateError");
    expect(output.error.message).toBe("bulk failure");
    expect(output.error.errors).toBeInstanceOf(Array);
    expect(output.error.errors[0].name).toBe("Error");
    expect(output.error.errors[0].message).toBe("sub-error 1");
    expect(output.error.errors[1].name).toBe("Error");
    expect(output.error.errors[1].message).toBe("sub-error 2");
  });

  it("handles objects with throwing getters defensively during serialization", () => {
    const logger = new Logger();
    const badObject = {
      goodProp: "value",
      get badProp() {
        throw new Error("Getter failed");
      }
    };

    logger.info("msg", { data: badObject });

    expect(consoleSpy.info).toHaveBeenCalledTimes(1);
    const output = JSON.parse(consoleSpy.info.mock.calls[0][0]);
    expect(output.data.goodProp).toBe("value");
    expect(output.data.badProp).toBe("[Unserializable]");
  });

  it("serializes Error objects and their properties correctly", () => {
    const logger = new Logger();
    const testError = new Error("db down");
    // @ts-expect-error - Custom property on Error instance
    testError.customProp = "customValue";

    logger.error("fail", { error: testError });

    expect(consoleSpy.error).toHaveBeenCalledTimes(1);
    const output = JSON.parse(consoleSpy.error.mock.calls[0][0]);
    expect(output.error).toBeDefined();
    expect(output.error.name).toBe("Error");
    expect(output.error.message).toBe("db down");
    expect(output.error.stack).toBeDefined();
    expect(output.error.customProp).toBe("customValue");
  });

  it("serializes direct Error argument under error key", () => {
    const logger = new Logger();
    const testError = new Error("direct error");

    logger.error("fail", testError as unknown as LogContext);

    expect(consoleSpy.error).toHaveBeenCalledTimes(1);
    const output = JSON.parse(consoleSpy.error.mock.calls[0][0]);
    expect(output.error).toBeDefined();
    expect(output.error.name).toBe("Error");
    expect(output.error.message).toBe("direct error");
    expect(output.error.stack).toBeDefined();
  });

  it("serializes Error objects with nested cause recursively", () => {
    const logger = new Logger();
    const innerError = new Error("inner");
    const outerError = new Error("outer", { cause: innerError });

    logger.error("fail", { error: outerError });

    expect(consoleSpy.error).toHaveBeenCalledTimes(1);
    const output = JSON.parse(consoleSpy.error.mock.calls[0][0]);
    expect(output.error).toBeDefined();
    expect(output.error.name).toBe("Error");
    expect(output.error.message).toBe("outer");
    expect(output.error.cause).toBeDefined();
    expect(output.error.cause.name).toBe("Error");
    expect(output.error.cause.message).toBe("inner");
    expect(output.error.cause.stack).toBeDefined();
  });

  it("falls back correctly on invalid LOG_LEVEL environment variable", () => {
    process.env.LOG_LEVEL = "invalid_level";
    const logger = new Logger();

    // Since NODE_ENV is test, which is not production, the fallback for invalid_level should be "debug"
    // Wait, let's check: isProd is false in tests usually, so default minLevel is "debug".
    // Let's test that debug logs still work or that it falls back gracefully and doesn't throw.
    logger.debug("should log debug");
    expect(consoleSpy.log).toHaveBeenCalledTimes(1);

    // Let's also test a case where we simulate NODE_ENV === "production"
    const originalNodeEnv = process.env.NODE_ENV;
    try {
      process.env.NODE_ENV = "production";
      process.env.LOG_LEVEL = "invalid_level";
      
      const prodLogger = new Logger();
      consoleSpy.log.mockClear();
      prodLogger.debug("should not log debug in prod fallback");
      expect(consoleSpy.log).not.toHaveBeenCalled();

      prodLogger.info("should log info in prod fallback");
      expect(consoleSpy.info).toHaveBeenCalledTimes(1);
    } finally {
      process.env.NODE_ENV = originalNodeEnv;
    }
  });

  it("defaults to production log levels (info) when LOG_LEVEL is not set and NODE_ENV is production", () => {
    delete process.env.LOG_LEVEL;
    const originalNodeEnv = process.env.NODE_ENV;
    
    try {
      process.env.NODE_ENV = "production";
      const logger = new Logger();

      logger.debug("should not log debug");
      expect(consoleSpy.log).not.toHaveBeenCalled();

      logger.info("should log info");
      expect(consoleSpy.info).toHaveBeenCalledTimes(1);
    } finally {
      process.env.NODE_ENV = originalNodeEnv;
    }
  });
});
