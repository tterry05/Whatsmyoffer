import { describe, expect, it } from "vitest";
import {
  computeOfferWeightedValue,
  getGeocodingStatus,
  rankOffersByWeightedValue,
} from "@/lib/workspace/offer-rankings";
import { createDefaultWeights } from "@/lib/math/priority-weights";

describe("offer-rankings", () => {
  const baseOffer = {
    id: "1",
    companyName: "Acme",
    title: "Engineer",
    city: "Austin",
    state: "TX",
    baseSalary: 120_000,
    targetBonusPct: null,
    targetBonusValue: null,
    signingBonus: null,
    equityAnnualizedValue: null,
    isCurrentJob: false,
    offerOrder: 0,
    employer401kMatchPct: 6,
    employer401kMaxMatchAnnual: 5000,
    healthPremiumAnnual: 2400,
    ptoDays: 15,
    commuteAnnualCost: 1200,
    commuteAnnualTimeValue: 3000,
    geoLat: 47.6062,
    geoLng: -122.3321,
  };

  it("ranks offers by weighted adjusted value", () => {
    const ranked = rankOffersByWeightedValue(
      [
        baseOffer,
        { ...baseOffer, id: "2", companyName: "Beta", baseSalary: 150_000, offerOrder: 1 },
      ],
      createDefaultWeights()
    );

    expect(ranked[0]?.id).toBe("2");
    expect(ranked[0]?.rank).toBe(1);
  });

  it("detects known city geocoding status", () => {
    expect(getGeocodingStatus("Austin", "TX")).toBe("found");
    expect(getGeocodingStatus("Smallville", "KS")).toBe("unknown");
  });

  it("computes weighted value from compensation fields", () => {
    const value = computeOfferWeightedValue(baseOffer, createDefaultWeights());
    expect(value).toBeGreaterThan(100_000);
  });

  it("reads benefit and commute values from typed columns not fieldValues", () => {
    const value = computeOfferWeightedValue({
      id: "o1",
      companyName: "Co",
      title: null,
      city: "Seattle",
      state: "WA",
      baseSalary: 100_000,
      targetBonusPct: null,
      targetBonusValue: null,
      signingBonus: null,
      equityAnnualizedValue: null,
      isCurrentJob: false,
      offerOrder: 1,
      employer401kMatchPct: 6,
      employer401kMaxMatchAnnual: 5000,
      ptoDays: 10,
      commuteAnnualCost: 1000,
      commuteAnnualTimeValue: 500,
      mathContext: { totalEffectiveTaxRate: 0.07, colIndex: 110 },
    });
    // Should include 401k match (5000 capped at 5000), PTO (400/day * 10 = 4000),
    // tax drag (-7000), COL adjustment (-10000), commute friction (-1500)
    // On top of 100k base. Must be substantially different from raw 100k.
    expect(value).toBeGreaterThan(90_000);
    expect(value).toBeLessThan(100_000);
  });
});
