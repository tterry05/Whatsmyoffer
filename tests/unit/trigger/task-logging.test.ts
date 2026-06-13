import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Mock the dependencies first
vi.mock("@/lib/ai/provider", () => ({
  parseOfferEphemeral: vi.fn().mockResolvedValue({ fields: {} }),
  GEMINI_MODEL_FLASH: "gemini-2.0-flash",
}));

vi.mock("@/lib/ai/negotiation-script", () => ({
  generateNegotiationScript: vi.fn().mockResolvedValue("script-text"),
}));

vi.mock("@/lib/ai/ai-export", () => ({
  generateAiExportArtifact: vi.fn().mockResolvedValue("artifact-text"),
}));

vi.mock("@/lib/enrichment/tier1-refresh", () => ({
  refreshTier1EnrichmentCache: vi.fn().mockResolvedValue({ taxRows: 10, colRows: 10 }),
}));

vi.mock("@/lib/enrichment/company-scrape-refresh", () => ({
  refreshCompanyScrapes: vi.fn().mockResolvedValue({ companiesProcessed: 5, companiesSkipped: 2 }),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: vi.fn().mockReturnValue({
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({
                data: { id: "r1", status: "completed", report_snapshot: {} },
                error: null,
              }),
            }),
          }),
        }),
      }),
    }),
  }),
}));

vi.mock("@trigger.dev/sdk", () => ({
  schemaTask: vi.fn().mockImplementation((config) => config),
  task: vi.fn().mockImplementation((config) => config),
  queue: vi.fn().mockImplementation((config) => config),
  schedules: {
    task: vi.fn().mockImplementation((config) => config),
  },
  tags: {
    add: vi.fn().mockResolvedValue(undefined),
  },
}));

describe("trigger task logging contracts", () => {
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

  it("parse-offer-ephemeral logs started and completed", async () => {
    const { parseOfferEphemeralTask } = await import("@/trigger/parse-offer-ephemeral");
    await (parseOfferEphemeralTask as any).run(
      { userId: "00000000-0000-0000-0000-000000000000", text: "dummy-offer-text" },
      { ctx: { run: { id: "run-123" } } }
    );

    const infoCalls = infoSpy.mock.calls.map(c => JSON.parse(c[0]));
    expect(infoCalls.some(c => c.msg === "parse_offer_task_started" && c.triggerRunId === "run-123" && c.textLength === 16)).toBe(true);
    expect(infoCalls.some(c => c.msg === "parse_offer_task_completed" && c.triggerRunId === "run-123")).toBe(true);
  });

  it("generate-negotiation-script logs started and completed", async () => {
    const { generateNegotiationScriptTask } = await import("@/trigger/generate-negotiation-script");
    await (generateNegotiationScriptTask as any).run(
      { userId: "u1", workspaceId: "w1", targetOfferId: "o1", tone: "professional", audience: "recruiter" },
      { ctx: { run: { id: "run-456" } } }
    );

    const infoCalls = infoSpy.mock.calls.map(c => JSON.parse(c[0]));
    expect(infoCalls.some(c => c.msg === "negotiation_task_started" && c.triggerRunId === "run-456")).toBe(true);
    expect(infoCalls.some(c => c.msg === "negotiation_task_completed" && c.triggerRunId === "run-456")).toBe(true);
  });

  it("generate-ai-export logs started and completed", async () => {
    const { generateAiExportTask } = await import("@/trigger/generate-ai-export");
    await (generateAiExportTask as any).run(
      { userId: "u1", workspaceId: "w1", reportRunId: "r1", format: "summary_pdf" },
      { ctx: { run: { id: "run-789" } } }
    );

    const infoCalls = infoSpy.mock.calls.map(c => JSON.parse(c[0]));
    expect(infoCalls.some(c => c.msg === "ai_export_task_started" && c.triggerRunId === "run-789")).toBe(true);
    expect(infoCalls.some(c => c.msg === "ai_export_task_completed" && c.triggerRunId === "run-789")).toBe(true);
  });

  it("refresh-enrichment-cache logs started and completed", async () => {
    const { refreshEnrichmentCacheSchedule } = await import("@/trigger/refresh-enrichment-cache");
    await (refreshEnrichmentCacheSchedule as any).run(
      undefined,
      { ctx: { run: { id: "run-abc" } } }
    );

    const infoCalls = infoSpy.mock.calls.map(c => JSON.parse(c[0]));
    expect(infoCalls.some(c => c.msg === "tier1_refresh_started" && c.triggerRunId === "run-abc")).toBe(true);
    expect(infoCalls.some(c => c.msg === "tier1_refresh_completed" && c.triggerRunId === "run-abc")).toBe(true);
  });

  it("refresh-company-scrapes logs started and completed", async () => {
    const { refreshCompanyScrapesSchedule } = await import("@/trigger/refresh-company-scrapes");
    await (refreshCompanyScrapesSchedule as any).run(
      undefined,
      { ctx: { run: { id: "run-def" } } }
    );

    const infoCalls = infoSpy.mock.calls.map(c => JSON.parse(c[0]));
    expect(infoCalls.some(c => c.msg === "company_scrape_refresh_started" && c.triggerRunId === "run-def")).toBe(true);
    expect(infoCalls.some(c => c.msg === "company_scrape_refresh_completed" && c.triggerRunId === "run-def")).toBe(true);
  });
});
