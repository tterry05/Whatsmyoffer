import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  generateFullReportSnapshot,
  buildNegotiationPrompt,
  runFullEnrichmentForOffers,
  executeFullReportJob,
} from "@/trigger/offer-tasks";
import { StubEnrichmentProvider } from "@/tests/helpers/stub-enrichment-provider";
import { createAdminClient } from "@/lib/supabase/admin";
import { consumeFullReportQuota } from "@/lib/billing/report-run-quota";

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: vi.fn(),
}));

vi.mock("@/lib/billing/report-run-quota", () => ({
  consumeFullReportQuota: vi.fn(),
}));

const mockNarrative = async () => "Structured comparison narrative for the workspace.";

describe("trigger offer task wrappers", () => {
  it("continues with degraded enrichment categories", async () => {
    const result = await runFullEnrichmentForOffers({
      offers: [
        {
          id: "single-offer",
          companyName: "Acme Corp",
          city: "Austin",
          state: "TX",
        },
      ],
      enrichmentProvider: new StubEnrichmentProvider(),
    });
    expect(result.enrichmentByOfferId["single-offer"].length).toBeGreaterThan(0);
    expect(result.degraded).toBe(true);
  });

  it("does not consume quota when enrichment hard-fails", async () => {
    const result = await generateFullReportSnapshot({
      workspaceId: "ws-1",
      reportRunId: "run-1",
      inputVersion: 1,
      offers: [
        {
          id: "offer-1",
          companyName: "fail-scrape",
          city: "Austin",
          state: "TX",
        },
      ],
      reportRun: {
        id: "run-1",
        status: "running",
        runKind: "full_report",
        consumedQuota: false,
        quotaConsumedAt: null,
        decisionPassId: "pass-1",
        reportSnapshot: {},
      },
      decisionPass: {
        status: "active",
        startsAt: "2026-06-01T00:00:00Z",
        expiresAt: "2026-09-01T00:00:00Z",
        reportLimit: 10,
        reportRunsUsed: 2,
      },
      enrichmentProvider: new StubEnrichmentProvider(),
      narrativeGenerator: mockNarrative,
    });

    expect(result.status).toBe("failed");
    expect(result.decisionPass?.reportRunsUsed).toBe(2);
    expect(result.reportRun.consumedQuota).toBe(false);
  });

  it("builds snapshot without consuming quota (quota is consumed via DB RPC on persist)", async () => {
    const result = await generateFullReportSnapshot({
      workspaceId: "ws-1",
      reportRunId: "run-2",
      inputVersion: 1,
      offers: [
        {
          id: "offer-1",
          companyName: "Acme Corp",
          city: "Austin",
          state: "TX",
        },
      ],
      reportRun: {
        id: "run-2",
        status: "running",
        runKind: "full_report",
        consumedQuota: false,
        quotaConsumedAt: null,
        decisionPassId: "pass-1",
        reportSnapshot: {},
      },
      decisionPass: {
        status: "active",
        startsAt: "2026-06-01T00:00:00Z",
        expiresAt: "2026-09-01T00:00:00Z",
        reportLimit: 10,
        reportRunsUsed: 2,
      },
      enrichmentProvider: new StubEnrichmentProvider(),
      narrativeGenerator: mockNarrative,
    });

    expect(result.status).toBe("completed");
    const narrative = result.reportRun.reportSnapshot.narrative as string;
    expect(narrative).toContain("Structured comparison narrative for the workspace.");
    expect(narrative).toContain("## Data sources");
    expect(narrative).toContain("test-stub");
    expect(result.reportRun.consumedQuota).toBe(false);
    expect(result.decisionPass?.reportRunsUsed).toBe(2);
  });

  it("preserves competitor anonymity in negotiation prompts", () => {
    const prompt = buildNegotiationPrompt(["Google", "Meta", "Stripe"]);
    expect(prompt).not.toContain("Google");
    expect(prompt).toContain("Offer 1");
    expect(prompt).toContain("without naming employers");
  });
});

describe("executeFullReportJob idempotency", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns completed status without consuming quota if report run is already completed and consumed", async () => {
    const mockReportRun = {
      id: "run-1",
      status: "completed",
      run_kind: "full_report",
      consumed_quota: true,
      quota_consumed_at: "2026-06-06T12:00:00Z",
      decision_pass_id: "pass-1",
      workspace_id: "ws-1",
    };

    const singleMock = vi.fn().mockResolvedValue({ data: mockReportRun, error: null });
    const eq2Mock = vi.fn().mockReturnValue({ single: singleMock });
    const eq1Mock = vi.fn().mockReturnValue({ eq: eq2Mock });
    const selectMock = vi.fn().mockReturnValue({ eq: eq1Mock });
    const fromMock = vi.fn().mockReturnValue({ select: selectMock });
    const mockSupabase = { from: fromMock };

    vi.mocked(createAdminClient).mockReturnValue(
      mockSupabase as unknown as ReturnType<typeof createAdminClient>
    );

    const result = await executeFullReportJob({
      workspaceId: "ws-1",
      reportRunId: "run-1",
      userId: "user-1",
      decisionPassId: "pass-1",
    });

    expect(result).toEqual({ status: "completed" });
    expect(consumeFullReportQuota).not.toHaveBeenCalled();
  });

  it("consumes quota and returns completed status if report run is completed but not consumed", async () => {
    const mockReportRun = {
      id: "run-1",
      status: "completed",
      run_kind: "full_report",
      consumed_quota: false,
      quota_consumed_at: null,
      decision_pass_id: "pass-1",
      workspace_id: "ws-1",
    };

    const singleMock = vi.fn().mockResolvedValue({ data: mockReportRun, error: null });
    const eq2Mock = vi.fn().mockReturnValue({ single: singleMock });
    const eq1Mock = vi.fn().mockReturnValue({ eq: eq2Mock });
    const selectMock = vi.fn().mockReturnValue({ eq: eq1Mock });
    const fromMock = vi.fn().mockReturnValue({ select: selectMock });
    const mockSupabase = { from: fromMock };

    vi.mocked(createAdminClient).mockReturnValue(
      mockSupabase as unknown as ReturnType<typeof createAdminClient>
    );

    const result = await executeFullReportJob({
      workspaceId: "ws-1",
      reportRunId: "run-1",
      userId: "user-1",
      decisionPassId: "pass-1",
    });

    expect(result).toEqual({ status: "completed" });
    expect(consumeFullReportQuota).toHaveBeenCalledWith({
      reportRunId: "run-1",
      decisionPassId: "pass-1",
      userId: "user-1",
    });
  });
});
