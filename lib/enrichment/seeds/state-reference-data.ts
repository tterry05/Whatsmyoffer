/**
 * Curated state-level reference data approximating public rankings:
 * - Healthcare access: Commonwealth Fund State Scorecard (2024 overall performance, scaled 0–100)
 * - Crime index: FBI UCR violent + property crime per capita vs US average (100 = national avg)
 * - School quality: NAES/NCES state education outcomes proxy (0–100)
 *
 * City-level enrichment uses state proxies when metro-specific data is unavailable.
 */

export interface StateReferenceData {
  state: string;
  healthcareAccessScore: number;
  crimeIndex: number;
  schoolQualityIndex: number;
}

/** Approximate Commonwealth Fund / FBI / NCES-derived values for all 50 US states. */
export const STATE_REFERENCE_DATA: Record<string, StateReferenceData> = {
  AL: { state: "AL", healthcareAccessScore: 58, crimeIndex: 118, schoolQualityIndex: 65 },
  AK: { state: "AK", healthcareAccessScore: 62, crimeIndex: 140, schoolQualityIndex: 68 },
  AZ: { state: "AZ", healthcareAccessScore: 64, crimeIndex: 108, schoolQualityIndex: 63 },
  AR: { state: "AR", healthcareAccessScore: 54, crimeIndex: 130, schoolQualityIndex: 66 },
  CA: { state: "CA", healthcareAccessScore: 72, crimeIndex: 102, schoolQualityIndex: 72 },
  CO: { state: "CO", healthcareAccessScore: 82, crimeIndex: 112, schoolQualityIndex: 78 },
  CT: { state: "CT", healthcareAccessScore: 86, crimeIndex: 65, schoolQualityIndex: 90 },
  DE: { state: "DE", healthcareAccessScore: 76, crimeIndex: 118, schoolQualityIndex: 74 },
  FL: { state: "FL", healthcareAccessScore: 66, crimeIndex: 105, schoolQualityIndex: 70 },
  GA: { state: "GA", healthcareAccessScore: 60, crimeIndex: 110, schoolQualityIndex: 69 },
  HI: { state: "HI", healthcareAccessScore: 92, crimeIndex: 78, schoolQualityIndex: 76 },
  ID: { state: "ID", healthcareAccessScore: 68, crimeIndex: 88, schoolQualityIndex: 71 },
  IL: { state: "IL", healthcareAccessScore: 74, crimeIndex: 108, schoolQualityIndex: 75 },
  IN: { state: "IN", healthcareAccessScore: 66, crimeIndex: 95, schoolQualityIndex: 73 },
  IA: { state: "IA", healthcareAccessScore: 78, crimeIndex: 72, schoolQualityIndex: 80 },
  KS: { state: "KS", healthcareAccessScore: 70, crimeIndex: 92, schoolQualityIndex: 77 },
  KY: { state: "KY", healthcareAccessScore: 62, crimeIndex: 98, schoolQualityIndex: 70 },
  LA: { state: "LA", healthcareAccessScore: 56, crimeIndex: 135, schoolQualityIndex: 59 },
  ME: { state: "ME", healthcareAccessScore: 80, crimeIndex: 52, schoolQualityIndex: 79 },
  MD: { state: "MD", healthcareAccessScore: 84, crimeIndex: 108, schoolQualityIndex: 85 },
  MA: { state: "MA", healthcareAccessScore: 94, crimeIndex: 62, schoolQualityIndex: 92 },
  MI: { state: "MI", healthcareAccessScore: 70, crimeIndex: 95, schoolQualityIndex: 72 },
  MN: { state: "MN", healthcareAccessScore: 85, crimeIndex: 82, schoolQualityIndex: 83 },
  MS: { state: "MS", healthcareAccessScore: 48, crimeIndex: 115, schoolQualityIndex: 60 },
  MO: { state: "MO", healthcareAccessScore: 64, crimeIndex: 125, schoolQualityIndex: 71 },
  MT: { state: "MT", healthcareAccessScore: 72, crimeIndex: 95, schoolQualityIndex: 74 },
  NE: { state: "NE", healthcareAccessScore: 76, crimeIndex: 78, schoolQualityIndex: 79 },
  NV: { state: "NV", healthcareAccessScore: 60, crimeIndex: 115, schoolQualityIndex: 62 },
  NH: { state: "NH", healthcareAccessScore: 89, crimeIndex: 58, schoolQualityIndex: 86 },
  NJ: { state: "NJ", healthcareAccessScore: 80, crimeIndex: 68, schoolQualityIndex: 88 },
  NM: { state: "NM", healthcareAccessScore: 58, crimeIndex: 142, schoolQualityIndex: 58 },
  NY: { state: "NY", healthcareAccessScore: 78, crimeIndex: 72, schoolQualityIndex: 81 },
  NC: { state: "NC", healthcareAccessScore: 68, crimeIndex: 105, schoolQualityIndex: 74 },
  ND: { state: "ND", healthcareAccessScore: 74, crimeIndex: 75, schoolQualityIndex: 78 },
  OH: { state: "OH", healthcareAccessScore: 68, crimeIndex: 95, schoolQualityIndex: 73 },
  OK: { state: "OK", healthcareAccessScore: 50, crimeIndex: 118, schoolQualityIndex: 64 },
  OR: { state: "OR", healthcareAccessScore: 76, crimeIndex: 112, schoolQualityIndex: 76 },
  PA: { state: "PA", healthcareAccessScore: 74, crimeIndex: 88, schoolQualityIndex: 77 },
  RI: { state: "RI", healthcareAccessScore: 88, crimeIndex: 70, schoolQualityIndex: 82 },
  SC: { state: "SC", healthcareAccessScore: 62, crimeIndex: 122, schoolQualityIndex: 68 },
  SD: { state: "SD", healthcareAccessScore: 72, crimeIndex: 82, schoolQualityIndex: 77 },
  TN: { state: "TN", healthcareAccessScore: 64, crimeIndex: 128, schoolQualityIndex: 70 },
  TX: { state: "TX", healthcareAccessScore: 62, crimeIndex: 105, schoolQualityIndex: 71 },
  UT: { state: "UT", healthcareAccessScore: 74, crimeIndex: 88, schoolQualityIndex: 75 },
  VT: { state: "VT", healthcareAccessScore: 87, crimeIndex: 55, schoolQualityIndex: 87 },
  VA: { state: "VA", healthcareAccessScore: 78, crimeIndex: 85, schoolQualityIndex: 84 },
  WA: { state: "WA", healthcareAccessScore: 83, crimeIndex: 108, schoolQualityIndex: 79 },
  WV: { state: "WV", healthcareAccessScore: 51, crimeIndex: 95, schoolQualityIndex: 67 },
  WI: { state: "WI", healthcareAccessScore: 76, crimeIndex: 78, schoolQualityIndex: 80 },
  WY: { state: "WY", healthcareAccessScore: 70, crimeIndex: 88, schoolQualityIndex: 73 },
};

