import { logger } from "@/lib/logging/logger";

const STATE_FIPS: Record<string, string> = {
  AL: "01", AK: "02", AZ: "04", AR: "05", CA: "06", CO: "08", CT: "09", DE: "10",
  FL: "12", GA: "13", HI: "15", ID: "16", IL: "17", IN: "18", IA: "19", KS: "20",
  KY: "21", LA: "22", ME: "23", MD: "24", MA: "25", MI: "26", MN: "27", MS: "28",
  MO: "29", MT: "30", NE: "31", NV: "32", NH: "33", NJ: "34", NM: "35", NY: "36",
  NC: "37", ND: "38", OH: "39", OK: "40", OR: "41", PA: "42", RI: "44", SC: "45",
  SD: "46", TN: "47", TX: "48", UT: "49", VT: "50", VA: "51", WA: "53", WV: "54",
  WI: "55", WY: "56", DC: "11",
};

export interface CensusStateIncomeResult {
  state: string;
  medianHouseholdIncome: number | null;
  source: "census-acs";
}

/**
 * Fetch state median household income from Census ACS 5-year (free, no API key).
 */
export async function fetchStateMedianIncome(
  state: string
): Promise<CensusStateIncomeResult | null> {
  const upper = state.toUpperCase();
  const fips = STATE_FIPS[upper];
  if (!fips) return null;

  const params = new URLSearchParams({
    get: "NAME,B19013_001E",
    for: `state:${fips}`,
  });

  try {
    const response = await fetch(
      `https://api.census.gov/data/2023/acs/acs5?${params.toString()}`
    );

    if (!response.ok) {
      logger.warn("census_api_http_error", { state: upper, status: response.status });
      return null;
    }

    const rows = (await response.json()) as string[][];
    const value = rows[1]?.[1];
    const income = value ? Number.parseInt(value, 10) : NaN;

    return {
      state: upper,
      medianHouseholdIncome: Number.isFinite(income) && income > 0 ? income : null,
      source: "census-acs",
    };
  } catch (error) {
    logger.warn("census_api_error", {
      state: upper,
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}
