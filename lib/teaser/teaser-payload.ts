/**
 * CheckMyVibe-style teaser: prove competence without giving away paid dollar detail.
 */
import type { DataSourceRef } from "@/lib/sources/types";

export interface TeaserRankingPublic {
  offerId: string;
  companyName: string;
  rank: number;
  rankLabel: string;
  /** Omitted from free teaser — unlock with Decision Pass */
  adjustedValueHidden: true;
}

export interface TeaserSignalChip {
  category: string;
  label: string;
  /** e.g. "Analyzed" — not the numeric value */
  status: "ready" | "pending" | "locked";
  /** Source reference for the signal (shown in teaser, never dollar values) */
  source?: DataSourceRef;
}

export interface TeaserOfferPublic {
  offerId: string;
  companyName: string;
  signalChips: TeaserSignalChip[];
}

export interface TeaserSnapshotPublic {
  schemaVersion: 3;
  factorCount: number;
  rankings: TeaserRankingPublic[];
  offers: TeaserOfferPublic[];
  paywallMessage: string;
  /** Aggregate source count across all offers */
  sourceCount: number;
  /** Deduplicated source summary */
  sourcesSummary: Array<{ id: string; label: string; url?: string }>;
  /** Replaces old paywallMessage for methodology context */
  methodologyDisclaimer: string;
}

const RANK_LABELS = [
  "Leading adjusted-value position",
  "Strong contender",
  "Competitive option",
  "Trailing option",
  "Lower relative position",
  "Lowest relative position",
] as const;

export function rankLabelForIndex(index: number): string {
  return RANK_LABELS[index] ?? `Option #${index + 1}`;
}

export function buildPublicTeaserSnapshot(input: {
  rankings: Array<{
    offerId: string;
    companyName: string;
    adjustedValue: number | null;
  }>;
  enrichmentByOffer: Array<{
    offerId: string;
    highlights: Array<{ category: string; label: string; value: string; source: DataSourceRef }>;
  }>;
}): TeaserSnapshotPublic {
  const sorted = [...input.rankings].sort(
    (a, b) => (b.adjustedValue ?? 0) - (a.adjustedValue ?? 0)
  );

  const rankings: TeaserRankingPublic[] = sorted.map((row, index) => ({
    offerId: row.offerId,
    companyName: row.companyName,
    rank: index + 1,
    rankLabel: rankLabelForIndex(index),
    adjustedValueHidden: true,
  }));

  // Collect all unique sources across highlights
  const seenSources = new Map<string, { id: string; label: string; url?: string }>();

  const offers: TeaserOfferPublic[] = input.enrichmentByOffer.map((row) => ({
    offerId: row.offerId,
    companyName:
      sorted.find((r) => r.offerId === row.offerId)?.companyName ?? "Offer",
    signalChips: row.highlights.map((h) => {
      // Track source without exposing numeric values
      if (h.source) {
        seenSources.set(h.source.id, {
          id: h.source.id,
          label: h.source.label,
          url: h.source.url,
        });
      }
      return {
        category: h.category,
        label: h.label,
        status: h.value && h.value !== "—" ? "ready" : "pending",
        source: h.source
          ? { id: h.source.id, label: h.source.label, url: h.source.url, confidence: h.source.confidence }
          : undefined,
      };
    }),
  }));

  const factorCount =
    input.enrichmentByOffer.reduce((sum, o) => sum + o.highlights.length, 0) +
    sorted.length * 4;

  return {
    schemaVersion: 3,
    factorCount,
    rankings,
    offers,
    sourceCount: seenSources.size,
    sourcesSummary: [...seenSources.values()],
    paywallMessage:
      "Unlock exact adjusted values, full enrichment breakdown, risk flags, and negotiation targets with a Decision Pass.",
    methodologyDisclaimer:
      "Tax drag and cost-of-living figures are modeled purchasing-power estimates from verified public and licensed data sources — not personal tax advice.",
  };
}
