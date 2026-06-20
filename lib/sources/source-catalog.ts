import type { DataSourceRef, SourceConfidence } from "@/lib/sources/types";

/**
 * Central catalog mapping internal provider ids → human-readable labels + URLs.
 * Every id in ENRICHMENT_SOURCE_REGISTRY should have a matching entry here.
 */
const CATALOG: Record<string, Omit<DataSourceRef, "confidence"> & { defaultConfidence: SourceConfidence }> = {
  "api-ninjas-tax": {
    id: "api-ninjas-tax",
    label: "API Ninjas Income Tax Calculator",
    url: "https://api-ninjas.com/api/incometaxcalculator",
    defaultConfidence: "verified",
  },
  "api-ninjas-sales-tax": {
    id: "api-ninjas-sales-tax",
    label: "API Ninjas Sales Tax",
    url: "https://api-ninjas.com/api/salestax",
    defaultConfidence: "verified",
  },
  "api-ninjas-housing": {
    id: "api-ninjas-housing",
    label: "API Ninjas Housing Bundle",
    url: "https://api-ninjas.com/api/propertytax",
    defaultConfidence: "verified",
  },
  "api-ninjas-property-tax": {
    id: "api-ninjas-property-tax",
    label: "API Ninjas Property Tax",
    url: "https://api-ninjas.com/api/propertytax",
    defaultConfidence: "verified",
  },
  "api-ninjas-mortgage": {
    id: "api-ninjas-mortgage",
    label: "API Ninjas Mortgage Rate",
    url: "https://api-ninjas.com/api/mortgagerate",
    defaultConfidence: "verified",
  },
  "api-ninjas-earnings": {
    id: "api-ninjas-earnings",
    label: "API Ninjas Earnings",
    url: "https://api-ninjas.com/api/earnings",
    defaultConfidence: "verified",
  },
  "api-ninjas-insider": {
    id: "api-ninjas-insider",
    label: "API Ninjas Insider Trading",
    url: "https://api-ninjas.com/api/insidertrading",
    defaultConfidence: "verified",
  },
  "api-ninjas-macro": {
    id: "api-ninjas-macro",
    label: "API Ninjas Inflation & Interest Rates",
    url: "https://api-ninjas.com/api/inflation",
    defaultConfidence: "verified",
  },
  "api-ninjas-air-quality": {
    id: "api-ninjas-air-quality",
    label: "API Ninjas Air Quality",
    url: "https://api-ninjas.com/api/airquality",
    defaultConfidence: "verified",
  },
  "api-ninjas-hospitals": {
    id: "api-ninjas-hospitals",
    label: "API Ninjas Hospitals",
    url: "https://api-ninjas.com/api/hospitals",
    defaultConfidence: "verified",
  },
  "api-ninjas-geocode": {
    id: "api-ninjas-geocode",
    label: "API Ninjas Geocoding",
    url: "https://api-ninjas.com/api/geocoding",
    defaultConfidence: "verified",
  },
  "api-ninjas": {
    id: "api-ninjas",
    label: "API Ninjas Tax",
    url: "https://api-ninjas.com/api/tax",
    defaultConfidence: "verified",
  },
  "apify-glassdoor": {
    id: "apify-glassdoor",
    label: "Apify Glassdoor Scraper",
    url: "https://apify.com/danielswallows/glassdoor-scraper",
    defaultConfidence: "verified",
  },
  "apify-blind": {
    id: "apify-blind",
    label: "Apify Blind Scraper",
    url: "https://apify.com",
    defaultConfidence: "verified",
  },
  "apify-levels": {
    id: "apify-levels",
    label: "Apify Levels.fyi Scraper",
    url: "https://apify.com/compass/levels-fyi-scraper",
    defaultConfidence: "verified",
  },
  "apify-layoffs": {
    id: "apify-layoffs",
    label: "Apify Layoffs.fyi Scraper",
    url: "https://apify.com/zuzelo/layoffs-fyi-scraper",
    defaultConfidence: "verified",
  },
  "finnhub-news": {
    id: "finnhub-news",
    label: "Finnhub News",
    url: "https://finnhub.io/docs/api/company-news",
    defaultConfidence: "verified",
  },
  "finnhub": {
    id: "finnhub",
    label: "Finnhub News",
    url: "https://finnhub.io/docs/api/company-news",
    defaultConfidence: "verified",
  },
  "bls-laus": {
    id: "bls-laus",
    label: "BLS Local Area Unemployment Statistics",
    url: "https://www.bls.gov/lau/",
    defaultConfidence: "verified",
  },
  "bls-ebs": {
    id: "bls-ebs",
    label: "BLS Employee Benefits Survey",
    url: "https://www.bls.gov/ebs/",
    defaultConfidence: "verified",
  },
  "bls-oews": {
    id: "bls-oews",
    label: "BLS Occupational Employment & Wage Statistics",
    url: "https://www.bls.gov/oes/",
    defaultConfidence: "verified",
  },
  "census-acs": {
    id: "census-acs",
    label: "U.S. Census American Community Survey",
    url: "https://www.census.gov/programs-surveys/acs/",
    defaultConfidence: "verified",
  },
  "cms-hospitals": {
    id: "cms-hospitals",
    label: "CMS Hospital Data",
    url: "https://data.cms.gov/provider-data/",
    defaultConfidence: "verified",
  },
  "kff-benefits": {
    id: "kff-benefits",
    label: "KFF Employer Health Benefits Survey",
    url: "https://www.kff.org/health-costs/",
    defaultConfidence: "verified",
  },
  "fbi-crime": {
    id: "fbi-crime",
    label: "FBI Uniform Crime Reporting",
    url: "https://ucr.fbi.gov/",
    defaultConfidence: "verified",
  },
  "epa-airnow": {
    id: "epa-airnow",
    label: "EPA AirNow Quality Data",
    url: "https://www.airnow.gov/",
    defaultConfidence: "verified",
  },
  "nces-schools": {
    id: "nces-schools",
    label: "NCES School Data",
    url: "https://nces.ed.gov/",
    defaultConfidence: "verified",
  },
  "commonwealth-health": {
    id: "commonwealth-health",
    label: "Commonwealth Fund Healthcare Scorecard",
    url: "https://www.commonwealthfund.org/",
    defaultConfidence: "verified",
  },
  "commonwealth-fund-reference": {
    id: "commonwealth-fund-reference",
    label: "Commonwealth Fund reference data",
    url: "https://www.commonwealthfund.org/",
    defaultConfidence: "verified",
  },
  "nominatim-geocode": {
    id: "nominatim-geocode",
    label: "OpenStreetMap Nominatim Geocoding",
    url: "https://nominatim.org/",
    defaultConfidence: "verified",
  },
  "sec-edgar": {
    id: "sec-edgar",
    label: "SEC EDGAR Filings",
    url: "https://www.sec.gov/edgar/",
    defaultConfidence: "verified",
  },
  "google-maps-commute": {
    id: "google-maps-commute",
    label: "Google Maps Commute Data",
    url: "https://developers.google.com/maps/documentation/distance-matrix",
    defaultConfidence: "verified",
  },
  "user-input": {
    id: "user-input",
    label: "User-provided information",
    defaultConfidence: "user-provided",
  },
  "cache-miss": {
    id: "cache-miss",
    label: "Cache miss — data unavailable",
    defaultConfidence: "degraded",
  },
  "derived-col-index-fallback": {
    id: "derived-col-index-fallback",
    label: "Derived cost-of-living index (fallback)",
    defaultConfidence: "degraded",
  },
  "google-distance-matrix": {
    id: "google-maps-commute",
    label: "Google Maps Distance Matrix",
    url: "https://developers.google.com/maps/documentation/distance-matrix",
    defaultConfidence: "verified",
  },
  "bls-census-live": {
    id: "bls-census-live",
    label: "BLS & Census live data",
    url: "https://www.bls.gov/",
    defaultConfidence: "verified",
  },
  "census-acs-proxy": {
    id: "census-acs-proxy",
    label: "Census ACS Income Proxy",
    url: "https://www.census.gov/programs-surveys/acs/",
    defaultConfidence: "degraded",
  },
};

const PROVIDER_ALIASES: Record<string, string> = {
  "google-distance-matrix": "google-distance-matrix",
};

export function resolveSourceRef(
  providerId: string,
  overrides?: Partial<Pick<DataSourceRef, "datasetVintage" | "fetchedAt" | "confidence">>
): DataSourceRef {
  const catalogId = PROVIDER_ALIASES[providerId] ?? providerId;
  const base = CATALOG[catalogId];
  if (base) {
    return {
      id: base.id,
      label: base.label,
      url: base.url,
      confidence: overrides?.confidence ?? base.defaultConfidence,
      ...(overrides?.datasetVintage ? { datasetVintage: overrides.datasetVintage } : {}),
      ...(overrides?.fetchedAt ? { fetchedAt: overrides.fetchedAt } : {}),
    };
  }
  return {
    id: providerId,
    label: providerId,
    confidence: overrides?.confidence ?? "degraded",
    ...(overrides?.datasetVintage ? { datasetVintage: overrides.datasetVintage } : {}),
    ...(overrides?.fetchedAt ? { fetchedAt: overrides.fetchedAt } : {}),
  };
}
