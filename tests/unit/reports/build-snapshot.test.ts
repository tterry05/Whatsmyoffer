import { describe, expect, it } from "vitest";
import { buildFullReportSnapshot } from "@/lib/reports/build-snapshot";
import type { EnrichmentResult } from "@/lib/enrichment/providers";

const baseEnrichment: EnrichmentResult[] = [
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
    payload: { colIndex: 110 },
  },
  {
    category: "salary_benchmark",
    provider: "test",
    degraded: false,
    payload: { medianBase: 130000 },
  },
  {
    category: "benefits_benchmark",
    provider: "test",
    degraded: false,
    payload: { employer401kMatchPct: 6, healthcarePremiumDeltaAnnual: 2400, ptoDaysMedian: 15 },
  },
  {
    category: "company_health",
    provider: "test",
    degraded: true,
    payload: { sentiment: "positive" },
  },
  {
    category: "quality_of_life",
    provider: "test",
    degraded: false,
    payload: { compositeScore: 78 },
  },
];

describe("buildFullReportSnapshot", () => {
  it("builds PRD-shaped snapshot with rankings and cross-offer analysis", () => {
    const snapshot = buildFullReportSnapshot({
      workspaceId: "ws-1",
      inputVersion: 3,
      offers: [
        {
          id: "offer-a",
          companyName: "Acme",
          city: "Austin",
          state: "TX",
          baseSalary: 140000,
          adjustedValue: 135000,
        },
        {
          id: "offer-b",
          companyName: "Beta",
          city: "Seattle",
          state: "WA",
          baseSalary: 160000,
          adjustedValue: 150000,
        },
      ],
      enrichmentByOfferId: {
        "offer-a": baseEnrichment,
        "offer-b": baseEnrichment,
      },
      narrative: "Comparison narrative.",
    });

    expect(snapshot.schemaVersion).toBe(2);
    expect(snapshot.inputVersion).toBe(3);
    expect(snapshot.rankings[0].companyName).toBe("Beta");
    expect(snapshot.rankings[0].rank).toBe(1);
    expect(snapshot.perOffer["offer-b"].signals.length).toBeGreaterThan(0);
    expect(snapshot.perOffer["offer-b"].riskFlags).toBeInstanceOf(Array);
    expect(snapshot.perOffer["offer-b"].nextSteps.length).toBeGreaterThan(0);
    expect(snapshot.perOffer["offer-b"].hiddenValue.length).toBeGreaterThan(0);
    expect(snapshot.perOffer["offer-b"].sourcedClaims?.length).toBeGreaterThan(0);
    expect(snapshot.crossOffer.recommendedFit?.offerId).toBe("offer-b");
    expect(snapshot.crossOffer.leavingOnTable).toHaveLength(1);
    expect(snapshot.narrative).toBe("Comparison narrative.");
    expect(snapshot.enrichment.byOfferId["offer-a"]).toHaveLength(baseEnrichment.length);
    expect(snapshot.enrichment.summary.length).toBeGreaterThan(0);
    expect(snapshot.offers).toHaveLength(2);
    expect(snapshot.offers[0].companyName).toBeTruthy();
    expect(snapshot.sourcesAppendix?.length).toBeGreaterThan(0);
    expect(snapshot.methodology?.disclaimer).toMatch(/not tax/i);
  });
});
