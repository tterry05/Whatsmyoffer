import { env } from "@/lib/env";
import { logger } from "@/lib/logging/logger";

export interface FbiCrimeSummary {
  state: string;
  violentCrimeRate: number | null;
  propertyCrimeRate: number | null;
  source: "fbi-crime-api" | "unavailable";
  fetchedAt: string;
}

/**
 * FBI Crime Data Explorer (free, API key optional for usa.gov).
 * Pay-per-request style — no monthly SaaS.
 */
export async function fetchStateCrimeSummary(state: string): Promise<FbiCrimeSummary | null> {
  const apiKey = env.FBI_CRIME_API_KEY;
  if (!apiKey) {
    return null;
  }

  const abbr = state.toUpperCase();
  try {
    const url = new URL("https://api.usa.gov/crime/fbi/cde/summarized/state");
    url.searchParams.set("api_key", apiKey);
    url.searchParams.set("offense", "violent-crime");
    url.searchParams.set("state_abbr", abbr);

    const response = await fetch(url.toString(), { next: { revalidate: 0 } });
    if (!response.ok) {
      logger.warn("fbi_crime_http_error", { status: response.status, state: abbr });
      return null;
    }

    const data = (await response.json()) as {
      results?: Array<{ data_year?: number; actual?: number; population?: number }>;
    };

    const latest = data.results?.[0];
    const rate =
      latest?.actual != null && latest.population
        ? (latest.actual / latest.population) * 100_000
        : null;

    return {
      state: abbr,
      violentCrimeRate: rate,
      propertyCrimeRate: null,
      source: "fbi-crime-api",
      fetchedAt: new Date().toISOString(),
    };
  } catch (error) {
    logger.warn("fbi_crime_fetch_failed", {
      state: abbr,
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}
