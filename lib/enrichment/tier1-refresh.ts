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
} from "@/lib/enrichment/seeds/state-reference-data";
import { fetchWalkScore } from "@/lib/enrichment/walk-score";
import { createAdminClient } from "@/lib/supabase/admin";

const DEFAULT_SALARY_FOR_TAX = 120_000;
const DEFAULT_ROLE = "software engineer";

function ttlDays(days: number): Date {
  const expires = new Date();
  expires.setDate(expires.getDate() + days);
  return expires;
}

/**
 * Published KFF Employer Health Benefits Survey benchmarks (2024).
 * @see https://www.kff.org/health-costs/report/2024-employer-health-benefits-survey/
 */
const KFF_2024_BENEFITS_BENCHMARK = {
  employer401kMatchPct: 6,
  healthcarePremiumDeltaAnnual: 2400,
  ptoDaysMedian: 15,
  source: "kff-2024-employer-health-benefits-survey",
};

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

    const salaries = (offers ?? [])
      .filter(
        (offer) =>
          offer.base_salary &&
          offer.city === location.city &&
          offer.state === location.state
      )
      .map((offer) => Number(offer.base_salary))
      .filter((value) => Number.isFinite(value));

    const medianBase =
      salaries.length > 0
        ? salaries.toSorted((a, b) => a - b)[Math.floor(salaries.length / 2)]
        : DEFAULT_SALARY_FOR_TAX;

    await writeEnrichmentCache({
      cacheKey: salaryBenchmarkCacheKey(DEFAULT_ROLE, locationLabel),
      provider: "workspace-offers-median",
      category: "salary_benchmark",
      sourceVersion: String(enrichmentDataYear()),
      confidence: salaries.length > 0 ? 0.7 : 0.55,
      payload: {
        role: DEFAULT_ROLE,
        location: locationLabel,
        medianBase,
        sampleSize: salaries.length,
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
      provider: "commonwealth-fund-seed",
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
    const address = `${location.city}, ${location.state}`;
    const walkScore = await fetchWalkScore({ address });

    const qolPayload = buildQualityOfLifeComposite(location.state, {
      city: location.city,
      walkScore,
    });
    if (qolPayload) {
      await writeEnrichmentCache({
        cacheKey: qualityOfLifeCacheKey(location.city, location.state),
        provider: walkScore ? "state-seed+walkscore" : "state-seed",
        category: "quality_of_life",
        sourceVersion: String(enrichmentDataYear()),
        confidence: walkScore ? 0.75 : 0.65,
        payload: qolPayload,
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

  return {
    taxRows,
    colRows,
    salaryRows,
    benefitsRows: 1,
    localEconomyRows,
    healthcareRows,
    qualityOfLifeRows,
    schoolsFamilyRows,
  };
}
