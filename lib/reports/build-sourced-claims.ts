import type { SourcedClaim } from "@/lib/sources/types";
import type { EnrichmentResult } from "@/lib/enrichment/providers";
import { resolveSourceRef } from "@/lib/sources/source-catalog";
import type { AdjustedValueOutput } from "@/lib/math/adjusted-value";

/**
 * Build sourced claims from an adjusted-value breakdown, citing enrichment
 * providers for each line item. Falls back to legacy state brackets when
 * enrichment tax rate is absent, and to user-input / derived-wmo for
 * compensation and location.
 */
export function buildAdjustedValueClaims(
  offer: { baseSalary?: number | null; state?: string | null; city?: string | null },
  breakdown: AdjustedValueOutput,
  enrichment: Map<string, EnrichmentResult>
): SourcedClaim[] {
  const claims: SourcedClaim[] = [];
  const taxResult = enrichment.get("tax");
  const colResult = enrichment.get("cost_of_living");
  const benefitsResult = enrichment.get("benefits_benchmark");

  // Gross package
  claims.push({
    id: "breakdown.gross",
    label: "Gross package",
    displayValue: formatCurrency(breakdown.grossPackage),
    numericValue: breakdown.grossPackage,
    section: "compensation",
    source: resolveSourceRef("user-input"),
    methodologyNote: "Base salary + bonus + equity + signing bonus annualized.",
  });

  // Tax drag
  if (taxResult && !taxResult.degraded) {
    claims.push({
      id: "breakdown.tax",
      label: "Tax drag",
      displayValue: formatCurrency(breakdown.tax),
      numericValue: breakdown.tax,
      section: "tax",
      source: resolveSourceRef(taxResult.provider, {
        datasetVintage: (taxResult.payload as Record<string, unknown>)?.sourceVersion as string | undefined,
        confidence: "verified",
      }),
      methodologyNote:
        "Effective rate applied to gross package; purchasing-power estimate, not total tax liability.",
    });
  } else if (taxResult?.degraded) {
    claims.push({
      id: "breakdown.tax",
      label: "Tax drag (degraded)",
      displayValue: formatCurrency(breakdown.tax),
      numericValue: breakdown.tax,
      section: "tax",
      source: resolveSourceRef(taxResult.provider, { confidence: "degraded" }),
      methodologyNote: "Enrichment data degraded; figure may not reflect full tax picture.",
      degraded: true,
    });
  } else {
    // Fallback to legacy brackets or derived
    const sourceId =
      offer.state && ["CA", "NY", "IL"].includes(offer.state.toUpperCase())
        ? "legacy-state-brackets"
        : "derived-wmo";
    claims.push({
      id: "breakdown.tax",
      label: "Tax drag (estimated)",
      displayValue: formatCurrency(breakdown.tax),
      numericValue: breakdown.tax,
      section: "tax",
      source: resolveSourceRef(sourceId),
      methodologyNote:
        "Effective rate applied to gross package; purchasing-power estimate, not total tax liability.",
      degraded: sourceId === "derived-wmo",
    });
  }

  // Cost of living
  if (colResult && !colResult.degraded) {
    claims.push({
      id: "breakdown.col",
      label: "Cost-of-living adjustment",
      displayValue: formatCurrency(breakdown.costOfLiving),
      numericValue: breakdown.costOfLiving,
      section: "cost_of_living",
      source: resolveSourceRef(colResult.provider, {
        datasetVintage: (colResult.payload as Record<string, unknown>)?.sourceVersion as string | undefined,
        confidence: "verified",
      }),
      methodologyNote: "Relative to national index baseline of 100.",
    });
  } else {
    claims.push({
      id: "breakdown.col",
      label: "Cost-of-living adjustment (estimated)",
      displayValue: formatCurrency(breakdown.costOfLiving),
      numericValue: breakdown.costOfLiving,
      section: "cost_of_living",
      source: resolveSourceRef("derived-wmo"),
      methodologyNote: "Relative to national index baseline of 100.",
      degraded: true,
    });
  }

  // Benefits
  if (benefitsResult && !benefitsResult.degraded) {
    claims.push({
      id: "breakdown.benefits",
      label: "Benefits value",
      displayValue: formatCurrency(breakdown.benefits),
      numericValue: breakdown.benefits,
      section: "benefits",
      source: resolveSourceRef(benefitsResult.provider, {
        datasetVintage: (benefitsResult.payload as Record<string, unknown>)?.sourceVersion as string | undefined,
        confidence: "verified",
      }),
      methodologyNote:
        "Estimated from market benchmark when offer-specific values absent.",
    });
  } else {
    claims.push({
      id: "breakdown.benefits",
      label: "Benefits value (estimated)",
      displayValue: formatCurrency(breakdown.benefits),
      numericValue: breakdown.benefits,
      section: "benefits",
      source: resolveSourceRef("derived-wmo"),
      methodologyNote:
        "Estimated from market benchmark when offer-specific values absent.",
      degraded: true,
    });
  }

  // Commute / flex
  claims.push({
    id: "breakdown.commute",
    label: "Commute & flexibility friction",
    displayValue: formatCurrency(breakdown.flexCommute),
    numericValue: breakdown.flexCommute,
    section: "commute",
    source: resolveSourceRef("user-input"),
    methodologyNote: "Based on user-provided commute cost and time valuation.",
  });

  // Adjusted value total
  claims.push({
    id: "breakdown.adjusted",
    label: "Adjusted value",
    displayValue: formatCurrency(breakdown.adjustedValue),
    numericValue: breakdown.adjustedValue,
    section: "adjusted_value",
    source: resolveSourceRef("derived-wmo"),
    methodologyNote:
      "Gross package + tax + cost-of-living + benefits + commute adjustments.",
  });

  return claims;
}

