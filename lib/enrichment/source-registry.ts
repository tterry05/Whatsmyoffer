/**
 * External enrichment sources (target 15–20+). Walk Score excluded permanently.
 */
export const ENRICHMENT_SOURCE_REGISTRY = [
  { id: "api-ninjas-tax", tier: 3, cost: "pay-per-use", category: "tax" },
  { id: "api-ninjas-sales-tax", tier: 3, cost: "pay-per-use", category: "tax" },
  { id: "api-ninjas-housing", tier: 3, cost: "pay-per-use", category: "cost_of_living" },
  { id: "api-ninjas-property-tax", tier: 3, cost: "pay-per-use", category: "cost_of_living" },
  { id: "api-ninjas-mortgage", tier: 3, cost: "pay-per-use", category: "cost_of_living" },
  { id: "api-ninjas-earnings", tier: 3, cost: "pay-per-use", category: "company_health" },
  { id: "api-ninjas-insider", tier: 3, cost: "pay-per-use", category: "company_health" },
  { id: "api-ninjas-macro", tier: 3, cost: "pay-per-use", category: "news_macro" },
  { id: "api-ninjas-air-quality", tier: 3, cost: "pay-per-use", category: "quality_of_life" },
  { id: "api-ninjas-hospitals", tier: 3, cost: "pay-per-use", category: "healthcare_access" },
  { id: "api-ninjas-geocode", tier: 3, cost: "pay-per-use", category: "geocoding" },
  { id: "apify-glassdoor", tier: 2, cost: "pay-per-use", category: "company_health" },
  { id: "apify-blind", tier: 2, cost: "pay-per-use", category: "company_health" },
  { id: "apify-levels", tier: 2, cost: "pay-per-use", category: "salary_benchmark" },
  { id: "apify-layoffs", tier: 2, cost: "pay-per-use", category: "company_health" },
  { id: "finnhub-news", tier: 3, cost: "free-tier", category: "news_macro" },
  { id: "bls-laus", tier: 1, cost: "free", category: "local_economy" },
  { id: "bls-ebs", tier: 1, cost: "free", category: "benefits_benchmark" },
  { id: "census-acs", tier: 1, cost: "free", category: "local_economy" },
  { id: "cms-hospitals", tier: 1, cost: "free", category: "healthcare_access" },
  { id: "kff-benefits", tier: 1, cost: "free", category: "benefits_benchmark" },
  { id: "fbi-crime", tier: 1, cost: "free", category: "quality_of_life" },
  { id: "epa-airnow", tier: 1, cost: "free", category: "quality_of_life" },
  { id: "nces-schools", tier: 1, cost: "free", category: "schools_family" },
  { id: "commonwealth-health", tier: 1, cost: "free", category: "healthcare_access" },
  { id: "nominatim-geocode", tier: 3, cost: "free", category: "geocoding" },
  { id: "bls-oews", tier: 1, cost: "free", category: "salary_benchmark" },
  { id: "sec-edgar", tier: 2, cost: "free", category: "company_health" },
  { id: "google-maps-commute", tier: 3, cost: "pay-per-use", category: "commute" },
] as const;

export type EnrichmentSourceId = (typeof ENRICHMENT_SOURCE_REGISTRY)[number]["id"];

export function listSourcesForCategory(category: string) {
  return ENRICHMENT_SOURCE_REGISTRY.filter((s) => s.category === category);
}
