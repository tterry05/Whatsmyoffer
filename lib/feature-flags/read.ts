import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseAnonKey, getSupabaseUrl } from "@/lib/supabase/url";
import { GO_LIVE_FLAG } from "@/lib/feature-flags/constants";

/** Pre-launch gating only applies in production. Local dev always behaves as live. */
export function isGoLiveGatingActive(): boolean {
  return process.env.NODE_ENV === "production";
}

const FLAG_CACHE_TTL_MS = 30_000;

type FlagCacheEntry = {
  value: boolean;
  expiresAt: number;
};

const flagCache = new Map<string, FlagCacheEntry>();

function readCachedFlag(name: string): boolean | null {
  const entry = flagCache.get(name);
  if (!entry || entry.expiresAt <= Date.now()) {
    return null;
  }
  return entry.value;
}

function writeCachedFlag(name: string, value: boolean) {
  flagCache.set(name, {
    value,
    expiresAt: Date.now() + FLAG_CACHE_TTL_MS,
  });
}

async function fetchFlagEnabledEdge(name: string): Promise<boolean> {
  const cached = readCachedFlag(name);
  if (cached !== null) {
    return cached;
  }

  const url = getSupabaseUrl();
  const anonKey = getSupabaseAnonKey();
  const endpoint = new URL("/rest/v1/feature_flags", url);
  endpoint.searchParams.set("select", "enabled");
  endpoint.searchParams.set("name", `eq.${name}`);

  try {
    const response = await fetch(endpoint, {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
      },
      next: { revalidate: 30 },
    });

    if (!response.ok) {
      return false;
    }

    const rows = (await response.json()) as Array<{ enabled?: boolean }>;
    const value = rows[0]?.enabled === true;
    writeCachedFlag(name, value);
    return value;
  } catch {
    return false;
  }
}

export async function getFeatureFlagEnabled(name: string): Promise<boolean> {
  const cached = readCachedFlag(name);
  if (cached !== null) {
    return cached;
  }

  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("feature_flags")
      .select("enabled")
      .eq("name", name)
      .maybeSingle();

    if (error || !data) {
      return false;
    }

    const value = data.enabled === true;
    writeCachedFlag(name, value);
    return value;
  } catch {
    return false;
  }
}

export const isGoLiveEnabled = cache(async (): Promise<boolean> => {
  if (!isGoLiveGatingActive()) {
    return true;
  }
  return getFeatureFlagEnabled(GO_LIVE_FLAG);
});

/** Edge-safe reader for proxy.ts (no cookies / React cache). */
export async function isGoLiveEnabledEdge(): Promise<boolean> {
  if (!isGoLiveGatingActive()) {
    return true;
  }
  return fetchFlagEnabledEdge(GO_LIVE_FLAG);
}
