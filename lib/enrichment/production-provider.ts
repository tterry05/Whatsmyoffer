import {
  fetchIncomeTaxWithCache,
  fetchCostOfLivingWithCache,
  fetchMacroBundleWithCache,
  fetchEarningsWithCache,
  fetchInsiderActivityWithCache,
  fetchAirQualityWithCache,
  fetchHospitalsWithCache,
} from "@/lib/enrichment/sources/api-ninjas";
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
import { fetchBenefitsIncidenceBenchmark, fetchStateUnemploymentRate } from "@/lib/enrichment/providers/bls";
import { fetchStateOewsWageProxy } from "@/lib/enrichment/providers/bls-oews";
import { fetchStateMedianIncome } from "@/lib/enrichment/providers/census-acs";
import { fetchStateHospitalCount } from "@/lib/enrichment/providers/cms";
import { fetchSecEdgarSummary } from "@/lib/enrichment/providers/sec-edgar";
import { fetchCityAirQuality } from "@/lib/enrichment/sources/epa-airnow";
import { fetchStateCrimeSummary } from "@/lib/enrichment/sources/fbi-crime";
import {
  scrapeCompanyIntelligence,
  scrapeLevelsSalaries,
} from "@/lib/enrichment/scrapers/apify";
import { logger } from "@/lib/logging/logger";


function ttlDays(days: number): Date {
  const expires = new Date();
  expires.setDate(expires.getDate() + days);
  return expires;
}

