import {
  fetchCityCostOfLiving,
  fetchStateIncomeTax,
} from "@/lib/enrichment/api-ninjas";
import { readEnrichmentCache, writeEnrichmentCache } from "@/lib/enrichment/cache";
import {
  benefitsBenchmarkCacheKey,
  blindSummaryCacheKey,
  companyHealthCacheKey,
  costOfLivingCacheKey,
  enrichmentDataYear,
  glassdoorSummaryCacheKey,
  healthcareAccessCacheKey,
  layoffsEventsCacheKey,
  levelsSalaryCacheKey,
  localEconomyCacheKey,
  newsMacroCacheKey,
  qualityOfLifeCacheKey,
  salaryBenchmarkCacheKey,
  schoolsFamilyCacheKey,
  taxCacheKey,
} from "@/lib/enrichment/cache-keys";
import {
  resolveAliasSlug,
  resolveCompanyEntity,
} from "@/lib/enrichment/company-slug";
import { fetchCompanyNews } from "@/lib/enrichment/finnhub";
import {
  type EnrichmentCategory,
  type EnrichmentContext,
  type EnrichmentProvider,
  type EnrichmentResult,
  isDegradedCategory,
} from "@/lib/enrichment/providers";
import {
  buildHealthcareAccessPayload,
  buildQualityOfLifeComposite,
  buildSchoolsFamilyPayload,
} from "@/lib/enrichment/seeds/state-reference-data";
import { KFF_2024_BENEFITS_BENCHMARK } from "@/lib/enrichment/seeds/benefits-benchmark";
import {
  scrapeCompanyIntelligence,
  scrapeLevelsSalaries,
} from "@/lib/enrichment/scrapers/apify";
import { logger } from "@/lib/logging/logger";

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
    context: EnrichmentContext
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
        return this.fetchNewsMacro(context);
      case "quality_of_life":
        return this.fetchQualityOfLife(context);
      case "healthcare_access":
        return this.fetchHealthcareAccess(context);
      case "schools_family":
        return this.fetchSchoolsFamily(context);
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

    try {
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
    } catch (error) {
      logger.error("enrichment_provider_call_failed", {
        category: "tax",
        state: context.state,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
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

    try {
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
    } catch (error) {
      logger.error("enrichment_provider_call_failed", {
        category: "cost_of_living",
        city: context.city,
        state: context.state,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  private async fetchSalaryBenchmark(context: EnrichmentContext): Promise<EnrichmentResult> {
    const location =
      context.city && context.state ? `${context.city}, ${context.state}` : "US";
    const slug = resolveAliasSlug(context.companyName);
    const levelsKey = levelsSalaryCacheKey(slug, DEFAULT_ROLE, "all", location);
    const genericKey = salaryBenchmarkCacheKey(DEFAULT_ROLE, location);

    const cached =
      (await readEnrichmentCache(levelsKey, "salary_benchmark")) ??
      (await readEnrichmentCache(genericKey, "salary_benchmark"));

    if (cached) {
      return {
        category: "salary_benchmark",
        payload: cached.payload,
        degraded: false,
        provider: cached.provider,
      };
    }

    try {
      const live = await scrapeLevelsSalaries({
        companyName: context.companyName,
        role: DEFAULT_ROLE,
        location,
      });

      const payload = {
        companySlug: slug,
        role: live.role,
        location: live.location,
        sampleCount: live.sampleCount,
        medianTotalComp: live.medianTotalComp,
        p25TotalComp: live.p25TotalComp,
        p75TotalComp: live.p75TotalComp,
      };

      await writeEnrichmentCache({
        cacheKey: levelsKey,
        provider: live.source,
        category: "salary_benchmark",
        sourceVersion: String(enrichmentDataYear()),
        confidence: live.sampleCount > 0 ? 0.8 : 0.35,
        payload,
        expiresAt: ttlDays(7),
      });

      return {
        category: "salary_benchmark",
        payload,
        degraded: live.sampleCount === 0,
        provider: live.source,
      };
    } catch (error) {
      logger.error("enrichment_provider_call_failed", {
        category: "salary_benchmark",
        companyName: context.companyName,
        error: error instanceof Error ? error.message : String(error),
      });
      throw new Error(
        error instanceof Error
          ? `Salary benchmark enrichment failed: ${error.message}`
          : "Salary benchmark enrichment failed"
      );
    }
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

    const payload = { ...KFF_2024_BENEFITS_BENCHMARK };

    await writeEnrichmentCache({
      cacheKey,
      provider: "kff-2024-seed-fallback",
      category: "benefits_benchmark",
      sourceVersion: "2024",
      confidence: 0.65,
      payload,
      expiresAt: ttlDays(365),
    });

    return {
      category: "benefits_benchmark",
      payload,
      degraded: true,
      provider: "kff-2024-seed-fallback",
    };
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

    try {
      const live = await fetchCityCostOfLiving({
        city: context.city,
        state: context.state,
      });

      const payload = {
        city: live.city,
        state: live.state,
        colIndex: live.colIndex,
        housingIndex: live.housingIndex,
        laborMarketSignal:
          live.colIndex >= 120 ? "high_cost_growth_market" : "moderate_cost_market",
      };

      await writeEnrichmentCache({
        cacheKey,
        provider: "derived-col-index-fallback",
        category: "local_economy",
        sourceVersion: String(enrichmentDataYear()),
        confidence: 0.55,
        payload,
        expiresAt: ttlDays(30),
      });

      return {
        category: "local_economy",
        payload,
        degraded: true,
        provider: "derived-col-index-fallback",
      };
    } catch (error) {
      logger.error("enrichment_provider_call_failed", {
        category: "local_economy",
        city: context.city,
        state: context.state,
        error: error instanceof Error ? error.message : String(error),
      });
      logger.warn("enrichment_cache_miss_fallback", {
        category: "local_economy",
        city: context.city,
        state: context.state,
      });
      return {
        category: "local_economy",
        payload: {
          city: context.city,
          state: context.state,
          colIndex: 100,
          laborMarketSignal: "unknown",
          status: "seed_fallback",
        },
        degraded: true,
        provider: "seed-fallback",
      };
    }
  }

  private async fetchNewsMacro(context: EnrichmentContext): Promise<EnrichmentResult> {
    const slug = resolveAliasSlug(context.companyName);
    const cacheKey = newsMacroCacheKey(slug);
    const cached = await readEnrichmentCache(cacheKey, "news_macro");
    if (cached) {
      return {
        category: "news_macro",
        payload: cached.payload,
        degraded: false,
        provider: cached.provider,
      };
    }

    try {
      const live = await fetchCompanyNews({
        companyName: context.companyName,
        companySlug: slug,
      });
      if (live) {
        const payload = {
          companySlug: slug,
          sentiment: live.sentiment,
          articleCount: live.articles.length,
          headlines: live.articles.slice(0, 5).map((article) => article.headline),
        };

        await writeEnrichmentCache({
          cacheKey,
          provider: "finnhub",
          category: "news_macro",
          sourceVersion: String(enrichmentDataYear()),
          confidence: live.articles.length > 0 ? 0.7 : 0.3,
          payload,
          expiresAt: ttlDays(1),
        });

        return {
          category: "news_macro",
          payload,
          degraded: live.sentiment === "unknown",
          provider: "finnhub",
        };
      } else {
        logger.warn("enrichment_cache_miss_fallback", {
          category: "news_macro",
          companyName: context.companyName,
        });
        return {
          category: "news_macro",
          payload: { status: "unknown" },
          degraded: true,
          provider: "cache-miss",
        };
      }
    } catch (error) {
      logger.error("enrichment_provider_call_failed", {
        category: "news_macro",
        companyName: context.companyName,
        error: error instanceof Error ? error.message : String(error),
      });
      logger.warn("enrichment_cache_miss_fallback", {
        category: "news_macro",
        companyName: context.companyName,
      });
      return {
        category: "news_macro",
        payload: { status: "unknown" },
        degraded: true,
        provider: "cache-miss",
      };
    }
  }

  private async fetchQualityOfLife(context: EnrichmentContext): Promise<EnrichmentResult> {
    if (!context.city || !context.state) {
      return {
        category: "quality_of_life",
        payload: { status: "unknown", reason: "missing_location" },
        degraded: true,
        provider: "cache-miss",
      };
    }

    const cacheKey = qualityOfLifeCacheKey(context.city, context.state);
    const cached = await readEnrichmentCache(cacheKey, "quality_of_life");
    if (cached) {
      return {
        category: "quality_of_life",
        payload: cached.payload,
        degraded: false,
        provider: cached.provider,
      };
    }

    const payload = buildQualityOfLifeComposite(context.state, {
      city: context.city,
    });

    if (!payload) {
      logger.warn("enrichment_cache_miss_fallback", {
        category: "quality_of_life",
        city: context.city,
        state: context.state,
      });
      return {
        category: "quality_of_life",
        payload: { status: "unknown", reason: "unsupported_state" },
        degraded: true,
        provider: "cache-miss",
      };
    }

    await writeEnrichmentCache({
      cacheKey,
      provider: "state-seed",
      category: "quality_of_life",
      sourceVersion: String(enrichmentDataYear()),
      confidence: 0.65,
      payload,
      expiresAt: ttlDays(90),
    });

    return {
      category: "quality_of_life",
      payload,
      degraded: isDegradedCategory("quality_of_life"),
      provider: "state-seed",
    };
  }

  private async fetchHealthcareAccess(context: EnrichmentContext): Promise<EnrichmentResult> {
    if (!context.state) {
      return {
        category: "healthcare_access",
        payload: { status: "unknown", reason: "missing_state" },
        degraded: true,
        provider: "cache-miss",
      };
    }

    const cacheKey = healthcareAccessCacheKey(context.state);
    const cached = await readEnrichmentCache(cacheKey, "healthcare_access");
    if (cached) {
      return {
        category: "healthcare_access",
        payload: cached.payload,
        degraded: false,
        provider: cached.provider,
      };
    }

    const payload = buildHealthcareAccessPayload(context.state);
    if (!payload) {
      logger.warn("enrichment_cache_miss_fallback", {
        category: "healthcare_access",
        state: context.state,
      });
      return {
        category: "healthcare_access",
        payload: { status: "unknown", reason: "unsupported_state" },
        degraded: true,
        provider: "cache-miss",
      };
    }

    await writeEnrichmentCache({
      cacheKey,
      provider: "commonwealth-fund-seed",
      category: "healthcare_access",
      sourceVersion: String(enrichmentDataYear()),
      confidence: 0.7,
      payload,
      expiresAt: ttlDays(365),
    });

    return {
      category: "healthcare_access",
      payload,
      degraded: isDegradedCategory("healthcare_access"),
      provider: "commonwealth-fund-seed",
    };
  }

  private async fetchSchoolsFamily(context: EnrichmentContext): Promise<EnrichmentResult> {
    if (!context.familyPriority) {
      return {
        category: "schools_family",
        payload: { status: "skipped", reason: "family_priority_not_set" },
        degraded: false,
        provider: "skipped",
      };
    }

    if (!context.city || !context.state) {
      return {
        category: "schools_family",
        payload: { status: "unknown", reason: "missing_location" },
        degraded: true,
        provider: "cache-miss",
      };
    }

    const cacheKey = schoolsFamilyCacheKey(context.city, context.state);
    const cached = await readEnrichmentCache(cacheKey, "schools_family");
    if (cached) {
      return {
        category: "schools_family",
        payload: cached.payload,
        degraded: false,
        provider: cached.provider,
      };
    }

    const payload = buildSchoolsFamilyPayload(context.city, context.state);
    if (!payload) {
      logger.warn("enrichment_cache_miss_fallback", {
        category: "schools_family",
        city: context.city,
        state: context.state,
      });
      return {
        category: "schools_family",
        payload: { status: "unknown", reason: "unsupported_state" },
        degraded: true,
        provider: "cache-miss",
      };
    }

    await writeEnrichmentCache({
      cacheKey,
      provider: "nces-state-proxy",
      category: "schools_family",
      sourceVersion: String(enrichmentDataYear()),
      confidence: 0.6,
      payload,
      expiresAt: ttlDays(365),
    });

    return {
      category: "schools_family",
      payload,
      degraded: false,
      provider: "nces-state-proxy",
    };
  }

  private async fetchCompanyHealth(context: EnrichmentContext): Promise<EnrichmentResult> {
    const entity = await resolveCompanyEntity(context.companyName);
    const slug = entity.slug;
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
      const live = await scrapeCompanyIntelligence(entity.displayName);
      const reviewCount =
        (live.glassdoor?.reviewCount ?? 0) + (live.blind?.reviewCount ?? 0);

      const payload = {
        companySlug: slug,
        companyName: live.companyName,
        entityIds: {
          glassdoor: entity.glassdoorEmployerId,
          blind: entity.blindCompanyId,
          levels: entity.levelsCompanySlug,
        },
        glassdoor: live.glassdoor,
        blind: live.blind,
        layoffs: live.layoffs,
        glassdoorRating: live.glassdoor?.rating ?? null,
        recommendPercent: live.glassdoor?.recommendPercent ?? null,
        blindAverageRating: live.blind?.averageRating ?? null,
        layoffEventCount: live.layoffs?.eventCount ?? 0,
        reviewCount,
        sentiment: live.sentiment,
        sources: live.sources,
      };

      const cacheWrites = [
        writeEnrichmentCache({
          cacheKey,
          provider: live.sources.join("+") || "apify",
          category: "company_health",
          sourceVersion: String(enrichmentDataYear()),
          confidence: reviewCount > 0 ? 0.8 : 0.35,
          payload,
          expiresAt: ttlDays(7),
        }),
      ];

      if (live.glassdoor) {
        cacheWrites.push(
          writeEnrichmentCache({
            cacheKey: glassdoorSummaryCacheKey(slug),
            provider: live.glassdoor.source,
            category: "company_health",
            sourceVersion: String(enrichmentDataYear()),
            confidence: live.glassdoor.reviewCount > 0 ? 0.75 : 0.3,
            payload: live.glassdoor as unknown as Record<string, unknown>,
            expiresAt: ttlDays(7),
          })
        );
      }

      if (live.blind) {
        cacheWrites.push(
          writeEnrichmentCache({
            cacheKey: blindSummaryCacheKey(slug),
            provider: live.blind.source,
            category: "company_health",
            sourceVersion: String(enrichmentDataYear()),
            confidence: live.blind.reviewCount > 0 ? 0.75 : 0.3,
            payload: live.blind as unknown as Record<string, unknown>,
            expiresAt: ttlDays(7),
          })
        );
      }

      if (live.layoffs) {
        cacheWrites.push(
          writeEnrichmentCache({
            cacheKey: layoffsEventsCacheKey(slug),
            provider: live.layoffs.source,
            category: "company_health",
            sourceVersion: String(enrichmentDataYear()),
            confidence: 0.7,
            payload: live.layoffs as unknown as Record<string, unknown>,
            expiresAt: ttlDays(7),
          })
        );
      }

      await Promise.all(cacheWrites);

      return {
        category: "company_health",
        payload,
        degraded: isDegradedCategory("company_health") || live.sentiment === "unknown",
        provider: live.sources.join("+") || "apify",
      };
    } catch (error) {
      logger.error("enrichment_provider_call_failed", {
        category: "company_health",
        companyName: context.companyName,
        error: error instanceof Error ? error.message : String(error),
      });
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
