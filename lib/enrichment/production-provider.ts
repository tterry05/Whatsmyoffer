import {
  fetchCityCostOfLiving,
  fetchStateIncomeTax,
} from "@/lib/enrichment/api-ninjas";
import { readEnrichmentCache, writeEnrichmentCache } from "@/lib/enrichment/cache";
import {
  benefitsBenchmarkCacheKey,
  companyHealthCacheKey,
  costOfLivingCacheKey,
  enrichmentDataYear,
  localEconomyCacheKey,
  salaryBenchmarkCacheKey,
  taxCacheKey,
} from "@/lib/enrichment/cache-keys";
import { normalizeCompanySlug } from "@/lib/enrichment/company-slug";
import {
  type EnrichmentCategory,
  type EnrichmentProvider,
  type EnrichmentResult,
  isDegradedCategory,
  isHardFailCategory,
} from "@/lib/enrichment/providers";
import { scrapeCompanyHealth } from "@/lib/enrichment/scrapers/apify";

const DEFAULT_SALARY_FOR_TAX = 120_000;
const DEFAULT_ROLE = "software engineer";

function ttlDays(days: number): Date {
  const expires = new Date();
  expires.setDate(expires.getDate() + days);
  return expires;
}

export class ProductionEnrichmentProvider implements EnrichmentProvider {
  async fetchCategory(
    category: EnrichmentCategory,
    context: { companyName: string; city?: string; state?: string }
  ): Promise<EnrichmentResult> {
    switch (category) {
      case "tax":
        return this.fetchTax(context);
      case "cost_of_living":
        return this.fetchCostOfLiving(context);
      case "salary_benchmark":
        return this.fetchSalaryBenchmark(context);
      case "benefits_benchmark":
        return this.fetchBenefitsBenchmark();
      case "local_economy":
        return this.fetchLocalEconomy(context);
      case "company_health":
        return this.fetchCompanyHealth(context);
      case "news_macro":
      case "quality_of_life":
      case "healthcare_access":
      case "schools_family":
        return {
          category,
          payload: { status: "skipped", reason: "not_required_for_v1_snapshot" },
          degraded: true,
          provider: "skipped",
        };
      default:
        throw new Error(`Unsupported enrichment category: ${category}`);
    }
  }

  private async fetchTax(context: {
    companyName: string;
    state?: string;
  }): Promise<EnrichmentResult> {
    if (!context.state) {
      throw new Error("State is required for tax enrichment");
    }

    const cacheKey = taxCacheKey(context.state);
    const cached = await readEnrichmentCache(cacheKey, "tax");
    if (cached) {
      return {
        category: "tax",
        payload: cached.payload,
        degraded: false,
        provider: cached.provider,
      };
    }

    const live = await fetchStateIncomeTax({
      state: context.state,
      income: DEFAULT_SALARY_FOR_TAX,
    });

    const payload = {
      state: live.state,
      income: live.income,
      stateIncomeTaxRate: live.stateIncomeTaxRate,
      totalEffectiveRate: live.totalEffectiveRate,
      totalTax: live.totalTax,
    };

    await writeEnrichmentCache({
      cacheKey,
      provider: "api-ninjas",
      category: "tax",
      sourceVersion: String(enrichmentDataYear()),
      confidence: 0.85,
      payload,
      expiresAt: ttlDays(365),
    });

    return {
      category: "tax",
      payload,
      degraded: false,
      provider: "api-ninjas",
    };
  }

  private async fetchCostOfLiving(context: {
    city?: string;
    state?: string;
  }): Promise<EnrichmentResult> {
    if (!context.city || !context.state) {
      throw new Error("City and state are required for cost-of-living enrichment");
    }

    const cacheKey = costOfLivingCacheKey(context.city, context.state);
    const cached = await readEnrichmentCache(cacheKey, "cost_of_living");
    if (cached) {
      return {
        category: "cost_of_living",
        payload: cached.payload,
        degraded: false,
        provider: cached.provider,
      };
    }

    const live = await fetchCityCostOfLiving({
      city: context.city,
      state: context.state,
    });

    const payload = {
      city: live.city,
      state: live.state,
      colIndex: live.colIndex,
      housingIndex: live.housingIndex,
    };

    await writeEnrichmentCache({
      cacheKey,
      provider: "api-ninjas",
      category: "cost_of_living",
      sourceVersion: String(enrichmentDataYear()),
      confidence: 0.8,
      payload,
      expiresAt: ttlDays(30),
    });

    return {
      category: "cost_of_living",
      payload,
      degraded: false,
      provider: "api-ninjas",
    };
  }

