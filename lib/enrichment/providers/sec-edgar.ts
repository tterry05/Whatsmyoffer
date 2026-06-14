import { resolveAliasSlug } from "@/lib/enrichment/company-slug";
import { logger } from "@/lib/logging/logger";

export interface SecEdgarSummary {
  companySlug: string;
  cik: string | null;
  title: string | null;
  ticker: string | null;
  source: "sec-edgar";
}

let tickersCache: Array<{ cik: number; title: string; ticker: string }> | null = null;

async function loadCompanyTickers(): Promise<
  Array<{ cik: number; title: string; ticker: string }>
> {
  if (tickersCache) return tickersCache;

  const response = await fetch("https://www.sec.gov/files/company_tickers.json", {
    headers: {
      "User-Agent": "WhatsMyOffer/1.0 (contact@whatsmyoffer.com)",
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`SEC tickers fetch failed (${response.status})`);
  }

  const raw = (await response.json()) as Record<
    string,
    { cik_str: number; title: string; ticker: string }
  >;

  tickersCache = Object.values(raw).map((row) => ({
    cik: row.cik_str,
    title: row.title,
    ticker: row.ticker,
  }));

  return tickersCache;
}

export async function fetchSecEdgarSummary(
  companyName: string
): Promise<SecEdgarSummary | null> {
  const slug = resolveAliasSlug(companyName);

  try {
    const tickers = await loadCompanyTickers();
    const normalized = companyName.trim().toLowerCase();
    const match =
      tickers.find((t) => t.ticker.toLowerCase() === slug) ??
      tickers.find((t) => t.title.toLowerCase().includes(normalized)) ??
      tickers.find((t) => normalized.includes(t.title.toLowerCase().slice(0, 8)));

    if (!match) {
      return {
        companySlug: slug,
        cik: null,
        title: null,
        ticker: null,
        source: "sec-edgar",
      };
    }

    return {
      companySlug: slug,
      cik: String(match.cik).padStart(10, "0"),
      title: match.title,
      ticker: match.ticker,
      source: "sec-edgar",
    };
  } catch (error) {
    logger.warn("sec_edgar_fetch_failed", {
      companyName,
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}
