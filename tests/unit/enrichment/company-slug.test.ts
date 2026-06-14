import { describe, expect, it } from "vitest";
import { normalizeCompanySlug, resolveAliasSlug } from "@/lib/enrichment/company-slug";

describe("company slug resolution", () => {
  it("normalizes company names to slugs", () => {
    expect(normalizeCompanySlug("Stripe, Inc.")).toBe("stripe-inc");
  });

  it("resolves common aliases to canonical slugs", () => {
    expect(resolveAliasSlug("Facebook")).toBe("meta");
    expect(resolveAliasSlug("Google LLC")).toBe("alphabet");
    expect(resolveAliasSlug("Unknown Startup")).toBe("unknown-startup");
  });
});
