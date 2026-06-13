import { describe, expect, it } from "vitest";
import { buildPublicTeaserSnapshot } from "@/lib/teaser/teaser-payload";
import { resolveSourceRef } from "@/lib/sources/source-catalog";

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
          highlights: [
            {
              category: "tax",
              label: "Tax",
              value: "Modeled",
              source: resolveSourceRef("api-ninjas-tax"),
            },
          ],
        },
        {
          offerId: "b",
          highlights: [
            {
              category: "col",
              label: "COL",
              value: "Indexed",
              source: resolveSourceRef("api-ninjas-col"),
            },
          ],
        },
      ],
    });

    expect(snapshot.schemaVersion).toBe(3);
    expect(snapshot.rankings[0]?.companyName).toBe("Acme");
    expect(snapshot.rankings[0]?.adjustedValueHidden).toBe(true);
    expect(snapshot.rankings[0]).not.toHaveProperty("adjustedValue");
    expect(snapshot.factorCount).toBeGreaterThan(0);
    expect(snapshot.paywallMessage).toMatch(/Decision Pass/i);
    expect(snapshot.sourceCount).toBeGreaterThan(0);
    expect(snapshot.sourcesSummary.length).toBeGreaterThan(0);
    expect(snapshot.offers[0]?.signalChips[0]?.source?.label).toBeTruthy();
  });
});
