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
