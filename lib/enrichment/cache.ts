import { createAdminClient } from "@/lib/supabase/admin";

export interface CachedEnrichmentRow {
  cacheKey: string;
  provider: string;
  category: string;
  sourceVersion: string | null;
  confidence: number | null;
  payload: Record<string, unknown>;
  fetchedAt: string;
  expiresAt: string | null;
}

export async function readEnrichmentCache(
  cacheKey: string,
  category: string
): Promise<CachedEnrichmentRow | null> {
  const supabase = createAdminClient();
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from("enrichment_cache")
    .select(
      "cache_key, provider, category, source_version, confidence, payload, fetched_at, expires_at"
    )
    .eq("cache_key", cacheKey)
    .eq("category", category)
    .or(`expires_at.is.null,expires_at.gt.${now}`)
    .order("confidence", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return {
    cacheKey: data.cache_key,
    provider: data.provider,
    category: data.category,
    sourceVersion: data.source_version,
    confidence: data.confidence,
    payload: data.payload as Record<string, unknown>,
    fetchedAt: data.fetched_at,
    expiresAt: data.expires_at,
  };
}

export async function writeEnrichmentCache(input: {
  cacheKey: string;
  provider: string;
  category: string;
  sourceVersion: string;
  confidence: number;
  payload: Record<string, unknown>;
  expiresAt: Date;
}): Promise<void> {
  const supabase = createAdminClient();

  const { error } = await supabase.from("enrichment_cache").upsert(
    {
      cache_key: input.cacheKey,
      provider: input.provider,
      category: input.category,
      source_version: input.sourceVersion,
      confidence: input.confidence,
      payload: input.payload,
      fetched_at: new Date().toISOString(),
      expires_at: input.expiresAt.toISOString(),
    },
    { onConflict: "cache_key,provider,category,source_version" }
  );

  if (error) {
    throw new Error(`Failed to write enrichment cache: ${error.message}`);
  }
}
