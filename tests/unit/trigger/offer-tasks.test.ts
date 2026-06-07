import { describe, it, expect } from "vitest";
import {
  generateFullReportSnapshot,
  buildNegotiationPrompt,
  runFullEnrichment,
} from "@/trigger/offer-tasks";
import { StubEnrichmentProvider } from "@/tests/helpers/stub-enrichment-provider";

const mockNarrative = async () => "Structured comparison narrative for the workspace.";

describe("trigger offer task wrappers", () => {
  it("continues with degraded enrichment categories", async () => {
    const result = await runFullEnrichment({
      companyName: "Acme Corp",
      city: "Austin",
      state: "TX",
      enrichmentProvider: new StubEnrichmentProvider(),
    });

    expect(result.categories.length).toBeGreaterThan(0);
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
    expect(result.reportRun.reportSnapshot.narrative).toBe(
      "Structured comparison narrative for the workspace."
    );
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
