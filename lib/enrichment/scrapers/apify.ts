import { ApifyClient } from "apify-client";
import { env } from "@/lib/env";
import { logger } from "@/lib/logging/logger";

const GLASSDOOR_ACTOR = "silentflow/glassdoor-scraper-ppe";
const BLIND_ACTOR = "maximedupre/teamblind-reviews-scraper";
const LEVELS_ACTOR = "consummate_mandala/levels-fyi-salary-scraper";
const LAYOFFS_ACTOR = "apify/layoffs-fyi-scraper";

let client: ApifyClient | null = null;

function getApifyClient(): ApifyClient {
  if (!client) {
    client = new ApifyClient({ token: env.APIFY_TOKEN });
  }
  return client;
}

export type Sentiment = "positive" | "mixed" | "negative" | "unknown";

export interface GlassdoorScrapeResult {
  companyName: string;
  rating: number | null;
  recommendPercent: number | null;
  reviewCount: number;
  sentiment: Sentiment;
  source: "apify-glassdoor";
}

export interface BlindScrapeResult {
  companyName: string;
  averageRating: number | null;
  reviewCount: number;
  sentiment: Sentiment;
  topThemes: string[];
  source: "apify-blind";
}

export interface LevelsSalaryScrapeResult {
  companyName: string;
  role: string;
  location: string;
  sampleCount: number;
  medianTotalComp: number | null;
  p25TotalComp: number | null;
  p75TotalComp: number | null;
  source: "apify-levels";
}

export interface LayoffsScrapeResult {
  companyName: string;
  eventCount: number;
  latestEventDate: string | null;
  recentHeadcount: number | null;
  sentiment: Sentiment;
  source: "apify-layoffs";
}

export interface CompanyIntelligenceResult {
  companyName: string;
  glassdoor: GlassdoorScrapeResult | null;
  blind: BlindScrapeResult | null;
  layoffs: LayoffsScrapeResult | null;
  sentiment: Sentiment;
  sources: string[];
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value.replace(/[^0-9.-]/g, ""));
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function sentimentFromRating(rating: number | null): Sentiment {
  if (rating === null) return "unknown";
  if (rating >= 4) return "positive";
  if (rating >= 3) return "mixed";
  return "negative";
}

