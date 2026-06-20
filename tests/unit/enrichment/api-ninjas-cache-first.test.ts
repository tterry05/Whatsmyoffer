import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@/lib/enrichment/cache", () => ({
  readEnrichmentCache: vi.fn().mockResolvedValue(null),
  writeEnrichmentCache: vi.fn().mockResolvedValue(undefined),
}));

describe("api-ninjas cache-first", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns cached payload without calling live API", async () => {
    const { readEnrichmentCache } = await import("@/lib/enrichment/cache");
    vi.mocked(readEnrichmentCache).mockResolvedValueOnce({
      cacheKey: "tax:TX:120000:single:2026",
      provider: "api-ninjas-tax",
      category: "tax",
      sourceVersion: "2026",
      confidence: 0.9,
      payload: {
        state: "TX",
        income: 120000,
        totalEffectiveRate: 0.22,
        stateIncomeTaxRate: 0,
        totalTax: 26400,
      },
      fetchedAt: new Date().toISOString(),
      expiresAt: null,
    });

    const fetchMock = vi.spyOn(globalThis, "fetch");
    const { fetchIncomeTaxWithCache } = await import(
      "@/lib/enrichment/sources/api-ninjas/tax"
    );

    const result = await fetchIncomeTaxWithCache({ state: "TX", income: 120_000 });
    expect(result.fromCache).toBe(true);
    expect(result.provider).toBe("api-ninjas-tax");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("deriveColIndexFromPropertyTax", () => {
  it("maps median property tax rate to col index near 100 at national median", async () => {
    const { fetchCostOfLivingWithCache } = await import(
      "@/lib/enrichment/sources/api-ninjas/housing"
    );

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("/propertytax")) {
        return {
          ok: true,
          json: async () => [
            { property_tax_50th_percentile: 0.011, property_tax_25th_percentile: 0.009 },
          ],
        } as Response;
      }
      if (url.includes("/salestax")) {
        return {
          ok: true,
          json: async () => [{ total_rate: "0.0825", state_rate: "0.0625" }],
        } as Response;
      }
      if (url.includes("/mortgagerate")) {
        return {
          ok: true,
          json: async () => [{ date: "2026-06-01", frm_30: 6.5, frm_15: 5.9 }],
        } as Response;
      }
      return { ok: false, status: 404 } as Response;
    });

    const { readEnrichmentCache, writeEnrichmentCache } = await import(
      "@/lib/enrichment/cache"
    );
    vi.mocked(readEnrichmentCache).mockResolvedValue(null);

    const { payload } = await fetchCostOfLivingWithCache({
      city: "Austin",
      state: "TX",
    });

    expect(payload.colIndex).toBe(100);
    expect(payload.salesTaxTotalRate).toBeCloseTo(0.0825);
    expect(payload.mortgageRate30Y).toBe(6.5);
    expect(writeEnrichmentCache).toHaveBeenCalled();
  });
});