export const US_STATE_CODES = Object.keys(STATE_REFERENCE_DATA).sort();

export function getStateReference(state: string): StateReferenceData | null {
  const normalized = state.trim().toUpperCase();
  return STATE_REFERENCE_DATA[normalized] ?? null;
}

export function buildHealthcareAccessPayload(state: string): Record<string, unknown> | null {
  const ref = getStateReference(state);
  if (!ref) {
    return null;
  }

  return {
    state: ref.state,
    healthcareAccessScore: ref.healthcareAccessScore,
    source: "commonwealth-fund-proxy",
    dataYear: 2024,
  };
}

export interface WalkScoreComponents {
  walkScore: number | null;
  transitScore: number | null;
  bikeScore: number | null;
}

export function buildQualityOfLifeComposite(
  state: string,
  options?: { city?: string; walkScore?: WalkScoreComponents | null }
): Record<string, unknown> | null {
  const ref = getStateReference(state);
  if (!ref) {
    return null;
  }

  const safetyScore = Math.max(0, Math.min(100, 200 - ref.crimeIndex));
  const components = [safetyScore, ref.healthcareAccessScore, ref.schoolQualityIndex];

  const walk = options?.walkScore?.walkScore;
  if (walk != null) {
    components.push(walk);
  }

  const compositeScore = Math.round(
    components.reduce((sum, value) => sum + value, 0) / components.length
  );

  return {
    city: options?.city ?? null,
    state: ref.state,
    compositeScore,
    safetyScore,
    healthcareAccessScore: ref.healthcareAccessScore,
    schoolQualityIndex: ref.schoolQualityIndex,
    crimeIndex: ref.crimeIndex,
    walkScore: options?.walkScore?.walkScore ?? null,
    transitScore: options?.walkScore?.transitScore ?? null,
    bikeScore: options?.walkScore?.bikeScore ?? null,
    source: walk != null ? "state-reference-seed+walkscore" : "state-reference-seed",
  };
}

export function buildSchoolsFamilyPayload(
  city: string,
  state: string
): Record<string, unknown> | null {
  const ref = getStateReference(state);
  if (!ref) {
    return null;
  }

  return {
    city,
    state: ref.state,
    schoolQualityIndex: ref.schoolQualityIndex,
    coverage: "state-proxy",
    note: "State-level NCES proxy; metro-specific district data unavailable in v1 seed.",
    source: "nces-state-proxy",
    dataYear: 2024,
  };
}
