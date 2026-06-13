import { env } from "@/lib/env";
import { logger } from "@/lib/logging/logger";

/** BLS OEWS mean annual wage — national all-occupations benchmark series. */
const NATIONAL_MEAN_WAGE_SERIES = "OEUM0000000000000000000003";

export interface BlsOewsWageResult {
  state: string;
  medianAnnualWage: number | null;
  meanAnnualWage: number | null;
  source: "bls-oews";
}

/**
 * State-level wage proxy via BLS OEWS national mean + state employment cost index is not available
 * in a single series; we fetch national OEWS mean and apply as baseline when metro data missing.
 */
export async function fetchNationalOewsMeanWage(): Promise<number | null> {
  const apiKey = env.BLS_API_KEY;

  try {
    const response = await fetch("https://api.bls.gov/publicAPI/v2/timeseries/data/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        seriesid: [NATIONAL_MEAN_WAGE_SERIES],
        startyear: String(new Date().getFullYear() - 2),
        endyear: String(new Date().getFullYear()),
        registrationkey: apiKey,
      }),
    });

    if (!response.ok) return null;

    const data = (await response.json()) as {
      Results?: {
        series?: Array<{
          data?: Array<{ value: string }>;
        }>;
      };
    };

    const latest = data.Results?.series?.[0]?.data?.[0];
    const wage = latest ? Number.parseFloat(latest.value) : NaN;
    return Number.isFinite(wage) ? wage : null;
  } catch (error) {
    logger.warn("bls_oews_fetch_failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}

export async function fetchStateOewsWageProxy(
  state: string
): Promise<BlsOewsWageResult | null> {
  const nationalMean = await fetchNationalOewsMeanWage();
  if (nationalMean == null) return null;

  return {
    state: state.toUpperCase(),
    medianAnnualWage: null,
    meanAnnualWage: nationalMean,
    source: "bls-oews",
  };
}
