export const HARD_FAIL_CATEGORIES = [
  "tax",
  "cost_of_living",
  "salary_benchmark",
  "benefits_benchmark",
  "local_economy",
] as const;

export const DEGRADED_CATEGORIES = [
  "news_macro",
  "quality_of_life",
  "healthcare_access",
] as const;

export type EnrichmentCategory =
  | (typeof HARD_FAIL_CATEGORIES)[number]
  | (typeof DEGRADED_CATEGORIES)[number]
  | "company_health"
  | "schools_family";

export interface EnrichmentResult {
  category: EnrichmentCategory;
  payload: Record<string, unknown>;
  degraded: boolean;
  provider: string;
}

export interface EnrichmentProvider {
  fetchCategory(
    category: EnrichmentCategory,
    context: { companyName: string; city?: string; state?: string }
  ): Promise<EnrichmentResult>;
}

export function isHardFailCategory(category: EnrichmentCategory): boolean {
  return (HARD_FAIL_CATEGORIES as readonly string[]).includes(category);
}

export function isDegradedCategory(category: EnrichmentCategory): boolean {
  return (
    (DEGRADED_CATEGORIES as readonly string[]).includes(category) ||
    category === "company_health"
  );
}

export { createProductionEnrichmentProvider } from "@/lib/enrichment/production-provider";
