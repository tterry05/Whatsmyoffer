import { describe, expect, it, vi, beforeEach } from "vitest";
import { getTeaserEnrichmentHighlights } from "@/lib/enrichment/teaser-enrichment";

vi.mock("@/lib/enrichment/cache", () => ({
  readEnrichmentCache: vi.fn(),
}));

import { readEnrichmentCache } from "@/lib/enrichment/cache";

function mockCacheRow(
  provider: string,
  payload: Record<string, unknown>
) {
  return {
    cacheKey: "test-key",
    provider,
    category: "test",
    sourceVersion: "2026",
    confidence: 0.8,
    payload,
    fetchedAt: new Date().toISOString(),
    expiresAt: null,
  };
}

describe("getTeaserEnrichmentHighlights", () => {
  beforeEach(() => {
    vi.mocked(readEnrichmentCache).mockReset();
  });

  it("returns cache hits only without live API calls", async () => {
    vi.mocked(readEnrichmentCache).mockImplementation(async (key) => {
      if (key.includes("tax:CA")) {
        return mockCacheRow("api-ninjas", { totalEffectiveRate: 0.089 });
      }
      if (key.includes("col:")) {
        return mockCacheRow("api-ninjas", { colIndex: 142 });
      }
      if (key.includes("quality_of_life")) {
        return mockCacheRow("tier1-ingest", { compositeScore: 72 });
      }
      if (key.includes("healthcare")) {
        return mockCacheRow("tier1-ingest", { healthcareAccessScore: 72 });
      }
      return null;
    });

    const highlights = await getTeaserEnrichmentHighlights({
      companyName: "Google",
      city: "Mountain View",
      state: "CA",
    });

    expect(highlights.some((h) => h.category === "tax")).toBe(true);
    expect(highlights.some((h) => h.category === "cost_of_living")).toBe(true);
    expect(highlights.some((h) => h.category === "healthcare_access")).toBe(true);
    expect(highlights.some((h) => h.category === "quality_of_life")).toBe(true);
  });
});
