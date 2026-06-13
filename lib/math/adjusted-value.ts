import { normalizeWeights, type PriorityWeights, createDefaultWeights } from "./priority-weights";

export interface CompensationInput {
  baseSalary?: number | null;
  targetBonusValue?: number | null;
  signingBonusAnnualized?: number | null;
  equityAnnualizedValue?: number | null;
}

export interface LocationInput {
  city?: string | null;
  state?: string | null;
  colIndex?: number | null;
  /** API Ninjas / enrichment cache effective rate (0–1). Preferred over legacy state brackets. */
  totalEffectiveTaxRate?: number | null;
}

export interface BenefitsInput {
  employer401kValue?: number | null;
  employer401kMatchPct?: number | null;
  employer401kMaxMatchVal?: number | null;
  healthcarePremiumDeltaAnnual?: number | null;
  ptoValue?: number | null;
  ptoDays?: number | null;
}

export interface CommuteInput {
  annualCost?: number | null;
  annualTimeValue?: number | null;
}

export interface AdjustedValueInput {
  compensation?: CompensationInput | null;
  location?: LocationInput | null;
  benefits?: BenefitsInput | null;
  commute?: CommuteInput | null;
}

export interface AdjustedValueOutput {
  grossPackage: number;
  tax: number;
  costOfLiving: number;
  benefits: number;
  flexCommute: number;
  adjustedValue: number;
}

// CA Single Filer Tax Brackets for 2026
const CA_BRACKETS = [
  { limit: 10412, rate: 0.01 },
  { limit: 24684, rate: 0.02 },
  { limit: 38959, rate: 0.04 },
  { limit: 54081, rate: 0.06 },
  { limit: 68350, rate: 0.08 },
  { limit: 349137, rate: 0.093 },
  { limit: 418961, rate: 0.103 },
  { limit: 698271, rate: 0.113 },
  { limit: Infinity, rate: 0.123 },
];

// NY Single Filer Tax Brackets for 2026
const NY_BRACKETS = [
  { limit: 8500, rate: 0.04 },
  { limit: 11700, rate: 0.045 },
  { limit: 13900, rate: 0.0525 },
  { limit: 21400, rate: 0.059 },
  { limit: 80650, rate: 0.0585 },
  { limit: 215400, rate: 0.0625 },
  { limit: 1077550, rate: 0.0685 },
  { limit: 5000000, rate: 0.0965 },
  { limit: Infinity, rate: 0.103 },
];

/**
 * Helper to calculate progressive tax drag based on brackets.
 */
function calculateProgressiveTax(income: number, brackets: { limit: number; rate: number }[]): number {
  if (income <= 0) return 0;
  let tax = 0;
  let previousLimit = 0;
  for (const bracket of brackets) {
    if (income > bracket.limit) {
      tax += (bracket.limit - previousLimit) * bracket.rate;
      previousLimit = bracket.limit;
    } else {
      tax += (income - previousLimit) * bracket.rate;
      return tax;
    }
  }
  return tax;
}

/**
 * Calculates the Adjusted Value of a job offer based on gross compensation,
 * location-based cost of living and tax drag, benefits value, and commute friction.
 */
