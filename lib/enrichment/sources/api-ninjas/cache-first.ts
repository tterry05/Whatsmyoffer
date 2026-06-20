import {
  readEnrichmentCache,
  writeEnrichmentCache,
  type CachedEnrichmentRow,
} from "@/lib/enrichment/cache";
import { enrichmentDataYear } from "@/lib/enrichment/cache-keys";
import { logger } from "@/lib/logging/logger";

export interface CacheFirstFetchInput<T> {
  cacheKey: string;
  category: string;
  provider: string;
  ttlDays: number;
  confidence: number;
  sourceVersion?: string;
  fetchLive: () => Promise<T>;
  toPayload: (live: T) => Record<string, unknown>;
}

export interface CacheFirstResult<T> {
  data: T;
  provider: string;
  fromCache: boolean;
  cachedRow?: CachedEnrichmentRow;
}

function ttlDays(days: number): Date {
  const expires = new Date();
  expires.setDate(expires.getDate() + days);
  return expires;
}

export async function fetchApiNinjasWithCache<T>(
  input: CacheFirstFetchInput<T>
): Promise<CacheFirstResult<T>> {
  const cached = await readEnrichmentCache(input.cacheKey, input.category);
  if (cached) {
    logger.debug("api_ninjas_cache_hit", {
      cacheKey: input.cacheKey,
      category: input.category,
      provider: cached.provider,
    });
    return {
      data: cached.payload as T,
      provider: cached.provider,
      fromCache: true,
      cachedRow: cached,
    };
  }

  logger.debug("api_ninjas_cache_miss", {
    cacheKey: input.cacheKey,
    category: input.category,
  });

  const live = await input.fetchLive();
  const payload = input.toPayload(live);

  await writeEnrichmentCache({
    cacheKey: input.cacheKey,
    provider: input.provider,
    category: input.category,
    sourceVersion: input.sourceVersion ?? String(enrichmentDataYear()),
    confidence: input.confidence,
    payload,
    expiresAt: ttlDays(input.ttlDays),
  });

  return {
    data: live,
    provider: input.provider,
    fromCache: false,
  };
}
