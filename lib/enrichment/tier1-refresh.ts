import { fetchCityCostOfLiving, fetchStateIncomeTax } from "@/lib/enrichment/api-ninjas";
import { writeEnrichmentCache } from "@/lib/enrichment/cache";
import {
  benefitsBenchmarkCacheKey,
  costOfLivingCacheKey,
  enrichmentDataYear,
  healthcareAccessCacheKey,
  localEconomyCacheKey,
  qualityOfLifeCacheKey,
  salaryBenchmarkCacheKey,
  schoolsFamilyCacheKey,
  taxCacheKey,
} from "@/lib/enrichment/cache-keys";
import {
  buildHealthcareAccessPayload,
  buildQualityOfLifeComposite,
  buildSchoolsFamilyPayload,
} from "@/lib/enrichment/ingest/bulk-reference-data";
import { KFF_2024_BENEFITS_BENCHMARK } from "@/lib/enrichment/ingest/kff-benefits-benchmark";
import { fetchCityAirQuality } from "@/lib/enrichment/sources/epa-airnow";
import { fetchStateCrimeSummary } from "@/lib/enrichment/sources/fbi-crime";
import { fetchStateOewsWageProxy } from "@/lib/enrichment/providers/bls-oews";
import { fetchStateMedianIncome } from "@/lib/enrichment/providers/census-acs";
import { createAdminClient } from "@/lib/supabase/admin";
import { logger } from "@/lib/logging/logger";

const DEFAULT_SALARY_FOR_TAX = 120_000;
const DEFAULT_ROLE = "software engineer";

function ttlDays(days: number): Date {
  const expires = new Date();
  expires.setDate(expires.getDate() + days);
  return expires;
}

