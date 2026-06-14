import { describe, expect, it } from "vitest";
import { buildAdjustedValueClaims, buildAllSourcedClaims, toTeaserPublicClaims } from "@/lib/reports/build-sourced-claims";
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

  it("cites cache-miss when enrichment tax is absent", () => {
    const breakdown = calculateAdjustedValue({
      compensation: { baseSalary: 150_000 },
      location: { state: "CA" },
    });
    const claims = buildAdjustedValueClaims(
      { baseSalary: 150_000, state: "CA" },
      breakdown,
      new Map()
    );
    const taxClaim = claims.find((c) => c.id === "breakdown.tax");
    expect(taxClaim?.source.id).toBe("cache-miss");
    expect(taxClaim?.degraded).toBe(true);
    expect(breakdown.tax).toBe(0);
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

  it("cites user-input for adjusted value composite line", () => {
    const breakdown = calculateAdjustedValue({
      compensation: { baseSalary: 100_000 },
      location: { totalEffectiveTaxRate: 0.08, colIndex: 100 },
    });
    const claims = buildAdjustedValueClaims(
      { baseSalary: 100_000, state: "CA" },
      breakdown,
      enrichment
    );
    expect(claims.find((c) => c.id === "breakdown.adjusted")?.source.id).toBe("user-input");
  });

  it("cites Google Maps when home and office addresses are present", () => {
    const breakdown = calculateAdjustedValue({
      compensation: { baseSalary: 150_000 },
      commute: { annualCost: 3_000, annualTimeValue: 5_000 },
    });
    const claims = buildAdjustedValueClaims(
      {
        baseSalary: 150_000,
        homeAddress: "123 Main St, Austin, TX",
        officeAddress: "500 Congress Ave, Austin, TX",
      },
      breakdown,
      enrichment
    );
    expect(claims.find((c) => c.id === "breakdown.commute")?.source.id).toBe("google-maps-commute");
  });

  it("builds hidden value claims with sources", () => {
    const breakdown = calculateAdjustedValue({
      compensation: { baseSalary: 150_000, signingBonusAnnualized: 10_000 },
      location: { state: "CA", totalEffectiveTaxRate: 0.05 },
    });
    const claims = buildAllSourcedClaims(
      { baseSalary: 150_000, state: "CA", signingBonus: 10_000 },
      breakdown,
      enrichment
    );
    const hidden = claims.filter((c) => c.section === "hidden_value");
    expect(hidden.length).toBeGreaterThan(0);
    expect(hidden.every((c) => c.source.label.length > 0)).toBe(true);
  });
});