/**
 * Build signal claims from enrichment results.
 */
export function buildSignalClaims(
  enrichment: Map<string, EnrichmentResult>
): SourcedClaim[] {
  const claims: SourcedClaim[] = [];

  const col = enrichment.get("cost_of_living");
  if (col?.payload?.colIndex != null) {
    claims.push({
      id: "signal.col",
      label: "Cost-of-living index signal",
      section: "signal",
      source: resolveSourceRef(col.provider),
      degraded: col.degraded,
    });
  }

  const salary = enrichment.get("salary_benchmark");
  if (salary?.payload?.medianBase != null || salary?.payload?.medianTotalComp != null) {
    claims.push({
      id: "signal.salary",
      label: "Salary benchmark signal",
      section: "signal",
      source: resolveSourceRef(salary.provider),
      degraded: salary.degraded,
    });
  }

  const qol = enrichment.get("quality_of_life");
  if (qol?.payload?.compositeScore != null) {
    claims.push({
      id: "signal.qol",
      label: "Quality-of-life signal",
      section: "signal",
      source: resolveSourceRef(qol.provider),
      degraded: qol.degraded,
    });
  }

  const company = enrichment.get("company_health");
  if (company?.payload?.sentiment != null) {
    claims.push({
      id: "signal.company",
      label: "Company health signal",
      section: "signal",
      source: resolveSourceRef(company.provider),
      degraded: company.degraded,
    });
  }

  return claims;
}

/**
 * Build risk claims from enrichment results.
 */
export function buildRiskClaims(
  enrichment: Map<string, EnrichmentResult>
): SourcedClaim[] {
  const claims: SourcedClaim[] = [];

  const company = enrichment.get("company_health");
  const layoffCount = (company?.payload as Record<string, unknown>)?.layoffEventCount;
  if (layoffCount != null && Number(layoffCount) > 0) {
    claims.push({
      id: "risk.layoffs",
      label: "Layoff events tracked",
      section: "risk",
      source: resolveSourceRef(company?.provider ?? "unknown"),
      degraded: company?.degraded,
    });
  }

  const news = enrichment.get("news_macro");
  if (news?.payload?.sentiment === "negative") {
    claims.push({
      id: "risk.news",
      label: "Negative news sentiment",
      section: "risk",
      source: resolveSourceRef(news.provider),
      degraded: news.degraded,
    });
  }

  const healthcare = enrichment.get("healthcare_access");
  const healthScore = (healthcare?.payload as Record<string, unknown>)?.healthcareAccessScore;
  if (healthScore != null && Number(healthScore) < 60) {
    claims.push({
      id: "risk.healthcare",
      label: "Below-average healthcare access",
      section: "risk",
      source: resolveSourceRef(healthcare?.provider ?? "unknown"),
      degraded: healthcare?.degraded,
    });
  }

  return claims;
}

/**
 * Build all sourced claims (adjusted value + signals + risks) for a single offer.
 */
export function buildAllSourcedClaims(
  offer: { baseSalary?: number | null; state?: string | null; city?: string | null },
  breakdown: AdjustedValueOutput,
  enrichment: Map<string, EnrichmentResult>
): SourcedClaim[] {
  return [
    ...buildAdjustedValueClaims(offer, breakdown, enrichment),
    ...buildSignalClaims(enrichment),
    ...buildRiskClaims(enrichment),
  ];
}

/**
 * Deduplicate sources across offers into an appendix.
 */
export function buildSourcesAppendix(
  claimsByOfferId: Record<string, SourcedClaim[]>
): Array<{ label: string; url?: string; categories: string[] }> {
  const seen = new Map<string, { label: string; url?: string; categories: Set<string> }>();

  for (const claims of Object.values(claimsByOfferId)) {
    for (const claim of claims) {
      const { source } = claim;
      if (!seen.has(source.id)) {
        seen.set(source.id, {
          label: source.label,
          url: source.url,
          categories: new Set([claim.section]),
        });
      } else {
        seen.get(source.id)!.categories.add(claim.section);
      }
    }
  }

  return [...seen.values()].map((entry) => ({
    label: entry.label,
    url: entry.url,
    categories: [...entry.categories],
  }));
}

/**
 * Strip numeric fields from claims for public teaser output.
 * Never expose displayValue, numericValue, or dollar amounts.
 */
export function toTeaserPublicClaims(claims: SourcedClaim[]): SourcedClaim[] {
  return claims.map((claim) => {
    const { displayValue, numericValue, ...rest } = claim;
    return rest;
  });
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}
