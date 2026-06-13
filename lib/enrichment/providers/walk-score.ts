import { env } from "@/lib/env";
import { logger } from "@/lib/logging/logger";

export interface WalkScoreResult {
  walkScore: number | null;
  transitScore: number | null;
  bikeScore: number | null;
  source: "walkscore";
}

export async function fetchWalkScore(
  address: string
): Promise<WalkScoreResult | null> {
  const apiKey = env.WALK_SCORE_API_KEY;
  if (!apiKey) return null;

  const params = new URLSearchParams({
    format: "json",
    address,
    transit: "1",
    bike: "1",
    wsapikey: apiKey,
  });

  try {
    const response = await fetch(
      `https://api.walkscore.com/score?${params.toString()}`
    );

    if (!response.ok) {
      logger.warn("walkscore_http_error", { status: response.status });
      return null;
    }

    const data = (await response.json()) as {
      status?: number;
      walkscore?: number;
      transit?: { score?: number };
      bike?: { score?: number };
    };

    if (data.status !== 1) return null;

    return {
      walkScore: typeof data.walkscore === "number" ? data.walkscore : null,
      transitScore: typeof data.transit?.score === "number" ? data.transit.score : null,
      bikeScore: typeof data.bike?.score === "number" ? data.bike.score : null,
      source: "walkscore",
    };
  } catch (error) {
    logger.warn("walkscore_api_error", {
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}
