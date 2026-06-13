import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { checkRateLimit } from "@/lib/security/rate-limit";

describe("checkRateLimit", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows requests under the limit", () => {
    expect(checkRateLimit("user:1:parse", 3, 60_000).ok).toBe(true);
    expect(checkRateLimit("user:1:parse", 3, 60_000).ok).toBe(true);
    expect(checkRateLimit("user:1:parse", 3, 60_000).ok).toBe(true);
  });

  it("blocks requests over the limit", () => {
    checkRateLimit("user:2:parse", 2, 60_000);
    checkRateLimit("user:2:parse", 2, 60_000);
    expect(checkRateLimit("user:2:parse", 2, 60_000).ok).toBe(false);
  });

  it("resets after window", () => {
    checkRateLimit("user:3:parse", 1, 60_000);
    expect(checkRateLimit("user:3:parse", 1, 60_000).ok).toBe(false);
    vi.advanceTimersByTime(60_001);
    expect(checkRateLimit("user:3:parse", 1, 60_000).ok).toBe(true);
  });
});
