import { env } from "@/lib/env";
import { logger } from "@/lib/logging/logger";

/** BLS LAUS state unemployment rate (seasonally adjusted, percent). */
const STATE_UNEMPLOYMENT_SERIES: Record<string, string> = {
  AL: "LASST010000000000003",
  AK: "LASST020000000000003",
  AZ: "LASST040000000000003",
  AR: "LASST050000000000003",
  CA: "LASST060000000000003",
  CO: "LASST080000000000003",
  CT: "LASST090000000000003",
  DE: "LASST100000000000003",
  FL: "LASST120000000000003",
  GA: "LASST130000000000003",
  HI: "LASST150000000000003",
  ID: "LASST160000000000003",
  IL: "LASST170000000000003",
  IN: "LASST180000000000003",
  IA: "LASST190000000000003",
  KS: "LASST200000000000003",
  KY: "LASST210000000000003",
  LA: "LASST220000000000003",
  ME: "LASST230000000000003",
  MD: "LASST240000000000003",
  MA: "LASST250000000000003",
  MI: "LASST260000000000003",
  MN: "LASST270000000000003",
  MS: "LASST280000000000003",
  MO: "LASST290000000000003",
  MT: "LASST300000000000003",
  NE: "LASST310000000000003",
  NV: "LASST320000000000003",
  NH: "LASST330000000000003",
  NJ: "LASST340000000000003",
  NM: "LASST350000000000003",
  NY: "LASST360000000000003",
  NC: "LASST370000000000003",
  ND: "LASST380000000000003",
  OH: "LASST390000000000003",
  OK: "LASST400000000000003",
  OR: "LASST410000000000003",
  PA: "LASST420000000000003",
  RI: "LASST440000000000003",
  SC: "LASST450000000000003",
  SD: "LASST460000000000003",
  TN: "LASST470000000000003",
  TX: "LASST480000000000003",
  UT: "LASST490000000000003",
  VT: "LASST500000000000003",
  VA: "LASST510000000000003",
  WA: "LASST530000000000003",
  WV: "LASST540000000000003",
  WI: "LASST550000000000003",
  WY: "LASST560000000000003",
  DC: "LASST110000000000003",
};

export interface BlsUnemploymentResult {
  state: string;
  unemploymentRate: number | null;
  seriesId: string;
  source: "bls-laus";
}

export async function fetchStateUnemploymentRate(
  state: string
): Promise<BlsUnemploymentResult | null> {
  const apiKey = env.BLS_API_KEY;
  if (!apiKey) return null;

  const upper = state.toUpperCase();
  const seriesId = STATE_UNEMPLOYMENT_SERIES[upper];
  if (!seriesId) return null;

  try {
    const response = await fetch("https://api.bls.gov/publicAPI/v2/timeseries/data/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        seriesid: [seriesId],
        startyear: String(new Date().getFullYear() - 1),
        endyear: String(new Date().getFullYear()),
        registrationkey: apiKey,
      }),
    });

    if (!response.ok) {
      logger.warn("bls_api_http_error", { state: upper, status: response.status });
      return null;
    }

    const data = (await response.json()) as {
      status?: string;
      Results?: {
        series?: Array<{
          data?: Array<{ value: string; period: string; year: string }>;
        }>;
      };
    };

    const points = data.Results?.series?.[0]?.data ?? [];
    const latest = points.find((p) => p.period !== "M13");
    const rate = latest ? Number.parseFloat(latest.value) : NaN;

    return {
      state: upper,
      unemploymentRate: Number.isFinite(rate) ? rate : null,
      seriesId,
      source: "bls-laus",
    };
  } catch (error) {
    logger.warn("bls_api_error", {
      state: upper,
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}

/** BLS benefits incidence proxy — health insurance coverage rate (national benchmark). */
export async function fetchBenefitsIncidenceBenchmark(): Promise<{
  healthInsuranceCoveragePct: number | null;
  source: "bls-ebs";
} | null> {
  const apiKey = env.BLS_API_KEY;
  if (!apiKey) return null;

  // National series: percent of workers with access to medical care benefits
  const seriesId = "EUEU0000000500I";
  try {
    const response = await fetch("https://api.bls.gov/publicAPI/v2/timeseries/data/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        seriesid: [seriesId],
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
    const pct = latest ? Number.parseFloat(latest.value) : NaN;

    return {
      healthInsuranceCoveragePct: Number.isFinite(pct) ? pct : null,
      source: "bls-ebs",
    };
  } catch {
    return null;
  }
}
