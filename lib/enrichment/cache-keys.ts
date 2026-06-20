const DATA_YEAR = new Date().getFullYear();

export function enrichmentDataYear(): number {
  return DATA_YEAR;
}

export const DEFAULT_REFERENCE_TAX_INCOME = 120_000;
export const DEFAULT_FILING_STATUS = "single";

export function taxCacheKey(
  state: string,
  options?: {
    income?: number;
    filingStatus?: string;
    year?: number;
  }
): string {
  const year = options?.year ?? DATA_YEAR;
  const income = options?.income ?? DEFAULT_REFERENCE_TAX_INCOME;
  const filing = (options?.filingStatus ?? DEFAULT_FILING_STATUS).toLowerCase();
  return `tax:${state.toUpperCase()}:${income}:${filing}:${year}`;
}

export function salesTaxCacheKey(zipOrLocation: string, year = DATA_YEAR): string {
  return `sales_tax:${zipOrLocation.trim().toLowerCase()}:${year}`;
}

export function propertyTaxCacheKey(
  city: string,
  state: string,
  year = DATA_YEAR
): string {
  return `property_tax:${city.trim()}:${state.toUpperCase()}:${year}`;
}

export function mortgageRateCacheKey(dateKey = "latest"): string {
  return `mortgage_rate:${dateKey}`;
}

export function apiNinjasEarningsCacheKey(ticker: string): string {
  return `api_ninjas:earnings:${ticker.toUpperCase()}:latest`;
}

export function apiNinjasInsiderCacheKey(ticker: string): string {
  return `api_ninjas:insider:${ticker.toUpperCase()}:90d`;
}

export function apiNinjasMacroCacheKey(scope = "US"): string {
  return `api_ninjas:macro:${scope}:${DATA_YEAR}`;
}

export function apiNinjasAirQualityCacheKey(city: string, state: string): string {
  return `api_ninjas:air:${city.trim()}:${state.toUpperCase()}`;
}

export function apiNinjasHospitalsCacheKey(city: string, state: string): string {
  return `api_ninjas:hospitals:${city.trim()}:${state.toUpperCase()}`;
}

export function geocodeCacheKey(city: string, state: string): string {
  return `geocode:${city.trim()}:${state.toUpperCase()}`;
}

export function zipCacheKey(zip: string): string {
  return `zip:${zip.trim()}`;
}

export function costOfLivingCacheKey(
  city: string,
  state: string,
  year = DATA_YEAR
): string {
  return `col:${city.trim()}:${state.toUpperCase()}:${year}`;
}

export function salaryBenchmarkCacheKey(
  role: string,
  location: string,
  year = DATA_YEAR
): string {
  return `salary:${role.trim().toLowerCase()}:${location.trim().toLowerCase()}:${year}`;
}

export function levelsSalaryCacheKey(
  companySlug: string,
  role: string,
  level: string,
  location: string
): string {
  return `salary:${companySlug}:${role.trim().toLowerCase()}:${level.trim().toLowerCase()}:${location.trim().toLowerCase()}:levels`;
}

export function benefitsBenchmarkCacheKey(year = DATA_YEAR): string {
  return `benefits:tech:US:${year}`;
}

export function localEconomyCacheKey(
  city: string,
  state: string,
  year = DATA_YEAR
): string {
  return `local_economy:${city.trim()}:${state.toUpperCase()}:${year}`;
}

export function companyHealthCacheKey(companySlug: string): string {
  return `company_health:${companySlug}:summary`;
}

export function glassdoorSummaryCacheKey(companySlug: string): string {
  return `company_health:${companySlug}:glassdoor:summary`;
}

export function blindSummaryCacheKey(companySlug: string): string {
  return `company_health:${companySlug}:blind:summary`;
}

export function layoffsEventsCacheKey(companySlug: string): string {
  return `company_health:${companySlug}:layoffs:events`;
}

export function newsMacroCacheKey(companySlug: string, year = DATA_YEAR): string {
  return `news_macro:${companySlug}:${year}`;
}

export function qualityOfLifeCacheKey(
  city: string,
  state: string,
  year = DATA_YEAR
): string {
  return `quality_of_life:${city.trim()}:${state.toUpperCase()}:composite:${year}`;
}

export function healthcareAccessCacheKey(
  state: string,
  year = DATA_YEAR
): string {
  return `healthcare_access:${state.toUpperCase()}:cmf:${year}`;
}

export function schoolsFamilyCacheKey(
  city: string,
  state: string,
  year = DATA_YEAR
): string {
  return `schools_family:${city.trim()}:${state.toUpperCase()}:nces:${year}`;
}
