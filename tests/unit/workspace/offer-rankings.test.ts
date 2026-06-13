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
    fieldValues: { schemaVersion: 1, fields: {} },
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
    expect(getGeocodingStatus("Austin", "TX", {})).toBe("found");
    expect(getGeocodingStatus("Smallville", "KS", {})).toBe("unknown");
  });

  it("computes weighted value from compensation fields", () => {
    const value = computeOfferWeightedValue(baseOffer, createDefaultWeights());
    expect(value).toBeGreaterThan(100_000);
  });
});