const DEFAULT_ROLE = "software engineer";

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

  private async fetchTax(context: EnrichmentContext): Promise<EnrichmentResult> {
    if (!context.state) {
      throw new Error("State is required for tax enrichment");
    }

    try {
      const { payload, provider } = await fetchIncomeTaxWithCache({
        state: context.state,
        income: context.income,
        filingStatus: context.filingStatus,
      });

      return {
        category: "tax",
        payload: payload as unknown as Record<string, unknown>,
        degraded: false,
        provider,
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

  private async fetchCostOfLiving(context: EnrichmentContext): Promise<EnrichmentResult> {
    if (!context.city || !context.state) {
      throw new Error("City and state are required for cost-of-living enrichment");
    }

    try {
      const { payload, provider } = await fetchCostOfLivingWithCache({
        city: context.city,
        state: context.state,
        zip: context.zipCode,
      });

      return {
        category: "cost_of_living",
        payload: payload as unknown as Record<string, unknown>,
        degraded: payload.colIndexSource === "property-tax-proxy",
        provider,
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

      if (live.sampleCount === 0) {
        const [oews, census] = await Promise.all([
          context.state ? fetchStateOewsWageProxy(context.state) : Promise.resolve(null),
          context.state ? fetchStateMedianIncome(context.state) : Promise.resolve(null),
        ]);
        const medianBase = oews?.meanAnnualWage ?? census?.medianHouseholdIncome ?? null;
        if (medianBase != null) {
          const fallbackPayload = {
            role: DEFAULT_ROLE,
            location,
            sampleCount: 0,
            medianTotalComp: medianBase,
            medianBase,
            benchmarkType: oews ? "bls-oews-national-mean" : "census-median-income-proxy",
          };
          const provider = oews ? "bls-oews" : "census-acs-proxy";
          await writeEnrichmentCache({
            cacheKey: genericKey,
            provider,
            category: "salary_benchmark",
            sourceVersion: String(enrichmentDataYear()),
            confidence: 0.55,
            payload: fallbackPayload,
            expiresAt: ttlDays(30),
          });
          return {
            category: "salary_benchmark",
            payload: fallbackPayload,
            degraded: true,
            provider,
          };
        }
      }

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

    const bls = await fetchBenefitsIncidenceBenchmark();
    if (!bls) {
      throw new Error(
        "Benefits benchmark enrichment failed: BLS unavailable and cache miss — run tier1 cron"
      );
    }

    const payload = {
      blsHealthCoveragePct: bls.healthInsuranceCoveragePct,
      source: "bls-ebs",
    };
    const provider = "bls-ebs";

    await writeEnrichmentCache({
      cacheKey,
      provider,
      category: "benefits_benchmark",
      sourceVersion: String(enrichmentDataYear()),
      confidence: 0.8,
      payload,
      expiresAt: ttlDays(365),
    });

    return {
      category: "benefits_benchmark",
      payload,
      degraded: false,
      provider,
    };
  }

  private async fetchLocalEconomy(context: EnrichmentContext): Promise<EnrichmentResult> {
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
      const [colResult, bls, census] = await Promise.all([
        fetchCostOfLivingWithCache({
          city: context.city,
          state: context.state,
          zip: context.zipCode,
        }),
        fetchStateUnemploymentRate(context.state),
        fetchStateMedianIncome(context.state),
      ]);

      const col = colResult.payload;
      const hasLiveLabor = Boolean(bls?.unemploymentRate != null || census?.medianHouseholdIncome);
      const payload = {
        city: col.city,
        state: col.state,
        colIndex: col.colIndex,
        housingIndex: col.housingIndex,
        propertyTaxMedian: col.propertyTaxMedian,
        salesTaxTotalRate: col.salesTaxTotalRate,
        mortgageRate30Y: col.mortgageRate30Y,
        unemploymentRate: bls?.unemploymentRate ?? null,
        medianHouseholdIncome: census?.medianHouseholdIncome ?? null,
        laborMarketSignal:
          bls?.unemploymentRate != null && bls.unemploymentRate < 4
            ? "tight_labor_market"
            : col.colIndex >= 120
              ? "high_cost_growth_market"
              : "moderate_cost_market",
      };

      const provider = hasLiveLabor ? "api-ninjas-housing+bls-census" : colResult.provider;

      await writeEnrichmentCache({
        cacheKey,
        provider,
        category: "local_economy",
        sourceVersion: String(enrichmentDataYear()),
        confidence: hasLiveLabor ? 0.75 : 0.55,
        payload,
        expiresAt: ttlDays(30),
      });

      return {
        category: "local_economy",
        payload,
        degraded: !hasLiveLabor,
        provider,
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
          status: "unknown",
          reason: "live_fetch_failed",
        },
        degraded: true,
        provider: "cache-miss",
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
      const [finnhubNews, macro] = await Promise.all([
        fetchCompanyNews({
          companyName: context.companyName,
          companySlug: slug,
        }),
        fetchMacroBundleWithCache().catch(() => null),
      ]);

      if (finnhubNews) {
        const payload = {
          companySlug: slug,
          sentiment: finnhubNews.sentiment,
          articleCount: finnhubNews.articles.length,
          headlines: finnhubNews.articles.slice(0, 5).map((article) => article.headline),
          macro: macro ?? undefined,
        };

        await writeEnrichmentCache({
          cacheKey,
          provider: macro ? "finnhub+api-ninjas-macro" : "finnhub",
          category: "news_macro",
          sourceVersion: String(enrichmentDataYear()),
          confidence: finnhubNews.articles.length > 0 ? 0.7 : 0.3,
          payload,
          expiresAt: ttlDays(1),
        });

        return {
          category: "news_macro",
          payload,
          degraded: finnhubNews.sentiment === "unknown",
          provider: macro ? "finnhub+api-ninjas-macro" : "finnhub",
        };
      }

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

    const [crime, air, ninjasAir] = await Promise.all([
      fetchStateCrimeSummary(context.state),
      fetchCityAirQuality(context.city, context.state),
      fetchAirQualityWithCache({ city: context.city, state: context.state }).catch(() => null),
    ]);

    const effectiveAqi = air?.aqi ?? ninjasAir?.overallAqi ?? null;

    if (!crime && effectiveAqi == null) {
      logger.warn("enrichment_cache_miss_fallback", {
        category: "quality_of_life",
        city: context.city,
        state: context.state,
      });
      return {
        category: "quality_of_life",
        payload: { status: "unknown", reason: "cache_miss_run_tier1_cron" },
        degraded: true,
        provider: "cache-miss",
      };
    }

    const safetyScore =
      crime?.violentCrimeRate != null
        ? Math.max(0, Math.min(100, 200 - crime.violentCrimeRate))
        : null;
    const airScore =
      effectiveAqi != null ? Math.max(0, Math.min(100, 150 - effectiveAqi)) : null;
    const components = [safetyScore, airScore].filter((v): v is number => v != null);
    const compositeScore =
      components.length > 0
        ? Math.round(components.reduce((a, b) => a + b, 0) / components.length)
        : null;

    const payload = {
      city: context.city,
      state: context.state,
      compositeScore,
      safetyScore,
      ...(crime ? { violentCrimeRate: crime.violentCrimeRate, crimeSource: crime.source } : {}),
      ...(air
        ? { aqi: air.aqi, airCategory: air.category, airSource: air.source }
        : ninjasAir
          ? { aqi: ninjasAir.overallAqi, airSource: "api-ninjas-air-quality" }
          : {}),
    };

    const provider = ninjasAir && !air ? "fbi+api-ninjas-air" : "fbi-epa-live";

    await writeEnrichmentCache({
      cacheKey,
      provider,
      category: "quality_of_life",
      sourceVersion: String(enrichmentDataYear()),
      confidence: 0.78,
      payload,
      expiresAt: ttlDays(90),
    });

    return {
      category: "quality_of_life",
      payload,
      degraded: compositeScore == null,
      provider,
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

    const cms = await fetchStateHospitalCount(context.state);
    const ninjasHospitals =
      context.city && context.state
        ? await fetchHospitalsWithCache({
            city: context.city,
            state: context.state,
          }).catch(() => null)
        : null;

    if (!cms?.hospitalCount && !ninjasHospitals?.hospitalCount) {
      logger.warn("enrichment_cache_miss_fallback", {
        category: "healthcare_access",
        state: context.state,
      });
      return {
        category: "healthcare_access",
        payload: { status: "unknown", reason: "cache_miss_run_tier1_cron" },
        degraded: true,
        provider: "cache-miss",
      };
    }

    const payload = {
      state: context.state,
      cmsHospitalCount: cms?.hospitalCount ?? null,
      cityHospitalCount: ninjasHospitals?.hospitalCount ?? null,
      cityHospitalBeds: ninjasHospitals?.totalBeds ?? null,
      sampleHospitals: ninjasHospitals?.sampleHospitals ?? [],
      source: ninjasHospitals ? "cms+api-ninjas-hospitals" : "cms-provider-data",
    };
    const provider = ninjasHospitals ? "cms+api-ninjas-hospitals" : "cms-provider-data";

    await writeEnrichmentCache({
      cacheKey,
      provider,
      category: "healthcare_access",
      sourceVersion: String(enrichmentDataYear()),
      confidence: 0.7,
      payload,
      expiresAt: ttlDays(365),
    });

    return {
      category: "healthcare_access",
      payload,
      degraded: false,
      provider,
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

    logger.warn("enrichment_cache_miss_fallback", {
      category: "schools_family",
      city: context.city,
      state: context.state,
    });
    return {
      category: "schools_family",
      payload: { status: "unknown", reason: "cache_miss_run_tier1_cron" },
      degraded: true,
      provider: "cache-miss",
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
      const edgar = await fetchSecEdgarSummary(entity.displayName);
      const ticker = edgar?.ticker ?? null;
      const [earnings, insider] = ticker
        ? await Promise.all([
            fetchEarningsWithCache(ticker).catch(() => null),
            fetchInsiderActivityWithCache(ticker).catch(() => null),
          ])
        : [null, null];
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
        secEdgar: edgar,
        apiNinjasEarnings: earnings,
        apiNinjasInsider: insider,
        isPublicCompany: Boolean(ticker),
      };

      const ninjasSuffix = ticker ? "+api-ninjas-financials" : "";
      const cacheWrites = [
        writeEnrichmentCache({
          cacheKey,
          provider: `${live.sources.join("+") || "apify"}${ninjasSuffix}`,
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
