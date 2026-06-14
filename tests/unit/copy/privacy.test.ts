import { describe, expect, it } from "vitest";
import {
  PRIVACY_POLICY_PATH,
  PRIVACY_TRUST_BULLETS,
  PARSE_PRIVACY_NOTICE,
  ENRICHMENT_DATA_NOTICE,
  NEGOTIATION_PRIVACY_NOTICE,
  REPORT_PRIVACY_NOTICE,
  COMPLETION_DATA_NOTICE,
} from "@/lib/copy/privacy";

describe("privacy copy", () => {
  it("exports trust bullets for signup strip", () => {
    expect(PRIVACY_TRUST_BULLETS.length).toBeGreaterThanOrEqual(3);
    expect(PRIVACY_TRUST_BULLETS.join(" ")).toMatch(/never sold/i);
    expect(PRIVACY_TRUST_BULLETS.join(" ")).toMatch(/delete/i);
  });

  it("parse notice mentions ephemeral handling", () => {
    expect(PARSE_PRIVACY_NOTICE.body).toMatch(/do not store/i);
    expect(PARSE_PRIVACY_NOTICE.body).toMatch(/AI/i);
  });

  it("enrichment notice mentions third-party providers", () => {
    expect(ENRICHMENT_DATA_NOTICE).toMatch(/third-party/i);
    expect(ENRICHMENT_DATA_NOTICE).toMatch(/employer/i);
  });

  it("uses consistent privacy policy path", () => {
    expect(PRIVACY_POLICY_PATH).toBe("/privacy");
    expect(PARSE_PRIVACY_NOTICE.policyHref).toBe("/privacy");
  });

  it("negotiation and report notices exist", () => {
    expect(NEGOTIATION_PRIVACY_NOTICE.length).toBeGreaterThan(20);
    expect(REPORT_PRIVACY_NOTICE.length).toBeGreaterThan(20);
    expect(COMPLETION_DATA_NOTICE.length).toBeGreaterThan(20);
  });
});
