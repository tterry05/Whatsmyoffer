import { env } from "@/lib/env";
import companyAliases from "@/lib/enrichment/company-aliases.json";
import { resolveAliasSlug } from "@/lib/enrichment/company-slug";
import { logger } from "@/lib/logging/logger";

export interface FinnhubNewsItem {
  headline: string;
  summary: string;
  datetime: number;
  source: string;
  url: string;
}

export interface FinnhubNewsResult {
  articles: FinnhubNewsItem[];
  sentiment: "positive" | "mixed" | "negative" | "unknown";
}

function resolveSearchQuery(companyName: string, companySlug?: string): string {
  const slug = companySlug ?? resolveAliasSlug(companyName);
  const aliases = companyAliases as Record<string, string[]>;

  for (const [canonical, variants] of Object.entries(aliases)) {
    if (slug === canonical) {
      const displayName = variants[0] ?? canonical;
      return displayName;
    }
  }

  return companyName;
}

export async function fetchCompanyNews(input: {
  companyName: string;
  companySlug?: string;
}): Promise<FinnhubNewsResult | null> {
  const apiKey = env.FINNHUB_API_KEY;
  if (!apiKey) {
    return null;
  }

  const searchQuery = resolveSearchQuery(input.companyName, input.companySlug);

  const from = new Date();
  from.setDate(from.getDate() - 30);
  const to = new Date();

  const params = new URLSearchParams({
    q: searchQuery,
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
    token: apiKey,
  });

  const response = await fetch(
    `https://finnhub.io/api/v1/company-news?${params.toString()}`
  );

  if (!response.ok) {
    logger.warn("finnhub_http_error", { status: response.status });
    return null;
  }

  const raw = (await response.json()) as Array<Record<string, unknown>>;
  if (!Array.isArray(raw) || raw.length === 0) {
    return { articles: [], sentiment: "unknown" };
  }

  const articles: FinnhubNewsItem[] = raw.slice(0, 10).map((item) => ({
    headline: String(item.headline ?? ""),
    summary: String(item.summary ?? ""),
    datetime: Number(item.datetime ?? 0),
    source: String(item.source ?? ""),
    url: String(item.url ?? ""),
  }));

  const negativeKeywords = /layoff|lawsuit|recall|downgrade|loss|cut|decline/i;
  const positiveKeywords = /growth|raise|beat|expansion|hire|profit|upgrade/i;
  let negativeHits = 0;
  let positiveHits = 0;

  for (const article of articles) {
    const text = `${article.headline} ${article.summary}`;
    if (negativeKeywords.test(text)) negativeHits += 1;
    if (positiveKeywords.test(text)) positiveHits += 1;
  }

  let sentiment: FinnhubNewsResult["sentiment"] = "unknown";
  if (negativeHits > positiveHits && negativeHits > 0) sentiment = "negative";
  else if (positiveHits > negativeHits && positiveHits > 0) sentiment = "positive";
  else if (positiveHits > 0 || negativeHits > 0) sentiment = "mixed";

  return { articles, sentiment };
}
