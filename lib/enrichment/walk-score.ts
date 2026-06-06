import { env } from "@/lib/env";

export interface WalkScoreResult {
  walkScore: number | null;
  transitScore: number | null;
  bikeScore: number | null;
  description: string | null;
}

interface WalkScoreApiResponse {
  status?: number;
  walkscore?: number;
  description?: string;
  transit?: { score?: number; description?: string };
  bike?: { score?: number; description?: string };
}

export async function fetchWalkScore(input: {
  address: string;
}): Promise<WalkScoreResult | null> {
  const apiKey = env.WALKSCORE_API_KEY;
  if (!apiKey) {
    return null;
  }

  const params = new URLSearchParams({
    format: "json",
    address: input.address,
    transit: "1",
    bike: "1",
    wsapikey: apiKey,
  });

  const response = await fetch(
    `https://api.walkscore.com/score?${params.toString()}`
  );

  if (!response.ok) {
    return null;
  }

  const raw = (await response.json()) as WalkScoreApiResponse;
  if (raw.status !== 1) {
    return null;
  }

  return {
    walkScore: raw.walkscore ?? null,
    transitScore: raw.transit?.score ?? null,
    bikeScore: raw.bike?.score ?? null,
    description: raw.description ?? null,
  };
}