export function calculateAdjustedValue(input: AdjustedValueInput): AdjustedValueOutput {
  const comp = input.compensation;
  const baseSalary = comp?.baseSalary ?? 0;
  const targetBonus = comp?.targetBonusValue ?? 0;
  const signingBonus = comp?.signingBonusAnnualized ?? 0;
  const equity = comp?.equityAnnualizedValue ?? 0;

  const grossPackage = baseSalary + targetBonus + signingBonus + equity;

  // Benefits monetization
  const b = input.benefits;
  let employer401kValue = 0;

  if (b?.employer401kValue !== undefined && b?.employer401kValue !== null) {
    employer401kValue = b.employer401kValue;
  } else if (b?.employer401kMatchPct !== undefined && b?.employer401kMatchPct !== null) {
    const pct = b.employer401kMatchPct >= 1 ? b.employer401kMatchPct / 100 : b.employer401kMatchPct;
    const computed401k = baseSalary * pct;
    employer401kValue = b.employer401kMaxMatchVal !== undefined && b.employer401kMaxMatchVal !== null
      ? Math.min(computed401k, b.employer401kMaxMatchVal)
      : computed401k;
  }

  const healthcarePremium = b?.healthcarePremiumDeltaAnnual ?? 0;

  let ptoValue = 0;
  if (b?.ptoValue !== undefined && b?.ptoValue !== null) {
    ptoValue = b.ptoValue;
  } else if (b?.ptoDays !== undefined && b?.ptoDays !== null) {
    ptoValue = (baseSalary / 250) * b.ptoDays;
  }

  const benefits = employer401kValue + healthcarePremium + ptoValue;

  // Flex / commute friction (represented as a negative adjustment)
  const c = input.commute;
  const annualCost = c?.annualCost ?? 0;
  const annualTimeValue = c?.annualTimeValue ?? 0;
  const flexCommute = - (annualCost + annualTimeValue) || 0;

  // Cost of living adjustment relative to baseline index of 100
  const loc = input.location;
  let costOfLiving = 0;
  if (loc?.colIndex !== undefined && loc?.colIndex !== null) {
    costOfLiving = - grossPackage * (loc.colIndex - 100) / 100 || 0;
  }

  const taxableIncome = Math.max(0, grossPackage);

  if (
    loc?.totalEffectiveTaxRate != null &&
    Number.isFinite(loc.totalEffectiveTaxRate) &&
    loc.totalEffectiveTaxRate >= 0
  ) {
    const tax = -(taxableIncome * loc.totalEffectiveTaxRate);
    const adjustedValue = grossPackage + tax + costOfLiving + benefits + flexCommute || 0;
    return {
      grossPackage,
      tax,
      costOfLiving,
      benefits,
      flexCommute,
      adjustedValue,
    };
  }

  // Legacy fallback when enrichment tax rate unavailable (tests, offline)
  let stateTax = 0;
  let localTax = 0;
  const state = loc?.state?.toUpperCase();
  const city = loc?.city?.toLowerCase();

  if (state === "IL") {
    stateTax = taxableIncome * 0.0495;
  } else if (state === "CA") {
    stateTax = calculateProgressiveTax(taxableIncome, CA_BRACKETS);
  } else if (state === "NY") {
    stateTax = calculateProgressiveTax(taxableIncome, NY_BRACKETS);
    if (city === "nyc" || city === "new york" || city === "new york city") {
      localTax = taxableIncome * 0.03877;
    }
  }

  const tax = - (stateTax + localTax) || 0;

  const adjustedValue = grossPackage + tax + costOfLiving + benefits + flexCommute || 0;

  return {
    grossPackage,
    tax,
    costOfLiving,
    benefits,
    flexCommute,
    adjustedValue,
  };
}

export interface WeightedOfferInput {
  grossPackage: number;
  taxDrag: number;
  colDelta: number;
  benefitsValue: number;
  flexCommuteValue: number;
  roleGrowthValue: number;
  healthcareFamilyValue: number;
  qolValue: number;
}

export function computeWeightedAdjustedValue(
  offer: WeightedOfferInput,
  weights?: PriorityWeights
): number {
  const w = weights ?? createDefaultWeights();
  const n = Object.keys(w).length; // Number of categories (8)

  // Scale each weight against the equal-distribution baseline (100/n).
  // At equal weights (100/n each), each multiplier = 1.0, reproducing standard formula.
  // A zero weight nullifies that category's impact.
  // A doubled weight doubles that category's impact.
  const scale = n / 100;

  const adjusted =
    offer.grossPackage +
    offer.taxDrag * w.locationCOL * scale +
    offer.colDelta * w.locationCOL * scale +
    offer.benefitsValue * w.benefits * scale +
    offer.flexCommuteValue * w.commute * scale +
    offer.roleGrowthValue * w.roleGrowth * scale +
    offer.healthcareFamilyValue * w.healthcareFamily * scale +
    offer.qolValue * w.qualityOfLife * scale;

  return Math.round(adjusted);
}
