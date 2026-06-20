import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("@/lib/enrichment/cache", () => ({
  readEnrichmentCache: vi.fn().mockResolvedValue(null),
  writeEnrichmentCache: vi.fn().mockResolvedValue(undefined),
}));

describe("low level provider logging contracts", () => {
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    process.env.LOG_LEVEL = "debug";
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.LOG_LEVEL;
  });

  it("api-ninjas fetchStateIncomeTax logs warn on non-ok HTTP response", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
      status: 500,
    } as Response);

    const { fetchStateIncomeTax } = await import("@/lib/enrichment/api-ninjas");
    await expect(fetchStateIncomeTax({ state: "TX", income: 100000 })).rejects.toThrow();

    const warnCalls = warnSpy.mock.calls.map(c => JSON.parse(c[0]));
    expect(warnCalls.some(c => c.msg === "api_ninjas_http_error" && c.status === 500 && c.path === "/incometaxcalculator")).toBe(true);
  });

  it("finnhub fetchCompanyNews logs warn on non-ok HTTP response", async () => {
    // Mock global fetch
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
      status: 500,
    } as Response);

    const { fetchCompanyNews } = await import("@/lib/enrichment/finnhub");
    const result = await fetchCompanyNews({ companyName: "Google" });
    expect(result).toBeNull();

    const warnCalls = warnSpy.mock.calls.map(c => JSON.parse(c[0]));
    expect(warnCalls.some(c => c.msg === "finnhub_http_error" && c.status === 500)).toBe(true);
  });
});
