import { env } from "@/lib/env";
import { logger } from "@/lib/logging/logger";

export interface CommuteEstimate {
  oneWayMinutes: number;
  roundTripMinutes: number;
  distanceMeters: number;
  annualCostEstimate: number;
  source: "google-distance-matrix";
}

const IRS_MILEAGE_RATE = 0.67;
const WORK_DAYS_PER_YEAR = 250;

export async function fetchDrivingCommute(
  homeAddress: string,
  officeAddress: string
): Promise<CommuteEstimate | null> {
  const key = env.GOOGLE_MAPS_API_KEY;
  const params = new URLSearchParams({
    origins: homeAddress,
    destinations: officeAddress,
    mode: "driving",
    units: "imperial",
    key,
  });

  try {
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/distancematrix/json?${params.toString()}`
    );
    if (!response.ok) {
      logger.warn("google_maps_http_error", { status: response.status });
      return null;
    }

    const data = (await response.json()) as {
      status?: string;
      rows?: Array<{
        elements?: Array<{
          status?: string;
          duration?: { value: number };
          distance?: { value: number };
        }>;
      }>;
    };

    if (data.status !== "OK") {
      logger.warn("google_maps_api_error", { status: data.status });
      return null;
    }

    const element = data.rows?.[0]?.elements?.[0];
    if (!element || element.status !== "OK" || !element.duration?.value) {
      return null;
    }

    const oneWayMinutes = Math.round(element.duration.value / 60);
    const roundTripMinutes = oneWayMinutes * 2;
    const distanceMeters = element.distance?.value ?? 0;
    const milesPerRoundTrip = distanceMeters / 1609.34;
    const annualMiles = milesPerRoundTrip * WORK_DAYS_PER_YEAR;
    const annualCostEstimate = Math.round(annualMiles * IRS_MILEAGE_RATE);

    return {
      oneWayMinutes,
      roundTripMinutes,
      distanceMeters,
      annualCostEstimate,
      source: "google-distance-matrix",
    };
  } catch (error) {
    logger.warn("google_maps_fetch_failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}
