import {
  apiNinjasEarningsCacheKey,
  apiNinjasInsiderCacheKey,
} from "@/lib/enrichment/cache-keys";
import { apiNinjasGet } from "@/lib/enrichment/sources/api-ninjas/client";
import { fetchApiNinjasWithCache } from "@/lib/enrichment/sources/api-ninjas/cache-first";
import { API_NINJAS_TTL_DAYS } from "@/lib/enrichment/sources/api-ninjas/ttl";

export interface EarningsSummary {
  ticker: string;
  revenue: number | null;
  netIncome: number | null;
  operatingIncome: number | null;
  epsBasic: number | null;
  freeCashFlow: number | null;
  filingType: string | null;
  filingDate: string | null;
}

export interface InsiderSummary {
  ticker: string;
  recentSaleCount: number;
  recentPurchaseCount: number;
  largestSaleValue: number | null;
  transactions: Array<{
    insiderName: string;
    transactionType: string;
    transactionValue: number | null;
    filingDate: string | null;
  }>;
}

interface EarningsApiResponse {
  ticker?: string;
  income_statement?: {
    total_revenue?: number;
    net_income?: number;
    operating_income?: number;
    earnings_per_share_basic?: number;
  };
  cash_flow?: {
    free_cash_flow?: number;
  };
  filing_info?: {
    filing_type?: string;
    filing_date?: string;
  };
}

interface InsiderTransactionRow {
  insider_name?: string;
  transaction_type?: string;
  transaction_value?: number;
  filing_date?: string;
}

export async function fetchEarningsWithCache(ticker: string): Promise<EarningsSummary | null> {
  const upper = ticker.toUpperCase();
  const result = await fetchApiNinjasWithCache<EarningsSummary | null>({
    cacheKey: apiNinjasEarningsCacheKey(upper),
    category: "company_health",
    provider: "api-ninjas-earnings",
    ttlDays: API_NINJAS_TTL_DAYS.earnings,
    confidence: 0.88,
    fetchLive: async () => {
      const raw = await apiNinjasGet<EarningsApiResponse>("/earnings", {
        ticker: upper,
      });
      if (!raw?.income_statement) {
        return null;
      }
      return {
        ticker: upper,
        revenue: raw.income_statement.total_revenue ?? null,
        netIncome: raw.income_statement.net_income ?? null,
        operatingIncome: raw.income_statement.operating_income ?? null,
        epsBasic: raw.income_statement.earnings_per_share_basic ?? null,
        freeCashFlow: raw.cash_flow?.free_cash_flow ?? null,
        filingType: raw.filing_info?.filing_type ?? null,
        filingDate: raw.filing_info?.filing_date ?? null,
      };
    },
    toPayload: (live) => (live ?? { status: "unavailable" }) as Record<string, unknown>,
  });
  return result.data;
}

export async function fetchInsiderActivityWithCache(ticker: string): Promise<InsiderSummary> {
  const upper = ticker.toUpperCase();
  const result = await fetchApiNinjasWithCache<InsiderSummary>({
    cacheKey: apiNinjasInsiderCacheKey(upper),
    category: "company_health",
    provider: "api-ninjas-insider",
    ttlDays: API_NINJAS_TTL_DAYS.insider,
    confidence: 0.8,
    fetchLive: async () => {
      const rows = await apiNinjasGet<InsiderTransactionRow[]>("/insidertransactions", {
        ticker: upper,
        limit: "20",
      });
      const transactions = (Array.isArray(rows) ? rows : []).map((row) => ({
        insiderName: row.insider_name ?? "unknown",
        transactionType: row.transaction_type ?? "unknown",
        transactionValue: row.transaction_value ?? null,
        filingDate: row.filing_date ?? null,
      }));

      const sales = transactions.filter((t) =>
        t.transactionType.toLowerCase().includes("sale")
      );
      const purchases = transactions.filter((t) =>
        t.transactionType.toLowerCase().includes("purchase")
      );
      const largestSaleValue = sales.reduce<number | null>((max, t) => {
        if (t.transactionValue == null) return max;
        return max == null ? t.transactionValue : Math.max(max, t.transactionValue);
      }, null);

      return {
        ticker: upper,
        recentSaleCount: sales.length,
        recentPurchaseCount: purchases.length,
        largestSaleValue,
        transactions: transactions.slice(0, 5),
      };
    },
    toPayload: (live) => live as unknown as Record<string, unknown>,
  });
  return result.data;
}

export async function searchSecFilings(input: {
  ticker: string;
  filing: string;
}): Promise<Array<{ filingDate: string; filingUrl: string; formType: string }>> {
  const rows = await apiNinjasGet<
    Array<{ filing_date?: string; filing_url?: string; form_type?: string }>
  >("/sec", {
    ticker: input.ticker.toUpperCase(),
    filing: input.filing,
  });
  return (Array.isArray(rows) ? rows : []).map((row) => ({
    filingDate: row.filing_date ?? "",
    filingUrl: row.filing_url ?? "",
    formType: row.form_type ?? "",
  }));
}
