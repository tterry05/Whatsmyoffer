import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Mock external APIs and cache calls
vi.mock("@/lib/enrichment/api-ninjas", () => ({
  fetchStateIncomeTax: vi.fn().mockResolvedValue({
    state: "TX",
    income: 120000,
    stateIncomeTaxRate: 0,
    totalEffectiveRate: 0.25,
    totalTax: 30000,
  }),
  fetchCityCostOfLiving: vi.fn().mockResolvedValue({
    city: "Austin",
    state: "TX",
    colIndex: 100,
    housingIndex: 100,
  }),
}));

vi.mock("@/lib/enrichment/providers/bls-oews", () => ({
  fetchStateOewsWageProxy: vi.fn().mockResolvedValue({ meanAnnualWage: 120000 }),
}));

vi.mock("@/lib/enrichment/providers/census-acs", () => ({
  fetchStateMedianIncome: vi.fn().mockResolvedValue({ medianHouseholdIncome: 80000 }),
}));

vi.mock("@/lib/enrichment/sources/epa-airnow", () => ({
  fetchCityAirQuality: vi.fn().mockResolvedValue({ aqi: 50, category: "Good", source: "EPA" }),
}));

vi.mock("@/lib/enrichment/sources/fbi-crime", () => ({
  fetchStateCrimeSummary: vi.fn().mockResolvedValue({ violentCrimeRate: 300, source: "FBI" }),
}));

vi.mock("@/lib/enrichment/scrapers/apify", () => ({
  scrapeCompanyIntelligence: vi.fn().mockResolvedValue({
    companyName: "Google",
    glassdoor: { rating: 4.5, reviewCount: 100, recommendPercent: 88, source: "glassdoor" },
    blind: { averageRating: 4.2, reviewCount: 50, source: "blind" },
    layoffs: { eventCount: 1, source: "layoffs" },
    sentiment: "positive",
    sources: ["glassdoor", "blind", "layoffs"],
  }),
}));

vi.mock("@/lib/enrichment/cache", () => ({
  writeEnrichmentCache: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/enrichment/company-slug", () => ({
  resolveAliasSlug: vi.fn().mockReturnValue("google"),
  upsertCompanyEntity: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/supabase/admin", () => {
  const queryMock = {
    select: vi.fn().mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    not: vi.fn().mockImplementation(function(this: any, col: string) {
      if (col === "company_name") {
        return Promise.resolve({
          data: [{ company_name: "Google", updated_at: new Date().toISOString() }],
          error: null,
        });
      }
      return Promise.resolve({
        data: [{ city: "Austin", state: "TX", title: "SWE", base_salary: 120000 }],
        error: null,
      });
    }),
  };
  return {
    createAdminClient: vi.fn().mockReturnValue({
      from: vi.fn().mockReturnValue(queryMock),
    }),
  };
});

describe("enrichment refresh logging contracts", () => {
  let infoSpy: ReturnType<typeof vi.spyOn>;
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    process.env.LOG_LEVEL = "debug";
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.LOG_LEVEL;
  });

  it("refreshTier1EnrichmentCache logs started and completed", async () => {
    const { refreshTier1EnrichmentCache } = await import("@/lib/enrichment/tier1-refresh");
    await refreshTier1EnrichmentCache();

    const infoCalls = infoSpy.mock.calls.map(c => JSON.parse(c[0]));
    expect(infoCalls.some(c => c.msg === "tier1_refresh_batch_started")).toBe(true);
    expect(infoCalls.some(c => c.msg === "tier1_refresh_batch_completed" && typeof c.durationMs === "number" && typeof c.taxRows === "number")).toBe(true);
  });

  it("refreshCompanyScrapes logs started and completed", async () => {
    const { refreshCompanyScrapes } = await import("@/lib/enrichment/company-scrape-refresh");
    await refreshCompanyScrapes();

    const infoCalls = infoSpy.mock.calls.map(c => JSON.parse(c[0]));
    expect(infoCalls.some(c => c.msg === "company_scrape_refresh_batch_started")).toBe(true);
    expect(infoCalls.some(c => c.msg === "company_scrape_refresh_batch_completed" && typeof c.durationMs === "number" && typeof c.companiesProcessed === "number")).toBe(true);
  });
});
