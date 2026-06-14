import { env } from "@/lib/env";
import { logger } from "@/lib/logging/logger";

export interface EpaAirQualitySummary {
  city: string;
  state: string;
  aqi: number | null;
  category: string | null;
  source: "epa-airnow" | "unavailable";
  fetchedAt: string;
}

/**
 * EPA AirNow API (free tier, email-based key).
 */
export async function fetchCityAirQuality(
  city: string,
  state: string
): Promise<EpaAirQualitySummary | null> {
  const apiKey = env.EPA_AIRNOW_API_KEY;
  if (!apiKey) {
    return null;
  }

  try {
    const url = new URL(
      "https://www.airnowapi.org/aq/observation/zipCode/current/"
    );
    url.searchParams.set("format", "application/json");
    url.searchParams.set("API_KEY", apiKey);
    url.searchParams.set("city", city);
    url.searchParams.set("state", state);
    url.searchParams.set("distance", "25");

    const response = await fetch(url.toString(), { next: { revalidate: 0 } });
    if (!response.ok) {
      logger.warn("epa_airnow_http_error", { status: response.status, city, state });
      return null;
    }

    const rows = (await response.json()) as Array<{
      AQI?: number;
      Category?: { Name?: string };
    }>;

    const first = rows[0];
    return {
      city,
      state: state.toUpperCase(),
      aqi: typeof first?.AQI === "number" ? first.AQI : null,
      category: first?.Category?.Name ?? null,
      source: "epa-airnow",
      fetchedAt: new Date().toISOString(),
    };
  } catch (error) {
    logger.warn("epa_airnow_fetch_failed", {
      city,
      state,
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}
