import { describe, expect, it } from "vitest";
import { buildAdjustedValueClaims, toTeaserPublicClaims } from "@/lib/reports/build-sourced-claims";
import type { EnrichmentResult } from "@/lib/enrichment/providers";
import { calculateAdjustedValue } from "@/lib/math/adjusted-value";

const enrichment = new Map<string, EnrichmentResult>([
  {
    category: "tax",
    provider: "api-ninjas-tax",
    degraded: false,
    payload: { totalEffectiveRate: 0.089 },
  },
  {
    category: "cost_of_living",
    provider: "api-ninjas-col",
    degraded: false,
    payload: { colIndex: 112 },
  },
].map((r) => [r.category, r] as const));

describe("build-sourced-claims", () => {
  it("cites api-ninjas-tax on tax line when enrichment present", () => {
    const breakdown = calculateAdjustedValue({
      compensation: { baseSalary: 150_000 },
      location: { state: "CA", colIndex: 112, totalEffectiveTaxRate: 0.089 },
    });
    const claims = buildAdjustedValueClaims(
      { baseSalary: 150_000, state: "CA" },
      breakdown,
      enrichment
    );
    const taxClaim = claims.find((c) => c.id === "breakdown.tax");
    expect(taxClaim?.source.id).toBe("api-ninjas-tax");
    expect(taxClaim?.displayValue).toMatch(/\$/);
  });

  it("cites legacy brackets when no enrichment tax rate", () => {
    const breakdown = calculateAdjustedValue({
      compensation: { baseSalary: 150_000 },
      location: { state: "CA" },
    });
    const claims = buildAdjustedValueClaims(
      { baseSalary: 150_000, state: "CA" },
      breakdown,
      new Map()
    );
    expect(claims.find((c) => c.id === "breakdown.tax")?.source.id).toBe("legacy-state-brackets");
  });

  it("strips numeric fields for teaser", () => {
    const breakdown = calculateAdjustedValue({
      compensation: { baseSalary: 150_000 },
      location: { state: "CA", totalEffectiveTaxRate: 0.05 },
    });
    const claims = buildAdjustedValueClaims(
      { baseSalary: 150_000, state: "CA" },
      breakdown,
      enrichment
    );
    const teaser = toTeaserPublicClaims(claims);
    expect(teaser.every((c) => c.numericValue === undefined)).toBe(true);
    expect(teaser.every((c) => c.displayValue === undefined)).toBe(true);
    expect(JSON.stringify(teaser)).not.toMatch(/\$[\d,]+/);
  });
});
