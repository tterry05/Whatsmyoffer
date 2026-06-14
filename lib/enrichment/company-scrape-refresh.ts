import { writeEnrichmentCache } from "@/lib/enrichment/cache";
import {
  blindSummaryCacheKey,
  companyHealthCacheKey,
  enrichmentDataYear,
  glassdoorSummaryCacheKey,
  layoffsEventsCacheKey,
} from "@/lib/enrichment/cache-keys";
import {
  resolveAliasSlug,
  upsertCompanyEntity,
} from "@/lib/enrichment/company-slug";
import { scrapeCompanyIntelligence } from "@/lib/enrichment/scrapers/apify";
import { createAdminClient } from "@/lib/supabase/admin";
import { logger } from "@/lib/logging/logger";

const MAX_COMPANIES_PER_RUN = 200;
const TTL_DAYS = 7;

function ttlDays(days: number): Date {
  const expires = new Date();
  expires.setDate(expires.getDate() + days);
  return expires;
}

export async function refreshCompanyScrapes(): Promise<{
  companiesProcessed: number;
  companiesSkipped: number;
}> {
  const started = Date.now();
  logger.info("company_scrape_refresh_batch_started");
  try {
    const supabase = createAdminClient();
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 90);

    const { data: offers, error } = await supabase
      .from("offers")
      .select("company_name, updated_at")
      .gte("updated_at", cutoff.toISOString())
      .not("company_name", "is", null);

    if (error) {
      throw new Error(`Failed to load offers for company scrape refresh: ${error.message}`);
    }

  const bySlug = new Map<string, string>();
  for (const offer of offers ?? []) {
    const companyName = String(offer.company_name);
    const slug = resolveAliasSlug(companyName);
    if (!bySlug.has(slug)) {
      bySlug.set(slug, companyName);
    }
  }

  const targets = [...bySlug.entries()].slice(0, MAX_COMPANIES_PER_RUN);
  let companiesProcessed = 0;
  let companiesSkipped = 0;

  for (const [slug, companyName] of targets) {
    try {
      const live = await scrapeCompanyIntelligence(companyName);
      const reviewCount =
        (live.glassdoor?.reviewCount ?? 0) + (live.blind?.reviewCount ?? 0);

      const payload = {
        companySlug: slug,
        companyName: live.companyName,
        glassdoor: live.glassdoor,
        blind: live.blind,
        layoffs: live.layoffs,
        glassdoorRating: live.glassdoor?.rating ?? null,
        recommendPercent: live.glassdoor?.recommendPercent ?? null,
        blindAverageRating: live.blind?.averageRating ?? null,
        layoffEventCount: live.layoffs?.eventCount ?? 0,
        reviewCount,
        sentiment: live.sentiment,
        sources: live.sources,
      };

      const writes = [
        writeEnrichmentCache({
          cacheKey: companyHealthCacheKey(slug),
          provider: live.sources.join("+") || "apify",
          category: "company_health",
          sourceVersion: String(enrichmentDataYear()),
          confidence: reviewCount > 0 ? 0.8 : 0.35,
          payload,
          expiresAt: ttlDays(TTL_DAYS),
        }),
      ];

      if (live.glassdoor) {
        writes.push(
          writeEnrichmentCache({
            cacheKey: glassdoorSummaryCacheKey(slug),
            provider: live.glassdoor.source,
            category: "company_health",
            sourceVersion: String(enrichmentDataYear()),
            confidence: 0.75,
            payload: live.glassdoor as unknown as Record<string, unknown>,
            expiresAt: ttlDays(TTL_DAYS),
          })
        );
      }

      if (live.blind) {
        writes.push(
          writeEnrichmentCache({
            cacheKey: blindSummaryCacheKey(slug),
            provider: live.blind.source,
            category: "company_health",
            sourceVersion: String(enrichmentDataYear()),
            confidence: 0.75,
            payload: live.blind as unknown as Record<string, unknown>,
            expiresAt: ttlDays(TTL_DAYS),
          })
        );
      }

      if (live.layoffs) {
        writes.push(
          writeEnrichmentCache({
            cacheKey: layoffsEventsCacheKey(slug),
            provider: live.layoffs.source,
            category: "company_health",
            sourceVersion: String(enrichmentDataYear()),
            confidence: 0.7,
            payload: live.layoffs as unknown as Record<string, unknown>,
            expiresAt: ttlDays(TTL_DAYS),
          })
        );
      }

      await Promise.all(writes);

      await upsertCompanyEntity({
        slug,
        displayName: live.companyName,
        resolutionSource: "refresh-company-scrapes",
      });

      companiesProcessed += 1;
    } catch {
      companiesSkipped += 1;
    }
  }

    logger.info("company_scrape_refresh_batch_completed", {
      companiesProcessed,
      companiesSkipped,
      durationMs: Date.now() - started,
    });
    return { companiesProcessed, companiesSkipped };
  } catch (error) {
    logger.error("company_scrape_refresh_batch_failed", {
      error,
      durationMs: Date.now() - started,
    });
    throw error;
  }
}
