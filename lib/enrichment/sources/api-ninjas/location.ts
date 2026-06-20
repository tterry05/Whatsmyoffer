import { zipCacheKey } from "@/lib/enrichment/cache-keys";
import { apiNinjasGet } from "@/lib/enrichment/sources/api-ninjas/client";
import { fetchApiNinjasWithCache } from "@/lib/enrichment/sources/api-ninjas/cache-first";
import { API_NINJAS_TTL_DAYS } from "@/lib/enrichment/sources/api-ninjas/ttl";

interface ZipRow {
  zip_code?: string;
  city?: string;
  state?: string;
  county?: string;
  lat?: string;
  lon?: string;
}

export async function lookupZipDetails(zip: string): Promise<ZipRow | null> {
  const result = await fetchApiNinjasWithCache<ZipRow | null>({
    cacheKey: zipCacheKey(zip),
    category: "cost_of_living",
    provider: "api-ninjas-zip",
    ttlDays: API_NINJAS_TTL_DAYS.zip,
    confidence: 0.95,
    fetchLive: async () => {
      const rows = await apiNinjasGet<ZipRow[]>("/zipcode", { zip });
      return Array.isArray(rows) ? (rows[0] ?? null) : null;
    },
    toPayload: (live) => (live ?? {}) as Record<string, unknown>,
  });
  return result.data;
}
