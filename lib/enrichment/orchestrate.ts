import {
  ALL_ENRICHMENT_CATEGORIES,
  isDegradedCategory,
  isHardFailCategory,
  type EnrichmentCategory,
  type EnrichmentContext,
  type EnrichmentResult,
} from "@/lib/enrichment/providers";

export interface OfferEnrichmentTarget {
  id: string;
  companyName: string;
  city?: string | null;
  state?: string | null;
  baseSalary?: number | null;
}

export function enrichmentDedupeKey(offer: {
  companyName: string;
  city?: string | null;
  state?: string | null;
  baseSalary?: number | null;
}): string {
  const company = offer.companyName.trim().toLowerCase();
  const city = (offer.city ?? "").trim().toLowerCase();
  const state = (offer.state ?? "").trim().toUpperCase();
  const income = offer.baseSalary ?? 0;
  return `${company}||${city}||${state}||${income}`;
}

export function buildUniqueEnrichmentContexts(
  offers: OfferEnrichmentTarget[],
  familyPriority: boolean
): Array<{ dedupeKey: string; context: EnrichmentContext }> {
  const seen = new Map<string, EnrichmentContext>();

  for (const offer of offers) {
    const dedupeKey = enrichmentDedupeKey(offer);
    if (!seen.has(dedupeKey)) {
      seen.set(dedupeKey, {
        companyName: offer.companyName,
        city: offer.city ?? undefined,
        state: offer.state ?? undefined,
        familyPriority,
        income: offer.baseSalary ?? undefined,
      });
    }
  }

  return [...seen.entries()].map(([dedupeKey, context]) => ({ dedupeKey, context }));
}

export function buildEnrichmentBatchPlan(
  offers: OfferEnrichmentTarget[],
  familyPriority: boolean
): Array<{
  dedupeKey: string;
  category: EnrichmentCategory;
  context: EnrichmentContext;
}> {
  const unique = buildUniqueEnrichmentContexts(offers, familyPriority);
  const plan: Array<{
    dedupeKey: string;
    category: EnrichmentCategory;
    context: EnrichmentContext;
  }> = [];

  for (const entry of unique) {
    for (const category of ALL_ENRICHMENT_CATEGORIES) {
      plan.push({
        dedupeKey: entry.dedupeKey,
        category,
        context: entry.context,
      });
    }
  }

  return plan;
}

export function resolveCategoryFailure(
  category: EnrichmentCategory,
  errorMessage?: string
): EnrichmentResult {
  if (isHardFailCategory(category)) {
    throw new Error(
      errorMessage
        ? `Hard-fail enrichment category ${category}: ${errorMessage}`
        : `Hard-fail enrichment category ${category} failed`
    );
  }

  if (isDegradedCategory(category)) {
    return {
      category,
      payload: { status: "unknown" },
      degraded: true,
      provider: "degraded",
    };
  }

  return {
    category,
    payload: { status: "skipped" },
    degraded: false,
    provider: "skipped",
  };
}

export function mapEnrichmentResultsToOffers(
  offers: OfferEnrichmentTarget[],
  resultsByDedupeKey: Map<string, EnrichmentResult[]>
): Record<string, EnrichmentResult[]> {
  const enrichmentByOfferId: Record<string, EnrichmentResult[]> = {};

  for (const offer of offers) {
    const key = enrichmentDedupeKey(offer);
    enrichmentByOfferId[offer.id] = resultsByDedupeKey.get(key) ?? [];
  }

  return enrichmentByOfferId;
}

export function isEnrichmentDegraded(
  enrichmentByOfferId: Record<string, EnrichmentResult[]>
): boolean {
  return Object.values(enrichmentByOfferId)
    .flat()
    .some((result) => result.degraded);
}
