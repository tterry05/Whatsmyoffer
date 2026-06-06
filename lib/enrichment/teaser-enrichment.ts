import { readEnrichmentCache } from "@/lib/enrichment/cache";
import {
  companyHealthCacheKey,
  costOfLivingCacheKey,
  healthcareAccessCacheKey,
  qualityOfLifeCacheKey,
  taxCacheKey,
} from "@/lib/enrichment/cache-keys";
import { resolveAliasSlug } from "@/lib/enrichment/company-slug";
import {
  buildHealthcareAccessPayload,
  buildQualityOfLifeComposite,
} from "@/lib/enrichment/seeds/state-reference-data";

export interface TeaserEnrichmentHighlight {
  category: string;
  label: string;
  value: string;
  source: string;
}

/**
 * Cache-only enrichment for free teaser reports (no live Apify/Finnhub/API calls).
 */
export async function getTeaserEnrichmentHighlights(offer: {
  companyName: string;
  city?: string | null;
  state?: string | null;
}): Promise<TeaserEnrichmentHighlight[]> {
  const highlights: TeaserEnrichmentHighlight[] = [];

  if (offer.state) {
    const taxCached = await readEnrichmentCache(taxCacheKey(offer.state), "tax");
    if (taxCached?.payload.totalEffectiveRate != null) {
      highlights.push({
        category: "tax",
        label: "State tax drag",
        value: `${(Number(taxCached.payload.totalEffectiveRate) * 100).toFixed(1)}% effective`,
        source: taxCached.provider,
      });
    }
  }

  if (offer.city && offer.state) {
    const colCached = await readEnrichmentCache(
      costOfLivingCacheKey(offer.city, offer.state),
      "cost_of_living"
    );
    if (colCached?.payload.colIndex != null) {
      highlights.push({
        category: "cost_of_living",
        label: "Cost of living index",
        value: String(colCached.payload.colIndex),
        source: colCached.provider,
      });
    }

    const qolCached = await readEnrichmentCache(
      qualityOfLifeCacheKey(offer.city, offer.state),
      "quality_of_life"
    );
    if (qolCached?.payload.compositeScore != null) {
      highlights.push({
        category: "quality_of_life",
        label: "Quality of life score",
        value: String(qolCached.payload.compositeScore),
        source: qolCached.provider,
      });
    } else {
      const seed = buildQualityOfLifeComposite(offer.state, { city: offer.city });
      if (seed?.compositeScore != null) {
        highlights.push({
          category: "quality_of_life",
          label: "Quality of life score",
          value: String(seed.compositeScore),
          source: "state-seed",
        });
      }
    }
  }

  if (offer.state) {
    const healthCached = await readEnrichmentCache(
      healthcareAccessCacheKey(offer.state),
      "healthcare_access"
    );
    const healthScore =
      healthCached?.payload.healthcareAccessScore ?? buildHealthcareAccessPayload(offer.state)?.healthcareAccessScore;
    if (healthScore != null) {
      highlights.push({
        category: "healthcare_access",
        label: "Healthcare access",
        value: `${healthScore}/100`,
        source: healthCached?.provider ?? "commonwealth-fund-seed",
      });
    }
  }

  const slug = resolveAliasSlug(offer.companyName);
  const healthCached = await readEnrichmentCache(companyHealthCacheKey(slug), "company_health");
  if (healthCached?.payload.sentiment) {
    highlights.push({
      category: "company_health",
      label: "Employee sentiment",
      value: String(healthCached.payload.sentiment),
      source: healthCached.provider,
    });
  }

  return highlights;
}
