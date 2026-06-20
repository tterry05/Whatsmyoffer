import {
  costOfLivingCacheKey,
  mortgageRateCacheKey,
  propertyTaxCacheKey,
  salesTaxCacheKey,
} from "@/lib/enrichment/cache-keys";
import {
  apiNinjasGet,
  parseApiNumber,
  API_NINJAS_V2_BASE,
} from "@/lib/enrichment/sources/api-ninjas/client";
import { fetchApiNinjasWithCache } from "@/lib/enrichment/sources/api-ninjas/cache-first";
import { API_NINJAS_TTL_DAYS } from "@/lib/enrichment/sources/api-ninjas/ttl";

const NATIONAL_MEDIAN_PROPERTY_TAX_RATE = 0.011;

interface PropertyTaxRow {
  state?: string;
  county?: string;
  city?: string;
  zip?: string;
  property_tax_25th_percentile?: number;
  property_tax_50th_percentile?: number;
  property_tax_75th_percentile?: number;
}

interface SalesTaxRow {
  zip_code?: string;
  state_rate?: number | string;
  city_rate?: number | string;
  county_rate?: number | string;
  additional_rate?: number | string;
  total_rate?: number | string;
}

interface MortgageRateRow {
  date?: string;
  frm_30?: number;
  frm_15?: number;
}

export interface HousingEnrichmentPayload {
  city: string;
  state: string;
  colIndex: number;
  housingIndex: number;
  colIndexSource: string;
  propertyTaxMedian: number | null;
  propertyTaxP25: number | null;
  propertyTaxP75: number | null;
  salesTaxTotalRate: number | null;
  salesTaxStateRate: number | null;
  mortgageRate30Y: number | null;
  mortgageRate15Y: number | null;
  mortgageRateDate: string | null;
}

function deriveColIndexFromPropertyTax(medianRate: number | null): number {
  if (medianRate == null || medianRate <= 0) {
    return 100;
  }
  const index = Math.round((medianRate / NATIONAL_MEDIAN_PROPERTY_TAX_RATE) * 100);
  return Math.max(70, Math.min(180, index));
}

async function fetchPropertyTaxLive(city: string, state: string): Promise<PropertyTaxRow | null> {
  const rows = await apiNinjasGet<PropertyTaxRow[]>("/propertytax", {
    city,
    state: state.toUpperCase(),
  });
  return Array.isArray(rows) ? (rows[0] ?? null) : null;
}

async function fetchSalesTaxLive(input: {
  city: string;
  state: string;
  zip?: string;
}): Promise<SalesTaxRow | null> {
  const params: Record<string, string> = input.zip
    ? { zip_code: input.zip }
    : { city: input.city, state: input.state.toUpperCase() };
  const rows = await apiNinjasGet<SalesTaxRow[]>("/salestax", params);
  return Array.isArray(rows) ? (rows[0] ?? null) : null;
}

async function fetchMortgageRateLive(): Promise<MortgageRateRow | null> {
  const rows = await apiNinjasGet<MortgageRateRow[]>(
    "/mortgagerate",
    {},
    { baseUrl: API_NINJAS_V2_BASE }
  );
  return Array.isArray(rows) ? (rows[0] ?? null) : null;
}

export async function fetchMortgageRateWithCache(): Promise<{
  frm30: number | null;
  frm15: number | null;
  date: string | null;
}> {
  const result = await fetchApiNinjasWithCache<{
    frm30: number | null;
    frm15: number | null;
    date: string | null;
  }>({
    cacheKey: mortgageRateCacheKey(),
    category: "cost_of_living",
    provider: "api-ninjas-mortgage",
    ttlDays: API_NINJAS_TTL_DAYS.mortgageRate,
    confidence: 0.95,
    fetchLive: async () => {
      const row = await fetchMortgageRateLive();
      return {
        frm30: row?.frm_30 ?? null,
        frm15: row?.frm_15 ?? null,
        date: row?.date ?? null,
      };
    },
    toPayload: (live) => live as unknown as Record<string, unknown>,
  });
  return result.data;
}

export async function fetchCostOfLivingWithCache(input: {
  city: string;
  state: string;
  zip?: string;
}): Promise<{ payload: HousingEnrichmentPayload; provider: string; fromCache: boolean }> {
  const city = input.city.trim();
  const state = input.state.toUpperCase();
  const cacheKey = costOfLivingCacheKey(city, state);

  const result = await fetchApiNinjasWithCache<HousingEnrichmentPayload>({
    cacheKey,
    category: "cost_of_living",
    provider: "api-ninjas-housing",
    ttlDays: API_NINJAS_TTL_DAYS.costOfLivingComposite,
    confidence: 0.82,
    fetchLive: async () => {
      const propertyCacheKey = propertyTaxCacheKey(city, state);
      const salesLocationKey = input.zip ?? `${city}:${state}`;
      const salesCacheKey = salesTaxCacheKey(salesLocationKey);

      const [propertyResult, salesResult, mortgage] = await Promise.all([
        fetchApiNinjasWithCache({
          cacheKey: propertyCacheKey,
          category: "cost_of_living",
          provider: "api-ninjas-property-tax",
          ttlDays: API_NINJAS_TTL_DAYS.propertyTax,
          confidence: 0.85,
          fetchLive: () => fetchPropertyTaxLive(city, state),
          toPayload: (row) => (row ?? {}) as Record<string, unknown>,
        }),
        fetchApiNinjasWithCache({
          cacheKey: salesCacheKey,
          category: "cost_of_living",
          provider: "api-ninjas-sales-tax",
          ttlDays: API_NINJAS_TTL_DAYS.salesTax,
          confidence: 0.88,
          fetchLive: () => fetchSalesTaxLive({ city, state, zip: input.zip }),
          toPayload: (row) => (row ?? {}) as Record<string, unknown>,
        }),
        fetchMortgageRateWithCache(),
      ]);

      const property = propertyResult.data as PropertyTaxRow | null;
      const sales = salesResult.data as SalesTaxRow | null;

      const propertyTaxMedian = property?.property_tax_50th_percentile ?? null;
      const colIndex = deriveColIndexFromPropertyTax(propertyTaxMedian);

      return {
        city,
        state,
        colIndex,
        housingIndex: colIndex,
        colIndexSource: "property-tax-proxy",
        propertyTaxMedian,
        propertyTaxP25: property?.property_tax_25th_percentile ?? null,
        propertyTaxP75: property?.property_tax_75th_percentile ?? null,
        salesTaxTotalRate: parseApiNumber(sales?.total_rate),
        salesTaxStateRate: parseApiNumber(sales?.state_rate),
        mortgageRate30Y: mortgage.frm30,
        mortgageRate15Y: mortgage.frm15,
        mortgageRateDate: mortgage.date,
      };
    },
    toPayload: (live) => live as unknown as Record<string, unknown>,
  });

  return {
    payload: result.data,
    provider: result.provider,
    fromCache: result.fromCache,
  };
}

/** @deprecated Use fetchCostOfLivingWithCache */
export async function fetchCityCostOfLiving(input: {
  city: string;
  state: string;
}): Promise<{
  city: string;
  state: string;
  colIndex: number;
  housingIndex: number;
}> {
  const { payload } = await fetchCostOfLivingWithCache(input);
  return {
    city: payload.city,
    state: payload.state,
    colIndex: payload.colIndex,
    housingIndex: payload.housingIndex,
  };
}
