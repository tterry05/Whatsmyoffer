import { writeEnrichmentCache } from "@/lib/enrichment/cache";
import { companyHealthCacheKey, enrichmentDataYear } from "@/lib/enrichment/cache-keys";
import {
  resolveAliasSlug,
  upsertCompanyEntity,
} from "@/lib/enrichment/company-slug";
import { scrapeCompanyHealth } from "@/lib/enrichment/scrapers/apify";
import { createAdminClient } from "@/lib/supabase/admin";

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
      const live = await scrapeCompanyHealth(companyName);
      const payload = {
        companySlug: slug,
        companyName: live.companyName,
        glassdoorRating: live.glassdoorRating,
        reviewCount: live.reviewCount,
        sentiment: live.sentiment,
      };

      await writeEnrichmentCache({
        cacheKey: companyHealthCacheKey(slug),
        provider: live.source,
        category: "company_health",
        sourceVersion: String(enrichmentDataYear()),
        confidence: live.reviewCount > 0 ? 0.75 : 0.35,
        payload,
        expiresAt: ttlDays(TTL_DAYS),
      });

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

  return { companiesProcessed, companiesSkipped };
}