  private async fetchSalaryBenchmark(context: {
    city?: string;
    state?: string;
  }): Promise<EnrichmentResult> {
    const location = context.city && context.state
      ? `${context.city}, ${context.state}`
      : "US";

    const cacheKey = salaryBenchmarkCacheKey(DEFAULT_ROLE, location);
    const cached = await readEnrichmentCache(cacheKey, "salary_benchmark");
    if (cached) {
      return {
        category: "salary_benchmark",
        payload: cached.payload,
        degraded: false,
        provider: cached.provider,
      };
    }

    if (isHardFailCategory("salary_benchmark")) {
      throw new Error(
        "Salary benchmark cache miss. Run the refresh-enrichment-cache Trigger.dev job first."
      );
    }

    return {
      category: "salary_benchmark",
      payload: { status: "unknown" },
      degraded: true,
      provider: "cache-miss",
    };
  }

  private async fetchBenefitsBenchmark(): Promise<EnrichmentResult> {
    const cacheKey = benefitsBenchmarkCacheKey();
    const cached = await readEnrichmentCache(cacheKey, "benefits_benchmark");
    if (cached) {
      return {
        category: "benefits_benchmark",
        payload: cached.payload,
        degraded: false,
        provider: cached.provider,
      };
    }

    throw new Error(
      "Benefits benchmark cache miss. Run the refresh-enrichment-cache Trigger.dev job first."
    );
  }

  private async fetchLocalEconomy(context: {
    city?: string;
    state?: string;
  }): Promise<EnrichmentResult> {
    if (!context.city || !context.state) {
      throw new Error("City and state are required for local economy enrichment");
    }

    const cacheKey = localEconomyCacheKey(context.city, context.state);
    const cached = await readEnrichmentCache(cacheKey, "local_economy");
    if (cached) {
      return {
        category: "local_economy",
        payload: cached.payload,
        degraded: false,
        provider: cached.provider,
      };
    }

    throw new Error(
      "Local economy cache miss. Run the refresh-enrichment-cache Trigger.dev job first."
    );
  }

  private async fetchCompanyHealth(context: {
    companyName: string;
  }): Promise<EnrichmentResult> {
    const slug = normalizeCompanySlug(context.companyName);
    const cacheKey = companyHealthCacheKey(slug);
    const cached = await readEnrichmentCache(cacheKey, "company_health");
    if (cached) {
      return {
        category: "company_health",
        payload: cached.payload,
        degraded: cached.payload.sentiment === "unknown",
        provider: cached.provider,
      };
    }

    try {
      const live = await scrapeCompanyHealth(context.companyName);
      const payload = {
        companySlug: slug,
        companyName: live.companyName,
        glassdoorRating: live.glassdoorRating,
        reviewCount: live.reviewCount,
        sentiment: live.sentiment,
      };

      await writeEnrichmentCache({
        cacheKey,
        provider: live.source,
        category: "company_health",
        sourceVersion: String(enrichmentDataYear()),
        confidence: live.reviewCount > 0 ? 0.75 : 0.35,
        payload,
        expiresAt: ttlDays(7),
      });

      return {
        category: "company_health",
        payload,
        degraded: isDegradedCategory("company_health") || live.sentiment === "unknown",
        provider: live.source,
      };
    } catch (error) {
      throw new Error(
        error instanceof Error
          ? `Company health enrichment failed: ${error.message}`
          : "Company health enrichment failed"
      );
    }
  }
}

export function createProductionEnrichmentProvider(): ProductionEnrichmentProvider {
  return new ProductionEnrichmentProvider();
}
