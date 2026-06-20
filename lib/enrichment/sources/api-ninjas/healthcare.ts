import { apiNinjasHospitalsCacheKey } from "@/lib/enrichment/cache-keys";
import { apiNinjasGet } from "@/lib/enrichment/sources/api-ninjas/client";
import { fetchApiNinjasWithCache } from "@/lib/enrichment/sources/api-ninjas/cache-first";
import { API_NINJAS_TTL_DAYS } from "@/lib/enrichment/sources/api-ninjas/ttl";

export interface HospitalsPayload {
  hospitalCount: number;
  totalBeds: number;
  sampleHospitals: Array<{ name: string; bedcount: number | null }>;
}

interface HospitalRow {
  name?: string;
  bedcount?: number;
}

export async function fetchHospitalsWithCache(input: {
  city: string;
  state: string;
}): Promise<HospitalsPayload | null> {
  const result = await fetchApiNinjasWithCache<HospitalsPayload | null>({
    cacheKey: apiNinjasHospitalsCacheKey(input.city, input.state),
    category: "healthcare_access",
    provider: "api-ninjas-hospitals",
    ttlDays: API_NINJAS_TTL_DAYS.hospitals,
    confidence: 0.75,
    fetchLive: async () => {
      const rows = await apiNinjasGet<HospitalRow[]>("/hospitals", {
        city: input.city,
        state: input.state.toUpperCase(),
        limit: "5",
      });
      const hospitals = Array.isArray(rows) ? rows : [];
      if (hospitals.length === 0) {
        return null;
      }
      const totalBeds = hospitals.reduce((sum, h) => sum + (h.bedcount ?? 0), 0);
      return {
        hospitalCount: hospitals.length,
        totalBeds,
        sampleHospitals: hospitals.map((h) => ({
          name: h.name ?? "unknown",
          bedcount: h.bedcount ?? null,
        })),
      };
    },
    toPayload: (live) => (live ?? {}) as Record<string, unknown>,
  });
  return result.data;
}
