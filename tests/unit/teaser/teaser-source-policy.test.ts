import { describe, expect, it } from "vitest";
import { buildPublicTeaserSnapshot } from "@/lib/teaser/teaser-payload";
import { resolveSourceRef } from "@/lib/sources/source-catalog";

describe("teaser source policy", () => {
  it("never includes dollar or percent values in public JSON", () => {
    const snapshot = buildPublicTeaserSnapshot({
      rankings: [{ offerId: "a", companyName: "Acme", adjustedValue: 200_000 }],
      enrichmentByOffer: [
        {
          offerId: "a",
          highlights: [
            {
              category: "tax",
              label: "State tax drag",
              value: "8.9% effective",
              source: resolveSourceRef("api-ninjas-tax"),
            },
          ],
        },
      ],
    });
    const json = JSON.stringify(snapshot);
    expect(json).not.toMatch(/\$[\d,]+/);
    expect(json).not.toMatch(/8\.9%/);
    expect(snapshot.offers[0]?.signalChips[0]?.source?.id).toBe("api-ninjas-tax");
  });
});
