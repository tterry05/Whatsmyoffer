import { calculateAdjustedValue } from "@/lib/math/adjusted-value";
import type { EnrichmentResult } from "@/lib/enrichment/providers";
import type { SourcedClaim } from "@/lib/sources/types";
import { buildAllSourcedClaims, buildSourcesAppendix } from "@/lib/reports/build-sourced-claims";

export interface ReportOfferInput {
  id: string;
  companyName: string;
  title?: string | null;
  city?: string | null;
  state?: string | null;
  baseSalary?: number | null;
  targetBonusValue?: number | null;
  signingBonus?: number | null;
  equityAnnualizedValue?: number | null;
  adjustedValue?: number | null;
  adjustedValueBreakdown?: Record<string, unknown> | null;
  offerOrder?: number;
  isCurrentJob?: boolean;
  homeAddress?: string | null;
  officeAddress?: string | null;
}

export interface PerOfferSnapshot {
  adjustedValue: number;
  adjustedValueBreakdown: Record<string, unknown>;
  signals: string[];
  riskFlags: string[];
  nextSteps: string[];
  hiddenValue: string[];
  sourcedClaims?: SourcedClaim[];
}

export interface ArchivedReportOffer {
  offerId: string;
  companyName: string;
  title?: string | null;
  city?: string | null;
  state?: string | null;
  baseSalary?: number | null;
  targetBonusValue?: number | null;
  signingBonus?: number | null;
  equityAnnualizedValue?: number | null;
  adjustedValue?: number | null;
  isCurrentJob?: boolean;
  offerOrder?: number;
}

export interface FullReportSnapshot {
  schemaVersion: 2;
  workspaceId: string;
  inputVersion: number;
  offers: ArchivedReportOffer[];
  rankings: Array<{
    offerId: string;
    companyName: string;
    adjustedValue: number;
    rank: number;
  }>;
  perOffer: Record<string, PerOfferSnapshot>;
  crossOffer: {
    recommendedFit: {
      offerId: string;
      companyName: string;
      rationale: string;
    } | null;
    leavingOnTable: Array<{
      offerId: string;
      companyName: string;
      amount: number;
      description: string;
    }>;
  };
  narrative: string;
  enrichment: {
    byOfferId: Record<
      string,
      Array<{
        category: string;
        provider: string;
        degraded: boolean;
        payload: Record<string, unknown>;
      }>
    >;
    summary: Array<{
      category: string;
      provider: string;
      degraded: boolean;
    }>;
  };
  sourcesAppendix?: Array<{
    label: string;
    url?: string;
    categories: string[];
  }>;
  methodology?: {
    adjustedValueFormula: string;
    disclaimer: string;
  };
}

function enrichmentMap(
  results: EnrichmentResult[]
): Map<string, EnrichmentResult> {
  return new Map(results.map((result) => [result.category, result]));
}

