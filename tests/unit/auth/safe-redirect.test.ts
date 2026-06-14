import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import {
  sanitizeRedirectPath,
  sanitizeRedirectUrl,
  buildAuthCallbackUrl,
} from "@/lib/auth/safe-redirect";

describe("sanitizeRedirectPath", () => {
  it("allows valid relative paths", () => {
    expect(sanitizeRedirectPath("/workspace")).toBe("/workspace");
    expect(sanitizeRedirectPath("/report/abc?tab=1")).toBe("/report/abc?tab=1");
  });

  it("rejects protocol-relative and absolute URLs", () => {
    expect(sanitizeRedirectPath("//evil.com")).toBe("/workspace");
    expect(sanitizeRedirectPath("https://evil.com")).toBe("/workspace");
  });

  it("rejects backslash and userinfo tricks", () => {
    expect(sanitizeRedirectPath("/\\evil.com")).toBe("/workspace");
    expect(sanitizeRedirectPath("/@evil.com")).toBe("/workspace");
  });

  it("uses custom fallback", () => {
    expect(sanitizeRedirectPath(null, "/dashboard")).toBe("/dashboard");
  });
});

describe("sanitizeRedirectUrl", () => {
  const original = process.env.NEXT_PUBLIC_SITE_URL;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://whatsmyoffer.com";
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_SITE_URL = original;
  });

  it("accepts callback URLs on configured site", () => {
    const result = sanitizeRedirectUrl(
      "https://whatsmyoffer.com/auth/callback?next=%2Fworkspace"
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.url).toBe(
        "https://whatsmyoffer.com/auth/callback?next=%2Fworkspace"
      );
    }
  });

  it("rejects external hosts", () => {
    expect(
      sanitizeRedirectUrl("https://evil.com/auth/callback?next=/workspace").ok
    ).toBe(false);
  });

  it("accepts localhost in development", () => {
    vi.stubEnv("NODE_ENV", "development");
    const result = sanitizeRedirectUrl(
      "http://localhost:3000/auth/callback?next=%2Fworkspace"
    );
    expect(result.ok).toBe(true);
    vi.unstubAllEnvs();
  });
});

describe("buildAuthCallbackUrl", () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://whatsmyoffer.com";
  });

  it("builds a safe callback URL", () => {
    expect(buildAuthCallbackUrl("//evil.com")).toBe(
      "https://whatsmyoffer.com/auth/callback?next=%2Fworkspace"
    );
    expect(buildAuthCallbackUrl("/workspace")).toBe(
      "https://whatsmyoffer.com/auth/callback?next=%2Fworkspace"
    );
  });
});
