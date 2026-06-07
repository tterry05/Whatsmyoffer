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
});