function payloadNumber(payload: Record<string, unknown>, key: string): number | null {
  const value = payload[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function buildSignals(
  offer: ReportOfferInput,
  enrichment: Map<string, EnrichmentResult>
): string[] {
  const signals: string[] = [];
  const col = enrichment.get("cost_of_living")?.payload;
  const salary = enrichment.get("salary_benchmark")?.payload;
  const company = enrichment.get("company_health")?.payload;
  const qol = enrichment.get("quality_of_life")?.payload;

  if (payloadNumber(col ?? {}, "colIndex") != null) {
    signals.push(
      `Cost-of-living index ${col?.colIndex} in ${offer.city ?? "the metro"}, ${offer.state ?? "US"}.`
    );
  }

  const medianBase =
    payloadNumber(salary ?? {}, "medianTotalComp") ??
    payloadNumber(salary ?? {}, "medianBase");
  if (medianBase != null && offer.baseSalary != null) {
    const delta = offer.baseSalary - medianBase;
    if (delta > 0) {
      signals.push(`Base salary is $${Math.round(delta).toLocaleString()} above local benchmark.`);
    } else if (delta < 0) {
      signals.push(`Base salary is $${Math.round(Math.abs(delta)).toLocaleString()} below local benchmark.`);
    }
  }

  if (company?.sentiment === "positive") {
    signals.push("Company sentiment indicators are favorable.");
  } else if (company?.sentiment === "negative") {
    signals.push("Company sentiment indicators show recent headwinds.");
  }

  const compositeScore = payloadNumber(qol ?? {}, "compositeScore");
  if (compositeScore != null) {
    signals.push(`Quality-of-life composite score: ${compositeScore}/100 (state + local proxies).`);
  }

  return signals;
}

function buildRiskFlags(
  offer: ReportOfferInput,
  enrichment: Map<string, EnrichmentResult>
): string[] {
  const flags: string[] = [];

  if (offer.baseSalary == null) {
    flags.push("Base salary is missing — adjusted value may be understated.");
  }
  if (!offer.city || !offer.state) {
    flags.push("Location is incomplete — tax, COL, and QoL signals are degraded.");
  }
  if (offer.equityAnnualizedValue == null) {
    flags.push("Equity value not provided — total comp may be understated.");
  }

  const company = enrichment.get("company_health")?.payload;
  const layoffEventCount = payloadNumber(company ?? {}, "layoffEventCount");
  if (layoffEventCount != null && layoffEventCount > 0) {
    flags.push(`Employer has ${layoffEventCount} tracked layoff event(s) in recent scrapes.`);
  }

  const news = enrichment.get("news_macro")?.payload;
  if (news?.sentiment === "negative") {
    flags.push("Recent news sentiment is negative for this employer.");
  }

  const healthcare = enrichment.get("healthcare_access")?.payload;
  const healthcareScore = payloadNumber(healthcare ?? {}, "healthcareAccessScore");
  if (healthcareScore != null && healthcareScore < 60) {
    flags.push(`Healthcare access in ${offer.state} ranks below average (${healthcareScore}/100).`);
  }

  const schools = enrichment.get("schools_family")?.payload;
  if (schools?.status === "skipped") {
    flags.push("Schools/family signals skipped — family priority not set.");
  }

  return flags;
}

function buildHiddenValue(
  offer: ReportOfferInput,
  enrichment: Map<string, EnrichmentResult>,
  breakdown: ReturnType<typeof calculateAdjustedValue>
): string[] {
  const hidden: string[] = [];

  if (breakdown.benefits > 0) {
    hidden.push(`Benefits add an estimated $${Math.round(breakdown.benefits).toLocaleString()} in annual value.`);
  }
  if (breakdown.costOfLiving !== 0) {
    hidden.push(
      `Cost-of-living adjustment: ${breakdown.costOfLiving > 0 ? "+" : ""}$${Math.round(breakdown.costOfLiving).toLocaleString()}.`
    );
  }
  if (breakdown.tax !== 0) {
    hidden.push(
      `Modeled tax drag: $${Math.round(Math.abs(breakdown.tax)).toLocaleString()} annually.`
    );
  }
  if (breakdown.flexCommute !== 0) {
    hidden.push(
      `Commute/flex friction: $${Math.round(Math.abs(breakdown.flexCommute)).toLocaleString()} annual drag.`
    );
  }

  const benefits = enrichment.get("benefits_benchmark")?.payload;
  if (benefits?.employer401kMatchPct != null) {
    hidden.push(`Market 401(k) match benchmark: ${benefits.employer401kMatchPct}% employer contribution.`);
  }

  if (offer.signingBonus != null && offer.signingBonus > 0) {
    hidden.push(`Signing bonus: $${Math.round(offer.signingBonus).toLocaleString()} (annualized in gross package if applicable).`);
  }

  return hidden;
}

function buildNextSteps(
  offer: ReportOfferInput,
  enrichment: Map<string, EnrichmentResult>
): string[] {
  const steps: string[] = [];
  const salary = enrichment.get("salary_benchmark")?.payload;
  const medianBase = payloadNumber(salary ?? {}, "medianBase");

  if (medianBase != null && offer.baseSalary != null && offer.baseSalary < medianBase) {
    steps.push("Request base salary alignment with local market median before accepting.");
  }

  if (offer.equityAnnualizedValue == null) {
    steps.push("Clarify equity grant value, vesting schedule, and refresh policy.");
  }

  steps.push("Validate benefits premiums, 401(k) match cap, and PTO against market benchmarks.");
  steps.push("Confirm hybrid/remote policy and commute assumptions.");

  const news = enrichment.get("news_macro")?.payload;
  if (news?.sentiment === "negative") {
    steps.push("Ask about team stability and hiring plans given recent news coverage.");
  }

  return steps;
}

function resolveAdjustedValue(
  offer: ReportOfferInput,
  enrichment: Map<string, EnrichmentResult>
): { adjustedValue: number; breakdown: ReturnType<typeof calculateAdjustedValue> } {
  if (offer.adjustedValue != null && offer.adjustedValueBreakdown) {
    const breakdown = offer.adjustedValueBreakdown as unknown as ReturnType<
      typeof calculateAdjustedValue
    >;
    return { adjustedValue: offer.adjustedValue, breakdown };
  }

  const col = enrichment.get("cost_of_living")?.payload;
  const tax = enrichment.get("tax")?.payload;
  const benefits = enrichment.get("benefits_benchmark")?.payload;

  const breakdown = calculateAdjustedValue({
    compensation: {
      baseSalary: offer.baseSalary,
      targetBonusValue: offer.targetBonusValue,
      signingBonusAnnualized: offer.signingBonus,
      equityAnnualizedValue: offer.equityAnnualizedValue,
    },
    location: {
      city: offer.city,
      state: offer.state,
      colIndex: payloadNumber(col ?? {}, "colIndex"),
      totalEffectiveTaxRate: payloadNumber(tax ?? {}, "totalEffectiveRate"),
    },
    benefits: {
      employer401kMatchPct: payloadNumber(benefits ?? {}, "employer401kMatchPct"),
      healthcarePremiumDeltaAnnual: payloadNumber(benefits ?? {}, "healthcarePremiumDeltaAnnual"),
      ptoDays: payloadNumber(benefits ?? {}, "ptoDaysMedian"),
    },
  });

  return { adjustedValue: breakdown.adjustedValue, breakdown };
}

export function buildFullReportSnapshot(input: {
  workspaceId: string;
  inputVersion: number;
  offers: ReportOfferInput[];
  enrichmentByOfferId: Record<string, EnrichmentResult[]>;
  narrative: string;
}): FullReportSnapshot {
  const perOffer: Record<string, PerOfferSnapshot> = {};
  const ranked: Array<{
    offerId: string;
    companyName: string;
    adjustedValue: number;
  }> = [];

  const allClaimsByOfferId: Record<string, SourcedClaim[]> = {};

  for (const offer of input.offers) {
    const enrichment = enrichmentMap(input.enrichmentByOfferId[offer.id] ?? []);
    const { adjustedValue, breakdown } = resolveAdjustedValue(offer, enrichment);

    const sourcedClaims = buildAllSourcedClaims(
      {
        baseSalary: offer.baseSalary,
        state: offer.state,
        city: offer.city,
        equityAnnualizedValue: offer.equityAnnualizedValue,
        signingBonus: offer.signingBonus,
        homeAddress: offer.homeAddress,
        officeAddress: offer.officeAddress,
      },
      breakdown,
      enrichment
    );
    allClaimsByOfferId[offer.id] = sourcedClaims;

    perOffer[offer.id] = {
      adjustedValue,
      adjustedValueBreakdown: breakdown as unknown as Record<string, unknown>,
      signals: buildSignals(offer, enrichment),
      riskFlags: buildRiskFlags(offer, enrichment),
      nextSteps: buildNextSteps(offer, enrichment),
      hiddenValue: buildHiddenValue(offer, enrichment, breakdown),
      sourcedClaims,
    };

    ranked.push({
      offerId: offer.id,
      companyName: offer.companyName,
      adjustedValue,
    });
  }

  ranked.sort((a, b) => b.adjustedValue - a.adjustedValue);

  const rankings = ranked.map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }));

  const top = rankings[0] ?? null;
  const leavingOnTable = rankings.slice(1).map((entry) => ({
    offerId: entry.offerId,
    companyName: entry.companyName,
    amount: Math.max(0, (top?.adjustedValue ?? 0) - entry.adjustedValue),
    description: top
      ? `Choosing ${entry.companyName} over ${top.companyName} leaves an estimated $${Math.round(Math.max(0, top.adjustedValue - entry.adjustedValue)).toLocaleString()} in adjusted value on the table.`
      : "No top-ranked offer available for comparison.",
  }));

  const enrichmentByOfferId: FullReportSnapshot["enrichment"]["byOfferId"] = {};
  const summaryCategories = new Map<
    string,
    { category: string; provider: string; degraded: boolean }
  >();

  for (const offer of input.offers) {
    const results = input.enrichmentByOfferId[offer.id] ?? [];
    enrichmentByOfferId[offer.id] = results.map((result) => ({
      category: result.category,
      provider: result.provider,
      degraded: result.degraded,
      payload: result.payload,
    }));

    for (const result of results) {
      summaryCategories.set(result.category, {
        category: result.category,
        provider: result.provider,
        degraded: result.degraded,
      });
    }
  }

  return {
    schemaVersion: 2,
    workspaceId: input.workspaceId,
    inputVersion: input.inputVersion,
    offers: input.offers.map((offer) => ({
      offerId: offer.id,
      companyName: offer.companyName,
      title: offer.title ?? null,
      city: offer.city ?? null,
      state: offer.state ?? null,
      baseSalary: offer.baseSalary ?? null,
      targetBonusValue: offer.targetBonusValue ?? null,
      signingBonus: offer.signingBonus ?? null,
      equityAnnualizedValue: offer.equityAnnualizedValue ?? null,
      adjustedValue: perOffer[offer.id]?.adjustedValue ?? offer.adjustedValue ?? null,
      isCurrentJob: offer.isCurrentJob ?? false,
      offerOrder: offer.offerOrder,
    })),
    rankings,
    perOffer,
    crossOffer: {
      recommendedFit: top
        ? {
            offerId: top.offerId,
            companyName: top.companyName,
            rationale: `${top.companyName} ranks #1 on adjusted value ($${Math.round(top.adjustedValue).toLocaleString()}).`,
          }
        : null,
      leavingOnTable,
    },
    narrative: input.narrative,
    enrichment: {
      byOfferId: enrichmentByOfferId,
      summary: [...summaryCategories.values()],
    },
    sourcesAppendix: buildSourcesAppendix(allClaimsByOfferId),
    methodology: {
      adjustedValueFormula:
        "Adjusted Value = Gross Package + Tax Drag + Cost-of-Living Adjustment + Benefits Value + Commute/Flex Friction",
      disclaimer:
        "What's My Offer provides educational decision support, not tax, legal, or financial advice. Figures are modeled estimates.",
    },
  };
}
