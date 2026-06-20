/** TTL policy for API Ninjas cache-first reads (days). Cron should not bulk-call these. */
export const API_NINJAS_TTL_DAYS = {
  tax: 90,
  salesTax: 180,
  propertyTax: 180,
  mortgageRate: 7,
  costOfLivingComposite: 30,
  earnings: 7,
  insider: 3,
  stockNews: 1,
  inflation: 30,
  interestRate: 7,
  airQuality: 14,
  hospitals: 90,
  geocode: 365,
  zip: 365,
  macroBundle: 7,
} as const;
