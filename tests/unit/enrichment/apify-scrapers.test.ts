import { describe, expect, it, vi, beforeEach } from "vitest";

const listItems = vi.fn();

vi.mock("apify-client", () => {
  class MockApifyClient {
    actor() {
      return {
        call: vi.fn().mockResolvedValue({ defaultDatasetId: "dataset-1" }),
      };
    }

    dataset() {
      return { listItems };
    }
  }

  return { ApifyClient: MockApifyClient };
});

vi.mock("@/lib/env", () => ({
  env: { APIFY_TOKEN: "test-token" },
}));

import {
  scrapeBlindReviews,
  scrapeGlassdoor,
  scrapeLayoffs,
  scrapeLevelsSalaries,
} from "@/lib/enrichment/scrapers/apify";

describe("Apify scrapers", () => {
  beforeEach(() => {
    listItems.mockReset();
  });

  it("normalizes Glassdoor ratings into sentiment", async () => {
    listItems.mockResolvedValue({
      items: [{ rating: 4.2 }, { rating: 4.0 }],
    });

    const result = await scrapeGlassdoor("Acme Corp");
    expect(result.sentiment).toBe("positive");
    expect(result.reviewCount).toBe(2);
    expect(result.source).toBe("apify-glassdoor");
  });

  it("returns unknown sentiment when Blind has no items", async () => {
    listItems.mockResolvedValue({ items: [] });

    const result = await scrapeBlindReviews("Unknown Co");
    expect(result.sentiment).toBe("unknown");
    expect(result.source).toBe("apify-blind");
  });

  it("computes Levels salary percentiles from total comp samples", async () => {
    listItems.mockResolvedValue({
      items: [
        { totalComp: 200000 },
        { totalComp: 250000 },
        { totalComp: 300000 },
        { totalComp: 350000 },
      ],
    });

    const result = await scrapeLevelsSalaries({
      companyName: "Acme",
      role: "software engineer",
      location: "Austin, TX",
    });
    expect(result.medianTotalComp).toBe(300000);
    expect(result.source).toBe("apify-levels");
  });

  it("flags negative layoff sentiment for repeated events", async () => {
    listItems.mockResolvedValue({
      items: [
        { date: "2026-01-01", employeesLaidOff: 600 },
        { date: "2026-02-01", employeesLaidOff: 400 },
        { date: "2026-03-01", employeesLaidOff: 300 },
      ],
    });

    const result = await scrapeLayoffs("BigCo");
    expect(result.eventCount).toBe(3);
    expect(result.sentiment).toBe("negative");
    expect(result.source).toBe("apify-layoffs");
  });
});
