import {
  isDegradedCategory,
  type EnrichmentCategory,
  type EnrichmentProvider,
  type EnrichmentResult,
} from "@/lib/enrichment/providers";

export class StubEnrichmentProvider implements EnrichmentProvider {
  async fetchCategory(
    category: EnrichmentCategory,
    context: { companyName: string; city?: string; state?: string }
  ): Promise<EnrichmentResult> {
    if (category === "company_health" && context.companyName.toLowerCase() === "fail-scrape") {
      throw new Error("Apify scrape infrastructure unavailable");
    }

    return {
      category,
      payload: {
        companyName: context.companyName,
        city: context.city ?? null,
        state: context.state ?? null,
        sentiment: category === "company_health" ? "unknown" : "available",
      },
      degraded: isDegradedCategory(category),
      provider: "test-stub",
    };
  }
}
