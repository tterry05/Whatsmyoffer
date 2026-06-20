import {
  taxCacheKey,
  enrichmentDataYear,
  DEFAULT_REFERENCE_TAX_INCOME,
  DEFAULT_FILING_STATUS,
} from "@/lib/enrichment/cache-keys";
import {
  apiNinjasGet,
  parseApiNumber,
} from "@/lib/enrichment/sources/api-ninjas/client";
import { fetchApiNinjasWithCache } from "@/lib/enrichment/sources/api-ninjas/cache-first";
import { API_NINJAS_TTL_DAYS } from "@/lib/enrichment/sources/api-ninjas/ttl";

export type FilingStatus =
  | "single"
  | "married"
  | "married_separate"
  | "head_of_household";

export interface IncomeTaxCalculatorResponse {
  country?: string;
  region?: string;
  income?: number;
  federal_effective_rate?: number | string;
  federal_taxes_owed?: number | string;
  fica_total?: number | string;
  region_effective_rate?: number | string;
  region_taxes_owed?: number | string;
  total_taxes_owed?: number | string;
  total_effective_tax_rate?: number | string;
  income_after_tax?: number | string;
}

export interface TaxEnrichmentPayload {
  state: string;
  income: number;
  filingStatus: string;
  stateIncomeTaxRate: number;
  federalEffectiveRate: number;
  ficaTotal: number | null;
  totalEffectiveRate: number;
  totalTax: number;
  incomeAfterTax: number | null;
}

function mapTaxResponse(
  state: string,
  income: number,
  filingStatus: string,
  raw: IncomeTaxCalculatorResponse
): TaxEnrichmentPayload {
  const federalRate = parseApiNumber(raw.federal_effective_rate) ?? 0;
  const regionRate = parseApiNumber(raw.region_effective_rate) ?? 0;
  const totalRate =
    parseApiNumber(raw.total_effective_tax_rate) ?? federalRate + regionRate;
  const totalTax =
    parseApiNumber(raw.total_taxes_owed) ?? income * totalRate;
  const incomeAfterTax = parseApiNumber(raw.income_after_tax);

  return {
    state: state.toUpperCase(),
    income,
    filingStatus,
    stateIncomeTaxRate: regionRate,
    federalEffectiveRate: federalRate,
    ficaTotal: parseApiNumber(raw.fica_total),
    totalEffectiveRate: totalRate,
    totalTax,
    incomeAfterTax,
  };
}

export async function fetchIncomeTaxWithCache(input: {
  state: string;
  income?: number;
  filingStatus?: FilingStatus;
}): Promise<{ payload: TaxEnrichmentPayload; provider: string; fromCache: boolean }> {
  const state = input.state.toUpperCase();
  const income = input.income ?? DEFAULT_REFERENCE_TAX_INCOME;
  const filingStatus = input.filingStatus ?? DEFAULT_FILING_STATUS;
  const cacheKey = taxCacheKey(state, { income, filingStatus });

  const result = await fetchApiNinjasWithCache<TaxEnrichmentPayload>({
    cacheKey,
    category: "tax",
    provider: "api-ninjas-tax",
    ttlDays: API_NINJAS_TTL_DAYS.tax,
    confidence: 0.9,
    fetchLive: async () => {
      const raw = await apiNinjasGet<IncomeTaxCalculatorResponse>(
        "/incometaxcalculator",
        {
          country: "US",
          region: state,
          income: String(income),
          filing_status: filingStatus,
          tax_year: String(enrichmentDataYear()),
        }
      );
      return mapTaxResponse(state, income, filingStatus, raw);
    },
    toPayload: (live) => live as unknown as Record<string, unknown>,
  });

  return {
    payload: result.data,
    provider: result.provider,
    fromCache: result.fromCache,
  };
}

/** @deprecated Use fetchIncomeTaxWithCache */
export async function fetchStateIncomeTax(input: {
  state: string;
  income: number;
  filingStatus?: FilingStatus;
}): Promise<{
  state: string;
  income: number;
  stateIncomeTaxRate: number;
  totalEffectiveRate: number;
  totalTax: number;
}> {
  const { payload } = await fetchIncomeTaxWithCache(input);
  return {
    state: payload.state,
    income: payload.income,
    stateIncomeTaxRate: payload.stateIncomeTaxRate,
    totalEffectiveRate: payload.totalEffectiveRate,
    totalTax: payload.totalTax,
  };
}
