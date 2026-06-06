import { ApifyClient } from "apify-client";
import { env } from "@/lib/env";

const GLASSDOOR_ACTOR = "silentflow/glassdoor-scraper-ppe";

let client: ApifyClient | null = null;

function getApifyClient(): ApifyClient {
  if (!client) {
    client = new ApifyClient({ token: env.APIFY_TOKEN });
  }
  return client;
}

export interface CompanyHealthScrapeResult {
  companyName: string;
  glassdoorRating: number | null;
  reviewCount: number;
  sentiment: "positive" | "mixed" | "negative" | "unknown";
  source: string;
}

export async function scrapeCompanyHealth(
  companyName: string
): Promise<CompanyHealthScrapeResult> {
  const apify = getApifyClient();
  const run = await apify.actor(GLASSDOOR_ACTOR).call({
    companyName,
    maxReviews: 25,
  });

  const { items } = await apify.dataset(run.defaultDatasetId).listItems({ limit: 50 });
  if (!items.length) {
    return {
      companyName,
      glassdoorRating: null,
      reviewCount: 0,
      sentiment: "unknown",
      source: "apify-glassdoor",
    };
  }

  const ratings = items
    .map((item) => {
      const record = item as Record<string, unknown>;
      const rating = record.rating ?? record.overallRating ?? record.stars;
      return typeof rating === "number" ? rating : null;
    })
    .filter((rating): rating is number => rating !== null);

  const averageRating =
    ratings.length > 0
      ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
      : null;

  let sentiment: CompanyHealthScrapeResult["sentiment"] = "unknown";
  if (averageRating !== null) {
    if (averageRating >= 4) sentiment = "positive";
    else if (averageRating >= 3) sentiment = "mixed";
    else sentiment = "negative";
  }

  return {
    companyName,
    glassdoorRating: averageRating,
    reviewCount: items.length,
    sentiment,
    source: "apify-glassdoor",
  };
}
