const DATA_YEAR = new Date().getFullYear();

export function enrichmentDataYear(): number {
  return DATA_YEAR;
}

export function taxCacheKey(state: string, year = DATA_YEAR): string {
  return `tax:${state.toUpperCase()}:${year}`;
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
