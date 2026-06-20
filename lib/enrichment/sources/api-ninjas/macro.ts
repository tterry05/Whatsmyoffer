import { apiNinjasMacroCacheKey } from "@/lib/enrichment/cache-keys";
import { apiNinjasGet } from "@/lib/enrichment/sources/api-ninjas/client";
import { fetchApiNinjasWithCache } from "@/lib/enrichment/sources/api-ninjas/cache-first";
import { API_NINJAS_TTL_DAYS } from "@/lib/enrichment/sources/api-ninjas/ttl";

export interface MacroEnrichmentPayload {
  inflationYearlyPct: number | null;
  inflationMonthlyPct: number | null;
  inflationPeriod: string | null;
  interestRates: Record<string, number | null>;
}

interface InflationRow {
  yearly_rate_pct?: number;
  monthly_rate_pct?: number;
  period?: string;
}

interface InterestRateRow {
  name?: string;
  rate?: number;
}

export async function fetchMacroBundleWithCache(): Promise<MacroEnrichmentPayload> {
  const result = await fetchApiNinjasWithCache<MacroEnrichmentPayload>({
    cacheKey: apiNinjasMacroCacheKey("US"),
    category: "news_macro",
    provider: "api-ninjas-macro",
    ttlDays: API_NINJAS_TTL_DAYS.macroBundle,
    confidence: 0.85,
    fetchLive: async () => {
      const [inflationRows, interestRows] = await Promise.all([
        apiNinjasGet<InflationRow[]>("/inflation", { country: "US" }).catch(() => []),
        apiNinjasGet<InterestRateRow[]>("/interestrate", {}).catch(() => []),
      ]);

      const inflation = Array.isArray(inflationRows) ? inflationRows[0] : undefined;
      const interestRates: Record<string, number | null> = {};
      for (const row of Array.isArray(interestRows) ? interestRows : []) {
        if (row.name) {
          interestRates[row.name] = row.rate ?? null;
        }
      }

      return {
        inflationYearlyPct: inflation?.yearly_rate_pct ?? null,
        inflationMonthlyPct: inflation?.monthly_rate_pct ?? null,
        inflationPeriod: inflation?.period ?? null,
        interestRates,
      };
    },
    toPayload: (live) => live as unknown as Record<string, unknown>,
  });
  return result.data;
}