export async function refreshTier1EnrichmentCache(): Promise<{
  taxRows: number;
  colRows: number;
  salaryRows: number;
  benefitsRows: number;
  localEconomyRows: number;
  healthcareRows: number;
  qualityOfLifeRows: number;
  schoolsFamilyRows: number;
}> {
  const started = Date.now();
  logger.info("tier1_refresh_batch_started");
  try {
    const supabase = createAdminClient();
    const { data: offers, error } = await supabase
      .from("offers")
      .select("city, state, title, base_salary")
      .not("state", "is", null);

    if (error) {
      throw new Error(`Failed to load offers for enrichment refresh: ${error.message}`);
    }

  const states = new Set<string>();
  const locations = new Map<string, { city: string; state: string }>();

  for (const offer of offers ?? []) {
    if (offer.state) {
      states.add(String(offer.state).toUpperCase());
    }
    if (offer.city && offer.state) {
      const key = `${offer.city}||${offer.state}`;
      locations.set(key, {
        city: String(offer.city),
        state: String(offer.state).toUpperCase(),
      });
    }
  }

  let taxRows = 0;
  for (const state of states) {
    const live = await fetchStateIncomeTax({ state, income: DEFAULT_SALARY_FOR_TAX });
    await writeEnrichmentCache({
      cacheKey: taxCacheKey(state),
      provider: "api-ninjas",
      category: "tax",
      sourceVersion: String(enrichmentDataYear()),
      confidence: 0.85,
      payload: {
        state: live.state,
        income: live.income,
        stateIncomeTaxRate: live.stateIncomeTaxRate,
        totalEffectiveRate: live.totalEffectiveRate,
        totalTax: live.totalTax,
      },
      expiresAt: ttlDays(365),
    });
    taxRows += 1;
  }

  let colRows = 0;
  let localEconomyRows = 0;
  for (const location of locations.values()) {
    const live = await fetchCityCostOfLiving(location);
    await writeEnrichmentCache({
      cacheKey: costOfLivingCacheKey(location.city, location.state),
      provider: "api-ninjas",
      category: "cost_of_living",
      sourceVersion: String(enrichmentDataYear()),
      confidence: 0.8,
      payload: {
        city: live.city,
        state: live.state,
        colIndex: live.colIndex,
        housingIndex: live.housingIndex,
      },
      expiresAt: ttlDays(30),
    });
    colRows += 1;

    await writeEnrichmentCache({
      cacheKey: localEconomyCacheKey(location.city, location.state),
      provider: "derived-col-index",
      category: "local_economy",
      sourceVersion: String(enrichmentDataYear()),
      confidence: 0.65,
      payload: {
        city: live.city,
        state: live.state,
        colIndex: live.colIndex,
        housingIndex: live.housingIndex,
        laborMarketSignal:
          live.colIndex >= 120 ? "high_cost_growth_market" : "moderate_cost_market",
      },
      expiresAt: ttlDays(30),
    });
    localEconomyRows += 1;
  }

  let salaryRows = 0;
  const salaryLocations = locations.size > 0
    ? [...locations.values()]
    : [{ city: "United States", state: "US" }];

  for (const location of salaryLocations) {
    const locationLabel =
      location.state === "US"
        ? "US"
        : `${location.city}, ${location.state}`;

    const [oews, census] = await Promise.all([
      location.state !== "US"
        ? fetchStateOewsWageProxy(location.state)
        : Promise.resolve(null),
      location.state !== "US"
        ? fetchStateMedianIncome(location.state)
        : Promise.resolve(null),
    ]);

    const medianBase =
      oews?.meanAnnualWage ??
      census?.medianHouseholdIncome ??
      DEFAULT_SALARY_FOR_TAX;
    const provider = oews
      ? "bls-oews"
      : census
        ? "census-acs-proxy"
        : "national-default";

    await writeEnrichmentCache({
      cacheKey: salaryBenchmarkCacheKey(DEFAULT_ROLE, locationLabel),
      provider,
      category: "salary_benchmark",
      sourceVersion: String(enrichmentDataYear()),
      confidence: oews ? 0.72 : census ? 0.6 : 0.45,
      payload: {
        role: DEFAULT_ROLE,
        location: locationLabel,
        medianBase,
        medianTotalComp: medianBase,
        sampleSize: 0,
        benchmarkType: provider,
        currency: "USD",
      },
      expiresAt: ttlDays(30),
    });
    salaryRows += 1;
  }

  await writeEnrichmentCache({
    cacheKey: benefitsBenchmarkCacheKey(),
    provider: "kff-2024",
    category: "benefits_benchmark",
    sourceVersion: "2024",
    confidence: 0.75,
    payload: KFF_2024_BENEFITS_BENCHMARK,
    expiresAt: ttlDays(365),
  });

  let healthcareRows = 0;
  for (const state of states) {
    const payload = buildHealthcareAccessPayload(state);
    if (!payload) {
      continue;
    }

    await writeEnrichmentCache({
      cacheKey: healthcareAccessCacheKey(state),
      provider: "commonwealth-fund-reference",
      category: "healthcare_access",
      sourceVersion: String(enrichmentDataYear()),
      confidence: 0.7,
      payload,
      expiresAt: ttlDays(365),
    });
    healthcareRows += 1;
  }

  let qualityOfLifeRows = 0;
  let schoolsFamilyRows = 0;
  for (const location of locations.values()) {
    const [qolBase, crime, air] = await Promise.all([
      Promise.resolve(
        buildQualityOfLifeComposite(location.state, { city: location.city })
      ),
      fetchStateCrimeSummary(location.state),
      fetchCityAirQuality(location.city, location.state),
    ]);
    if (qolBase || crime || air) {
      const payload = {
        ...(qolBase ?? {}),
        ...(crime
          ? { violentCrimeRate: crime.violentCrimeRate, crimeSource: crime.source }
          : {}),
        ...(air ? { aqi: air.aqi, airCategory: air.category, airSource: air.source } : {}),
      };
      await writeEnrichmentCache({
        cacheKey: qualityOfLifeCacheKey(location.city, location.state),
        provider: crime || air ? "tier1-fbi-epa-composite" : "tier1-ingest-reference",
        category: "quality_of_life",
        sourceVersion: String(enrichmentDataYear()),
        confidence: crime || air ? 0.78 : 0.65,
        payload,
        expiresAt: ttlDays(90),
      });
      qualityOfLifeRows += 1;
    }

    const schoolsPayload = buildSchoolsFamilyPayload(location.city, location.state);
    if (schoolsPayload) {
      await writeEnrichmentCache({
        cacheKey: schoolsFamilyCacheKey(location.city, location.state),
        provider: "nces-state-proxy",
        category: "schools_family",
        sourceVersion: String(enrichmentDataYear()),
        confidence: 0.6,
        payload: schoolsPayload,
        expiresAt: ttlDays(365),
      });
      schoolsFamilyRows += 1;
    }
  }

    const result = {
      taxRows,
      colRows,
      salaryRows,
      benefitsRows: 1,
      localEconomyRows,
      healthcareRows,
      qualityOfLifeRows,
      schoolsFamilyRows,
    };
    logger.info("tier1_refresh_batch_completed", { ...result, durationMs: Date.now() - started });
    return result;
  } catch (error) {
    logger.error("tier1_refresh_batch_failed", { error, durationMs: Date.now() - started });
    throw error;
  }
}
