import { logger } from "@/lib/logging/logger";

export interface CmsHospitalAccessResult {
  state: string;
  hospitalCount: number | null;
  source: "cms-provider-data";
}

/**
 * Approximate healthcare access via CMS hospital provider counts by state.
 * Uses the CMS Provider Data API (free, no key).
 */
export async function fetchStateHospitalCount(
  state: string
): Promise<CmsHospitalAccessResult | null> {
  const upper = state.toUpperCase();
  if (upper.length !== 2) return null;

  try {
    const params = new URLSearchParams({
      state: upper,
      limit: "1",
      offset: "0",
    });

    const response = await fetch(
      `https://data.cms.gov/provider-data/api/1/datastore/query/mj5m-pzi6/0?${params.toString()}`,
      { headers: { Accept: "application/json" } }
    );

    if (!response.ok) {
      logger.warn("cms_api_http_error", { state: upper, status: response.status });
      return null;
    }

    const data = (await response.json()) as { total?: number; count?: number };
    const total = typeof data.total === "number" ? data.total : data.count;

    return {
      state: upper,
      hospitalCount: typeof total === "number" ? total : null,
      source: "cms-provider-data",
    };
  } catch (error) {
    logger.warn("cms_api_error", {
      state: upper,
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}