async function runActor<T>(
  actorId: string,
  input: Record<string, unknown>,
  limit = 50
): Promise<T[]> {
  const start = performance.now();
  logger.info("apify_scraper_run_started", { actorId });
  try {
    const apify = getApifyClient();
    const run = await apify.actor(actorId).call(input);
    const { items } = await apify.dataset(run.defaultDatasetId).listItems({ limit });
    const durationMs = performance.now() - start;
    logger.info("apify_scraper_run_completed", { actorId, durationMs });
    return items as T[];
  } catch (error) {
    const durationMs = performance.now() - start;
    logger.error("apify_scraper_run_failed", {
      actorId,
      durationMs,
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
}

export async function scrapeGlassdoor(companyName: string): Promise<GlassdoorScrapeResult> {
  const items = await runActor<Record<string, unknown>>(GLASSDOOR_ACTOR, {
    companyName,
    maxReviews: 25,
  });

  if (!items.length) {
    return {
      companyName,
      rating: null,
      recommendPercent: null,
      reviewCount: 0,
      sentiment: "unknown",
      source: "apify-glassdoor",
    };
  }

  const ratings = items
    .map((item) => asNumber(item.rating ?? item.overallRating ?? item.stars))
    .filter((rating): rating is number => rating !== null);

  const recommendValues = items
    .map((item) => asNumber(item.recommendToFriend ?? item.recommendPercent))
    .filter((value): value is number => value !== null);

  const averageRating =
    ratings.length > 0 ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length : null;

  const recommendPercent =
    recommendValues.length > 0
      ? recommendValues.reduce((sum, value) => sum + value, 0) / recommendValues.length
      : null;

  return {
    companyName,
    rating: averageRating,
    recommendPercent,
    reviewCount: items.length,
    sentiment: sentimentFromRating(averageRating),
    source: "apify-glassdoor",
  };
}

export async function scrapeBlindReviews(companyName: string): Promise<BlindScrapeResult> {
  const items = await runActor<Record<string, unknown>>(BLIND_ACTOR, {
    companyName,
    maxReviews: 50,
  });

  if (!items.length) {
    return {
      companyName,
      averageRating: null,
      reviewCount: 0,
      sentiment: "unknown",
      topThemes: [],
      source: "apify-blind",
    };
  }

  const ratings = items
    .map((item) => asNumber(item.rating ?? item.score ?? item.stars))
    .filter((rating): rating is number => rating !== null);

  const averageRating =
    ratings.length > 0 ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length : null;

  const themeCounts = new Map<string, number>();
  for (const item of items) {
    const pros = typeof item.pros === "string" ? item.pros : "";
    const cons = typeof item.cons === "string" ? item.cons : "";
    const text = `${pros} ${cons}`.toLowerCase();
    for (const theme of ["wlb", "comp", "culture", "management", "growth"]) {
      if (text.includes(theme)) {
        themeCounts.set(theme, (themeCounts.get(theme) ?? 0) + 1);
      }
    }
  }

  const topThemes = [...themeCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([theme]) => theme);

  return {
    companyName,
    averageRating,
    reviewCount: items.length,
    sentiment: sentimentFromRating(averageRating),
    topThemes,
    source: "apify-blind",
  };
}

export async function scrapeLevelsSalaries(input: {
  companyName: string;
  role?: string;
  location?: string;
}): Promise<LevelsSalaryScrapeResult> {
  const role = input.role ?? "software engineer";
  const location = input.location ?? "United States";

  const items = await runActor<Record<string, unknown>>(LEVELS_ACTOR, {
    company: input.companyName,
    role,
    location,
    maxResults: 100,
  });

  const totalComps = items
    .map((item) =>
      asNumber(
        item.totalComp ?? item.total_comp ?? item.tc ?? item.compensation ?? item.medianTotalComp
      )
    )
    .filter((value): value is number => value !== null)
    .sort((a, b) => a - b);

  const medianTotalComp =
    totalComps.length > 0 ? totalComps[Math.floor(totalComps.length / 2)] : null;
  const p25TotalComp =
    totalComps.length > 0 ? totalComps[Math.floor(totalComps.length * 0.25)] : null;
  const p75TotalComp =
    totalComps.length > 0 ? totalComps[Math.floor(totalComps.length * 0.75)] : null;

  return {
    companyName: input.companyName,
    role,
    location,
    sampleCount: totalComps.length,
    medianTotalComp,
    p25TotalComp,
    p75TotalComp,
    source: "apify-levels",
  };
}

export async function scrapeLayoffs(companyName: string): Promise<LayoffsScrapeResult> {
  const items = await runActor<Record<string, unknown>>(LAYOFFS_ACTOR, {
    company: companyName,
    maxResults: 25,
  });

  if (!items.length) {
    return {
      companyName,
      eventCount: 0,
      latestEventDate: null,
      recentHeadcount: null,
      sentiment: "positive",
      source: "apify-layoffs",
    };
  }

  const dates = items
    .map((item) => {
      const raw = item.date ?? item.layoffDate ?? item.announcedAt;
      return typeof raw === "string" ? raw : null;
    })
    .filter((date): date is string => date !== null)
    .sort()
    .reverse();

  const headcounts = items
    .map((item) => asNumber(item.employeesLaidOff ?? item.laidOff ?? item.headcount))
    .filter((value): value is number => value !== null);

  const recentHeadcount = headcounts.length > 0 ? headcounts[0] : null;
  const eventCount = items.length;

  let sentiment: Sentiment = "mixed";
  if (eventCount === 0) sentiment = "positive";
  else if (eventCount >= 3 || (recentHeadcount ?? 0) >= 500) sentiment = "negative";

  return {
    companyName,
    eventCount,
    latestEventDate: dates[0] ?? null,
    recentHeadcount,
    sentiment,
    source: "apify-layoffs",
  };
}

function combineSentiment(signals: Sentiment[]): Sentiment {
  const known = signals.filter((signal) => signal !== "unknown");
  if (known.length === 0) return "unknown";
  if (known.some((signal) => signal === "negative")) return "negative";
  if (known.every((signal) => signal === "positive")) return "positive";
  return "mixed";
}

export async function scrapeCompanyIntelligence(
  companyName: string
): Promise<CompanyIntelligenceResult> {
  const results = await Promise.allSettled([
    scrapeGlassdoor(companyName),
    scrapeBlindReviews(companyName),
    scrapeLayoffs(companyName),
  ]);

  const glassdoor = results[0].status === "fulfilled" ? results[0].value : null;
  const blind = results[1].status === "fulfilled" ? results[1].value : null;
  const layoffs = results[2].status === "fulfilled" ? results[2].value : null;

  const sources: string[] = [];
  if (glassdoor) sources.push(glassdoor.source);
  if (blind) sources.push(blind.source);
  if (layoffs) sources.push(layoffs.source);

  const sentiment = combineSentiment([
    glassdoor?.sentiment ?? "unknown",
    blind?.sentiment ?? "unknown",
    layoffs?.sentiment ?? "unknown",
  ]);

  return {
    companyName,
    glassdoor,
    blind,
    layoffs,
    sentiment,
    sources,
  };
}

/** @deprecated Use scrapeCompanyIntelligence — kept for callers migrating incrementally. */
export async function scrapeCompanyHealth(
  companyName: string
): Promise<{
  companyName: string;
  glassdoorRating: number | null;
  reviewCount: number;
  sentiment: Sentiment;
  source: string;
}> {
  const intelligence = await scrapeCompanyIntelligence(companyName);
  return {
    companyName,
    glassdoorRating: intelligence.glassdoor?.rating ?? null,
    reviewCount:
      (intelligence.glassdoor?.reviewCount ?? 0) + (intelligence.blind?.reviewCount ?? 0),
    sentiment: intelligence.sentiment,
    source: intelligence.sources.join("+") || "apify",
  };
}
