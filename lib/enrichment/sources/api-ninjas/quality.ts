import { apiNinjasAirQualityCacheKey } from "@/lib/enrichment/cache-keys";
import { apiNinjasGet } from "@/lib/enrichment/sources/api-ninjas/client";
import { fetchApiNinjasWithCache } from "@/lib/enrichment/sources/api-ninjas/cache-first";
import { API_NINJAS_TTL_DAYS } from "@/lib/enrichment/sources/api-ninjas/ttl";

export interface AirQualityPayload {
  overallAqi: number | null;
  pm25Aqi: number | null;
  o3Aqi: number | null;
}

export async function fetchAirQualityWithCache(input: {
  city: string;
  state: string;
}): Promise<AirQualityPayload | null> {
  const result = await fetchApiNinjasWithCache<AirQualityPayload | null>({
    cacheKey: apiNinjasAirQualityCacheKey(input.city, input.state),
    category: "quality_of_life",
    provider: "api-ninjas-air-quality",
    ttlDays: API_NINJAS_TTL_DAYS.airQuality,
    confidence: 0.8,
    fetchLive: async () => {
      const raw = await apiNinjasGet<{
        overall_aqi?: number;
        "PM2.5"?: { aqi?: number };
        O3?: { aqi?: number };
      }>("/airquality", {
        city: input.city,
        state: input.state.toUpperCase(),
        country: "US",
      });
      if (raw?.overall_aqi == null) {
        return null;
      }
      return {
        overallAqi: raw.overall_aqi ?? null,
        pm25Aqi: raw["PM2.5"]?.aqi ?? null,
        o3Aqi: raw.O3?.aqi ?? null,
      };
    },
    toPayload: (live) => (live ?? {}) as Record<string, unknown>,
  });
  return result.data;
}
