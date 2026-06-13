import { describe, expect, it } from "vitest";
import { buildPublicTeaserSnapshot } from "@/lib/teaser/teaser-payload";

describe("buildPublicTeaserSnapshot", () => {
  it("hides exact adjusted values from public teaser payload", () => {
    const snapshot = buildPublicTeaserSnapshot({
      rankings: [
        { offerId: "a", companyName: "Acme", adjustedValue: 142_000 },
        { offerId: "b", companyName: "Beta", adjustedValue: 126_000 },
      ],
      enrichmentByOffer: [
        {
          offerId: "a",
          highlights: [{ category: "tax", label: "Tax", value: "Modeled" }],
        },
        {
          offerId: "b",
          highlights: [{ category: "col", label: "COL", value: "Indexed" }],
        },
      ],
    });

    expect(snapshot.schemaVersion).toBe(2);
    expect(snapshot.rankings[0]?.companyName).toBe("Acme");
    expect(snapshot.rankings[0]?.adjustedValueHidden).toBe(true);
    expect(snapshot.rankings[0]).not.toHaveProperty("adjustedValue");
    expect(snapshot.factorCount).toBeGreaterThan(0);
    expect(snapshot.paywallMessage).toMatch(/Decision Pass/i);
  });
});
