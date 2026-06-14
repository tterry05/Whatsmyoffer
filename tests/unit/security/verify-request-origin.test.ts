import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { verifySameOriginRequest } from "@/lib/security/verify-request-origin";

function makeRequest(init: {
  origin?: string;
  referer?: string;
  contentType?: string;
}): Request {
  const headers = new Headers();
  if (init.origin) headers.set("origin", init.origin);
  if (init.referer) headers.set("referer", init.referer);
  headers.set("content-type", init.contentType ?? "application/json");
  return new Request("https://whatsmyoffer.com/api/test", {
    method: "POST",
    headers,
  });
}

describe("verifySameOriginRequest", () => {
  const originalSite = process.env.NEXT_PUBLIC_SITE_URL;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://whatsmyoffer.com";
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_SITE_URL = originalSite;
  });

  it("accepts matching Origin", () => {
    expect(
      verifySameOriginRequest(
        makeRequest({ origin: "https://whatsmyoffer.com" })
      )
    ).toBe(true);
  });

  it("rejects foreign Origin", () => {
    expect(
      verifySameOriginRequest(makeRequest({ origin: "https://evil.com" }))
    ).toBe(false);
  });

  it("accepts matching Referer when Origin absent", () => {
    expect(
      verifySameOriginRequest(
        makeRequest({ referer: "https://whatsmyoffer.com/workspace" })
      )
    ).toBe(true);
  });

  it("rejects non-JSON content type", () => {
    expect(
      verifySameOriginRequest(
        makeRequest({
          origin: "https://whatsmyoffer.com",
          contentType: "text/plain",
        })
      )
    ).toBe(false);
  });

  it("rejects when both Origin and Referer are missing", () => {
    expect(verifySameOriginRequest(makeRequest({}))).toBe(false);
  });
});
