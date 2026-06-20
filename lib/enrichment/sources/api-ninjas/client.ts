import { env } from "@/lib/env";
import { logger } from "@/lib/logging/logger";

export const API_NINJAS_BASE = "https://api.api-ninjas.com/v1";
export const API_NINJAS_V2_BASE = "https://api.api-ninjas.com/v2";

export async function apiNinjasGet<T>(
  path: string,
  params: Record<string, string>,
  options?: { baseUrl?: string }
): Promise<T> {
  const base = options?.baseUrl ?? API_NINJAS_BASE;
  const url = new URL(`${base}${path}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== "") {
      url.searchParams.set(key, value);
    }
  }

  const response = await fetch(url, {
    headers: { "X-Api-Key": env.API_NINJAS_KEY },
  });

  if (!response.ok) {
    logger.warn("api_ninjas_http_error", { path, status: response.status });
    throw new Error(`API Ninjas request failed (${response.status}) for ${path}`);
  }

  return response.json() as Promise<T>;
}

export function isPremiumLocked(value: unknown): boolean {
  return typeof value === "string" && value.toLowerCase().includes("premium");
}

export function parseApiNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && !isPremiumLocked(value)) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}
