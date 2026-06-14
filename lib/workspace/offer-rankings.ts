import {
  calculateAdjustedValue,
  computeWeightedAdjustedValue,
} from "@/lib/math/adjusted-value";
import {
  createDefaultWeights,
  type PriorityWeights,
} from "@/lib/math/priority-weights";
import { CITY_COORDINATES, getPinCoordinates } from "@/lib/city-coordinates";
import type { OfferMathContext } from "@/lib/enrichment/resolve-offer-math-context";

export interface OfferRankingInput {
  id: string;
  companyName: string;
  title: string | null;
  city: string | null;
  state: string | null;
  baseSalary: number | null;
  targetBonusPct: number | null;
  targetBonusValue: number | null;
  signingBonus: number | null;
  equityAnnualizedValue: number | null;
  isCurrentJob: boolean;
  offerOrder: number;
  employer401kMatchPct?: number | null;
  employer401kMaxMatchAnnual?: number | null;
  healthPremiumAnnual?: number | null;
  ptoDays?: number | null;
  commuteAnnualCost?: number | null;
  commuteAnnualTimeValue?: number | null;
  geoLat?: number | null;
  geoLng?: number | null;
  mathContext?: OfferMathContext;
}

export interface RankedOffer extends OfferRankingInput {
  weightedAdjustedValue: number;
  geocodingStatus: "found" | "unknown";
  rank: number;
}

export function getGeocodingStatus(
  city: string | null | undefined,
  state: string | null | undefined,
  geoLat?: number | null,
  geoLng?: number | null
): "found" | "unknown" {
  if (!city?.trim()) return "unknown";
  if (city.toLowerCase() === "remote") return "found";

  if (geoLat != null && geoLng != null) return "found";

  const cityKey = city.trim();
  if (CITY_COORDINATES[cityKey]) return "found";

  const locationKey = state?.trim() ? `${cityKey}, ${state.trim()}` : cityKey;
  if (CITY_COORDINATES[locationKey]) return "found";

  return "unknown";
}

export function getOfferCoordinates(
  city: string | null | undefined,
  state: string | null | undefined,
  geoLat?: number | null,
  geoLng?: number | null,
  remoteIndex = 0
): [number, number] | null {
  if (!city?.trim()) return null;

  if (geoLat != null && geoLng != null) {
    return [geoLng, geoLat];
  }

  if (city.toLowerCase() === "remote") {
    return getPinCoordinates("Remote", remoteIndex);
  }

  const cityKey = city.trim();
  if (CITY_COORDINATES[cityKey]) {
    return getPinCoordinates(cityKey);
  }

  const locationKey = state?.trim() ? `${cityKey}, ${state.trim()}` : cityKey;
  if (CITY_COORDINATES[locationKey]) {
    return getPinCoordinates(locationKey);
  }

  return null;
}

export function computeOfferWeightedValue(
  offer: OfferRankingInput,
  weights: PriorityWeights = createDefaultWeights()
): number {
  const colIndex = offer.mathContext?.colIndex;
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
      colIndex,
      totalEffectiveTaxRate: offer.mathContext?.totalEffectiveTaxRate,
    },
    benefits: {
      employer401kMatchPct: offer.employer401kMatchPct,
      employer401kMaxMatchVal: offer.employer401kMaxMatchAnnual,
      healthcarePremiumDeltaAnnual: offer.healthPremiumAnnual,
      ptoDays: offer.ptoDays,
    },
    commute: {
      annualCost: offer.commuteAnnualCost,
      annualTimeValue: offer.commuteAnnualTimeValue,
    },
  });

  return computeWeightedAdjustedValue(
    {
      grossPackage: breakdown.grossPackage,
      taxDrag: breakdown.tax,
      colDelta: breakdown.costOfLiving,
      benefitsValue: breakdown.benefits,
      flexCommuteValue: breakdown.flexCommute,
      roleGrowthValue: 0,
      healthcareFamilyValue: 0,
      qolValue: 0,
    },
    weights
  );
}

export function rankOffersByWeightedValue(
  offers: OfferRankingInput[],
  weights: PriorityWeights = createDefaultWeights()
): RankedOffer[] {
  const withValues = offers.map((offer) => ({
    ...offer,
    weightedAdjustedValue: computeOfferWeightedValue(offer, weights),
    geocodingStatus: getGeocodingStatus(
      offer.city, offer.state, offer.geoLat, offer.geoLng
    ),
    rank: 0,
  }));

  withValues.sort((a, b) => {
    const valueDiff = b.weightedAdjustedValue - a.weightedAdjustedValue;
    if (valueDiff !== 0) return valueDiff;
    return a.offerOrder - b.offerOrder;
  });

  return withValues.map((offer, index) => ({
    ...offer,
    rank: index + 1,
  }));
}
