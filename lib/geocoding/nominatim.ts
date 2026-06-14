import { logger } from "@/lib/logging/logger";

const NOMINATIM_BASE = "https://nominatim.openstreetmap.org/search";
const USER_AGENT = "WhatsMyOffer/1.0 (job-offer-comparison)";

export interface GeocodeResult {
  lat: number;
  lng: number;
}

/**
 * Forward-geocode a US city + state via OpenStreetMap Nominatim (free, no API key).
 * Respects Nominatim usage policy: max 1 req/sec, identifiable User-Agent.
 */
export async function geocodeCityState(
  city: string,
  state: string
): Promise<GeocodeResult | null> {
  const trimmedCity = city.trim();
  const trimmedState = state.trim();
  if (!trimmedCity || !trimmedState) return null;

  const params = new URLSearchParams({
    city: trimmedCity,
    state: trimmedState,
    country: "USA",
    format: "json",
    limit: "1",
  });

  try {
    const response = await fetch(`${NOMINATIM_BASE}?${params.toString()}`, {
      headers: { "User-Agent": USER_AGENT },
      next: { revalidate: 60 * 60 * 24 * 30 },
    });

    if (!response.ok) {
      logger.warn("nominatim_geocode_failed", {
        city: trimmedCity,
        state: trimmedState,
        status: response.status,
      });
      return null;
    }

    const results = (await response.json()) as Array<{ lat: string; lon: string }>;
    const first = results[0];
    if (!first) return null;

    const lat = Number.parseFloat(first.lat);
    const lng = Number.parseFloat(first.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

    return { lat, lng };
  } catch (error) {
    logger.warn("nominatim_geocode_error", {
      city: trimmedCity,
      state: trimmedState,
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}
