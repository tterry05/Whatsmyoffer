import type { SourcedClaim } from "@/lib/sources/types";
import type { EnrichmentResult } from "@/lib/enrichment/providers";
import { resolveSourceRef } from "@/lib/sources/source-catalog";
import type { AdjustedValueOutput } from "@/lib/math/adjusted-value";

export interface ReportOfferClaimsInput {
  baseSalary?: number | null;
  state?: string | null;
  city?: string | null;
  equityAnnualizedValue?: number | null;
  signingBonus?: number | null;
  homeAddress?: string | null;
  officeAddress?: string | null;
}

function payloadNumber(payload: Record<string, unknown>, key: string): number | null {
  const value = payload[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function resolveCommuteSourceId(offer: ReportOfferClaimsInput): string {
  if (offer.homeAddress?.trim() && offer.officeAddress?.trim()) {
    return "google-maps-commute";
  }
  return "user-input";
}

/**
 * Build sourced claims from an adjusted-value breakdown, citing enrichment
 * providers for each line item.
 */
export function buildAdjustedValueClaims(
  offer: ReportOfferClaimsInput,
  breakdown: AdjustedValueOutput,
  enrichment: Map<string, EnrichmentResult>
): SourcedClaim[] {
  const claims: SourcedClaim[] = [];
  const taxResult = enrichment.get("tax");
  const colResult = enrichment.get("cost_of_living");
  const benefitsResult = enrichment.get("benefits_benchmark");

  claims.push({
    id: "breakdown.gross",
    label: "Gross package",
    displayValue: formatCurrency(breakdown.grossPackage),
    numericValue: breakdown.grossPackage,
    section: "compensation",
    source: resolveSourceRef("user-input"),
    methodologyNote: "Base salary + bonus + equity + signing bonus annualized.",
  });

  if (taxResult && !taxResult.degraded) {
    claims.push({
      id: "breakdown.tax",
      label: "Tax drag",
      displayValue: formatCurrency(breakdown.tax),
      numericValue: breakdown.tax,
      section: "tax",
      source: resolveSourceRef(taxResult.provider, {
        datasetVintage: taxResult.payload.sourceVersion as string | undefined,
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

  if (colResult && !colResult.degraded) {
    claims.push({
      id: "breakdown.col",
      label: "Cost-of-living adjustment",
      displayValue: formatCurrency(breakdown.costOfLiving),
      numericValue: breakdown.costOfLiving,
      section: "cost_of_living",
      source: resolveSourceRef(colResult.provider, {
        datasetVintage: colResult.payload.sourceVersion as string | undefined,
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

  if (benefitsResult && !benefitsResult.degraded) {
    claims.push({
      id: "breakdown.benefits",
      label: "Benefits value",
      displayValue: formatCurrency(breakdown.benefits),
      numericValue: breakdown.benefits,
      section: "benefits",
      source: resolveSourceRef(benefitsResult.provider, {
        datasetVintage: benefitsResult.payload.sourceVersion as string | undefined,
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

  const commuteSourceId = resolveCommuteSourceId(offer);
  claims.push({
    id: "breakdown.commute",
    label: "Commute & flexibility friction",
    displayValue: formatCurrency(breakdown.flexCommute),
    numericValue: breakdown.flexCommute,
    section: "commute",
    source: resolveSourceRef(commuteSourceId),
    methodologyNote:
      commuteSourceId === "google-maps-commute"
        ? "Commute cost and time derived from Google Maps Distance Matrix using home and office addresses."
        : "Based on user-provided commute cost and time valuation.",
  });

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

export function buildSignalClaims(
  offer: ReportOfferClaimsInput,
  enrichment: Map<string, EnrichmentResult>
): SourcedClaim[] {
  const claims: SourcedClaim[] = [];
  const col = enrichment.get("cost_of_living");
  const salary = enrichment.get("salary_benchmark");
  const company = enrichment.get("company_health");
  const qol = enrichment.get("quality_of_life");

  const colIndex = payloadNumber(col?.payload ?? {}, "colIndex");
  if (colIndex != null) {
    claims.push({
      id: "signal.col",
      label: "Cost-of-living index",
      displayValue: `Cost-of-living index ${colIndex} in ${offer.city ?? "the metro"}, ${offer.state ?? "US"}.`,
      section: "signal",
      source: resolveSourceRef(col!.provider, { confidence: col!.degraded ? "degraded" : "verified" }),
      degraded: col!.degraded,
    });
  }

  const medianBase =
    payloadNumber(salary?.payload ?? {}, "medianTotalComp") ??
    payloadNumber(salary?.payload ?? {}, "medianBase");
  if (medianBase != null && offer.baseSalary != null) {
    const delta = offer.baseSalary - medianBase;
    if (delta > 0) {
      claims.push({
        id: "signal.salary-above",
        label: "Salary vs benchmark",
        displayValue: `Base salary is $${Math.round(delta).toLocaleString()} above local benchmark.`,
        section: "signal",
        source: resolveSourceRef(salary!.provider, {
          confidence: salary!.degraded ? "degraded" : "verified",
        }),
        degraded: salary!.degraded,
      });
    } else if (delta < 0) {
      claims.push({
        id: "signal.salary-below",
        label: "Salary vs benchmark",
        displayValue: `Base salary is $${Math.round(Math.abs(delta)).toLocaleString()} below local benchmark.`,
        section: "signal",
        source: resolveSourceRef(salary!.provider, {
          confidence: salary!.degraded ? "degraded" : "verified",
        }),
        degraded: salary!.degraded,
      });
    }
  }

  if (company?.payload?.sentiment === "positive") {
    claims.push({
      id: "signal.company-positive",
      label: "Company sentiment",
      displayValue: "Company sentiment indicators are favorable.",
      section: "signal",
      source: resolveSourceRef(company.provider, {
        confidence: company.degraded ? "degraded" : "verified",
      }),
      degraded: company.degraded,
    });
  } else if (company?.payload?.sentiment === "negative") {
    claims.push({
      id: "signal.company-negative",
      label: "Company sentiment",
      displayValue: "Company sentiment indicators show recent headwinds.",
      section: "signal",
      source: resolveSourceRef(company.provider, {
        confidence: company.degraded ? "degraded" : "verified",
      }),
      degraded: company.degraded,
    });
  }

  const compositeScore = payloadNumber(qol?.payload ?? {}, "compositeScore");
  if (compositeScore != null) {
    claims.push({
      id: "signal.qol",
      label: "Quality of life",
      displayValue: `Quality-of-life composite score: ${compositeScore}/100 (state + local proxies).`,
      section: "signal",
      source: resolveSourceRef(qol!.provider, { confidence: qol!.degraded ? "degraded" : "verified" }),
      degraded: qol!.degraded,
    });
  }

  return claims;
}

export function buildRiskClaims(
  offer: ReportOfferClaimsInput,
  enrichment: Map<string, EnrichmentResult>
): SourcedClaim[] {
  const claims: SourcedClaim[] = [];

  if (offer.baseSalary == null) {
    claims.push({
      id: "risk.missing-salary",
      label: "Missing base salary",
      displayValue: "Base salary is missing — adjusted value may be understated.",
      section: "risk",
      source: resolveSourceRef("derived-wmo"),
      degraded: true,
    });
  }
  if (!offer.city || !offer.state) {
    claims.push({
      id: "risk.incomplete-location",
      label: "Incomplete location",
      displayValue: "Location is incomplete — tax, COL, and QoL signals are degraded.",
      section: "risk",
      source: resolveSourceRef("derived-wmo"),
      degraded: true,
    });
  }
  if (offer.equityAnnualizedValue == null) {
    claims.push({
      id: "risk.missing-equity",
      label: "Missing equity",
      displayValue: "Equity value not provided — total comp may be understated.",
      section: "risk",
      source: resolveSourceRef("user-input"),
    });
  }

  const company = enrichment.get("company_health");
  const layoffEventCount = payloadNumber(company?.payload ?? {}, "layoffEventCount");
  if (layoffEventCount != null && layoffEventCount > 0) {
    claims.push({
      id: "risk.layoffs",
      label: "Layoff events",
      displayValue: `Employer has ${layoffEventCount} tracked layoff event(s) in recent scrapes.`,
      section: "risk",
      source: resolveSourceRef(company?.provider ?? "apify-layoffs"),
      degraded: company?.degraded,
    });
  }

  const news = enrichment.get("news_macro");
  if (news?.payload?.sentiment === "negative") {
    claims.push({
      id: "risk.news",
      label: "Negative news",
      displayValue: "Recent news sentiment is negative for this employer.",
      section: "risk",
      source: resolveSourceRef(news.provider),
      degraded: news.degraded,
    });
  }

  const healthcare = enrichment.get("healthcare_access");
  const healthcareScore = payloadNumber(healthcare?.payload ?? {}, "healthcareAccessScore");
  if (healthcareScore != null && healthcareScore < 60) {
    claims.push({
      id: "risk.healthcare",
      label: "Healthcare access",
      displayValue: `Healthcare access in ${offer.state} ranks below average (${healthcareScore}/100).`,
      section: "risk",
      source: resolveSourceRef(healthcare?.provider ?? "cms-hospitals"),
      degraded: healthcare?.degraded,
    });
  }

  const schools = enrichment.get("schools_family");
  if (schools?.payload?.status === "skipped") {
    claims.push({
      id: "risk.schools-skipped",
      label: "Schools skipped",
      displayValue: "Schools/family signals skipped — family priority not set.",
      section: "risk",
      source: resolveSourceRef("nces-schools"),
      degraded: true,
    });
  }

  return claims;
}

export function buildHiddenValueClaims(
  offer: ReportOfferClaimsInput,
  enrichment: Map<string, EnrichmentResult>,
  breakdown: AdjustedValueOutput
): SourcedClaim[] {
  const claims: SourcedClaim[] = [];
  const benefits = enrichment.get("benefits_benchmark");
  const taxResult = enrichment.get("tax");
  const colResult = enrichment.get("cost_of_living");

  if (breakdown.benefits > 0) {
    claims.push({
      id: "hidden.benefits",
      label: "Benefits value",
      displayValue: `Benefits add an estimated $${Math.round(breakdown.benefits).toLocaleString()} in annual value.`,
      numericValue: breakdown.benefits,
      section: "hidden_value",
      source: resolveSourceRef(benefits?.provider ?? "derived-wmo", {
        confidence: benefits && !benefits.degraded ? "verified" : "degraded",
      }),
      degraded: !benefits || benefits.degraded,
    });
  }
  if (breakdown.costOfLiving !== 0) {
    claims.push({
      id: "hidden.col",
      label: "Cost-of-living adjustment",
      displayValue: `Cost-of-living adjustment: ${breakdown.costOfLiving > 0 ? "+" : ""}$${Math.round(breakdown.costOfLiving).toLocaleString()}.`,
      numericValue: breakdown.costOfLiving,
      section: "hidden_value",
      source: resolveSourceRef(colResult?.provider ?? "derived-wmo", {
        confidence: colResult && !colResult.degraded ? "verified" : "degraded",
      }),
      degraded: !colResult || colResult.degraded,
    });
  }
  if (breakdown.tax !== 0) {
    const taxSource =
      taxResult && !taxResult.degraded
        ? taxResult.provider
        : offer.state && ["CA", "NY", "IL"].includes(offer.state.toUpperCase())
          ? "legacy-state-brackets"
          : "derived-wmo";
    claims.push({
      id: "hidden.tax",
      label: "Tax drag",
      displayValue: `Modeled tax drag: $${Math.round(Math.abs(breakdown.tax)).toLocaleString()} annually.`,
      numericValue: breakdown.tax,
      section: "hidden_value",
      source: resolveSourceRef(taxSource),
      degraded: taxSource === "derived-wmo" || taxResult?.degraded,
    });
  }
  if (breakdown.flexCommute !== 0) {
    claims.push({
      id: "hidden.commute",
      label: "Commute friction",
      displayValue: `Commute/flex friction: $${Math.round(Math.abs(breakdown.flexCommute)).toLocaleString()} annual drag.`,
      numericValue: breakdown.flexCommute,
      section: "hidden_value",
      source: resolveSourceRef(resolveCommuteSourceId(offer)),
    });
  }

  const benefitsPayload = benefits?.payload;
  if (benefitsPayload?.employer401kMatchPct != null) {
    claims.push({
      id: "hidden.401k-benchmark",
      label: "401(k) benchmark",
      displayValue: `Market 401(k) match benchmark: ${benefitsPayload.employer401kMatchPct}% employer contribution.`,
      section: "hidden_value",
      source: resolveSourceRef(benefits?.provider ?? "kff-benefits"),
      degraded: benefits?.degraded,
    });
  }

  if (offer.signingBonus != null && offer.signingBonus > 0) {
    claims.push({
      id: "hidden.signing-bonus",
      label: "Signing bonus",
      displayValue: `Signing bonus: $${Math.round(offer.signingBonus).toLocaleString()} (annualized in gross package if applicable).`,
      numericValue: offer.signingBonus,
      section: "hidden_value",
      source: resolveSourceRef("user-input"),
    });
  }

  return claims;
}

export function buildAllSourcedClaims(
  offer: ReportOfferClaimsInput,
  breakdown: AdjustedValueOutput,
  enrichment: Map<string, EnrichmentResult>
): SourcedClaim[] {
  return [
    ...buildAdjustedValueClaims(offer, breakdown, enrichment),
    ...buildSignalClaims(offer, enrichment),
    ...buildRiskClaims(offer, enrichment),
    ...buildHiddenValueClaims(offer, enrichment, breakdown),
  ];
}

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
