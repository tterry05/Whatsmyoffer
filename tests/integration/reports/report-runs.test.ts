import { describe, it, expect, vi, beforeEach } from "vitest";
import { generateTeaserReportAction } from "@/app/(app)/workspace/actions";
import { consumeQuotaForReportRun } from "@/lib/billing/consume-quota";
import { shouldShowStaleBanner } from "@/lib/reports/report-state";
import { createClient } from "@/lib/supabase/server";
import { setDispatchFullReportImpl } from "@/lib/trigger/dispatch";

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@/lib/enrichment/teaser-enrichment", () => ({
  getTeaserEnrichmentHighlights: vi.fn().mockResolvedValue([
    {
      category: "tax",
      label: "State tax drag",
      value: "8.9% effective",
      source: { id: "state-seed", label: "State seed data", confidence: "degraded" as const },
    },
  ]),
}));

interface WorkspaceRow {
  id: string;
  user_id: string;
  input_version: number;
}

interface OfferRow {
  id: string;
  workspace_id: string;
  company_name: string;
  city?: string | null;
  state?: string | null;
  adjusted_value: number;
  offer_order: number;
}

interface DecisionPassRow {
  id: string;
  user_id: string;
  status: string;
  starts_at: string;
  expires_at: string;
  report_limit: number;
  report_runs_used: number;
}

interface ReportRunRow {
  id: string;
  user_id: string;
  workspace_id: string;
  decision_pass_id: string | null;
  status: string;
  run_kind: string;
  input_version: number;
  consumed_quota: boolean;
  quota_consumed_at: string | null;
  report_snapshot?: unknown;
}

function buildSupabaseMock() {
  const workspaces: WorkspaceRow[] = [
    { id: "ws-1", user_id: "user-1", input_version: 2 },
  ];
  const offers: OfferRow[] = [
    {
      id: "offer-1",
      workspace_id: "ws-1",
      company_name: "Acme",
      adjusted_value: 120000,
      offer_order: 0,
    },
    {
      id: "offer-2",
      workspace_id: "ws-1",
      company_name: "Beta",
      adjusted_value: 130000,
      offer_order: 1,
    },
  ];
  const passes: DecisionPassRow[] = [
    {
      id: "pass-1",
      user_id: "user-1",
      status: "active",
      starts_at: "2026-06-01T00:00:00Z",
      expires_at: "2026-09-01T00:00:00Z",
      report_limit: 10,
      report_runs_used: 4,
    },
  ];
  const reportRuns: ReportRunRow[] = [];

  const mockFrom = vi.fn().mockImplementation((table: string) => {
    const store =
      table === "workspaces"
        ? workspaces
        : table === "offers"
          ? offers
          : table === "decision_passes"
            ? passes
            : reportRuns;

    let currentFilter: (row: Record<string, unknown>) => boolean = () => true;
    let terminalOnEq = false;

    const chain = {
      data: [] as unknown[],
      select: vi.fn().mockImplementation(() => {
        terminalOnEq = false;
        return chain;
      }),
      insert: vi.fn().mockImplementation((record: unknown) => {
        const records = Array.isArray(record) ? record : [record];
        const inserted = records.map((r) => {
          const item = r as Record<string, unknown>;
          const newRec = {
            id: (item.id as string) || `run-${reportRuns.length + 1}`,
            ...item,
          };
          (store as unknown as Record<string, unknown>[]).push(newRec);
          return newRec;
        });
        chain.data = inserted;
        return chain;
      }),
      eq: vi.fn().mockImplementation((column: string, value: unknown) => {
        const prevFilter = currentFilter;
        currentFilter = (row) => prevFilter(row) && row[column] === value;
        if (terminalOnEq) {
          terminalOnEq = false;
          const filtered = (store as unknown as Record<string, unknown>[]).filter(currentFilter);
          return Promise.resolve({ data: filtered, error: null });
        }
        return chain;
      }),
      gte: vi.fn().mockImplementation((column: string, value: unknown) => {
        const prevFilter = currentFilter;
        currentFilter = (row) =>
          prevFilter(row) && String(row[column]) >= String(value);
        return chain;
      }),
      order: vi.fn().mockImplementation(() => chain),
      limit: vi.fn().mockImplementation(() => chain),
      in: vi.fn().mockImplementation((column: string, values: unknown[]) => {
        const prevFilter = currentFilter;
        currentFilter = (row) => prevFilter(row) && values.includes(row[column]);
        terminalOnEq = true;
        return chain;
      }),
      maybeSingle: vi.fn().mockImplementation(async () => {
        const filtered = (store as unknown as Record<string, unknown>[]).filter(currentFilter);
        if (filtered.length === 0) {
          return { data: null, error: null };
        }
        return { data: filtered[0], error: null };
      }),
      single: vi.fn().mockImplementation(async () => {
        if (chain.data && chain.data.length > 0) {
          return { data: chain.data[0], error: null };
        }
        const filtered = (store as unknown as Record<string, unknown>[]).filter(currentFilter);
        if (filtered.length === 0) {
          return { data: null, error: { message: "Row not found" } };
        }
        return { data: filtered[0], error: null };
      }),
      then: vi.fn().mockImplementation((onfulfilled: (val: unknown) => void) => {
        const filtered = (store as unknown as Record<string, unknown>[]).filter(currentFilter);
        return Promise.resolve(
          onfulfilled({
            data: filtered,
            count: filtered.length,
            error: null,
          })
        );
      }),
    };

    return chain;
  });

  return {
    workspaces,
    offers,
    passes,
    reportRuns,
    client: {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: "user-1", email: "user-1@example.com" } },
          error: null,
        }),
      },
      from: mockFrom,
      rpc: vi.fn().mockImplementation(async (fnName: string, args: Record<string, unknown>) => {
        if (fnName !== "reserve_full_report_run") {
          return { data: null, error: { message: `Unexpected RPC ${fnName}` } };
        }

        const pass = passes.find((row) => row.id === args.p_decision_pass_id);
        if (!pass) {
          return { data: null, error: { message: "pass_not_found" } };
        }

        const inFlight = reportRuns.filter(
          (run) =>
            run.decision_pass_id === pass.id &&
            run.run_kind === "full_report" &&
            (run.status === "queued" || run.status === "running")
        ).length;

        if (pass.report_runs_used + inFlight >= pass.report_limit) {
          return { data: null, error: { message: "quota_exceeded" } };
        }

        const newRun: ReportRunRow = {
          id: `run-${reportRuns.length + 1}`,
          user_id: String(args.p_user_id),
          workspace_id: String(args.p_workspace_id),
          decision_pass_id: String(args.p_decision_pass_id),
          status: "queued",
          run_kind: "full_report",
          input_version: Number(args.p_input_version),
          consumed_quota: false,
          quota_consumed_at: null,
        };
        reportRuns.push(newRun);
        return { data: newRun.id, error: null };
      }),
    },
  };
}

describe("report run lifecycle", () => {
  let mock: ReturnType<typeof buildSupabaseMock>;

  beforeEach(() => {
    mock = buildSupabaseMock();
    vi.mocked(createClient).mockReturnValue(
      mock.client as unknown as ReturnType<typeof createClient>
    );
    setDispatchFullReportImpl(async (payload) => ({
      taskId: `task-${payload.reportRunId}`,
    }));
  });

  it("teaser run completes without consuming quota", async () => {
    const result = await generateTeaserReportAction({ workspaceId: "ws-1" });

    expect(result.reportRunId).toBeTruthy();
    expect(result.publicSnapshot.rankings[0]?.companyName).toBe("Beta");
    expect(result.publicSnapshot.rankings[0]?.adjustedValueHidden).toBe(true);
    expect(mock.reportRuns).toHaveLength(1);
    expect(mock.reportRuns[0]).toMatchObject({
      run_kind: "teaser",
      status: "completed",
      consumed_quota: false,
      decision_pass_id: null,
      input_version: 2,
    });
    expect(mock.passes[0].report_runs_used).toBe(4);
  });

  it("full report generation validates active pass and creates queued run", async () => {
    const { POST } = await import("@/app/api/reports/generate/route");
    const response = await POST(
      new Request("http://localhost/api/reports/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json", origin: "http://localhost:3000" },
        body: JSON.stringify({ workspaceId: "ws-1" }),
      })
    );

    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.reportRunId).toBeTruthy();
    expect(body.taskId).toContain("task-");
    expect(mock.reportRuns[0]).toMatchObject({
      run_kind: "full_report",
      status: "queued",
      consumed_quota: false,
      decision_pass_id: "pass-1",
    });
  });

  it("emits report_generation_requested and report_generation_dispatched logs during POST", async () => {
    const { Logger } = await import("@/lib/logging/logger");
    const infoSpy = vi.spyOn(Logger.prototype, "info").mockImplementation(() => {});

    const { POST } = await import("@/app/api/reports/generate/route");
    const response = await POST(
      new Request("http://localhost/api/reports/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json", origin: "http://localhost:3000" },
        body: JSON.stringify({ workspaceId: "ws-1" }),
      })
    );

    expect(response.status).toBe(200);

    const infoCalls = infoSpy.mock.calls.map((c) => c[0]);
    expect(infoCalls).toContain("report_generation_requested");
    expect(infoCalls).toContain("report_generation_dispatched");
    infoSpy.mockRestore();
  });

  it("returns sanitized error response containing errorId on reservation or auth failure", async () => {
    const { Logger } = await import("@/lib/logging/logger");
    const errorSpy = vi.spyOn(Logger.prototype, "error").mockImplementation(() => {});

    // Test auth failure (user is missing or getUser throws)
    mock.client.auth.getUser.mockRejectedValueOnce(new Error("Auth connection failed"));

    const { POST } = await import("@/app/api/reports/generate/route");
    let response = await POST(
      new Request("http://localhost/api/reports/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json", origin: "http://localhost:3000" },
        body: JSON.stringify({ workspaceId: "ws-1" }),
      })
    );

    expect(response.status).toBe(500);
    let body = await response.json();
    expect(body.error).toBe("Failed to generate report");
    expect(body.errorId).toBeDefined();

    // Test reservation failure (rpc throws)
    mock.client.rpc.mockRejectedValueOnce(new Error("DB timeout during reservation"));
    response = await POST(
      new Request("http://localhost/api/reports/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json", origin: "http://localhost:3000" },
        body: JSON.stringify({ workspaceId: "ws-1" }),
      })
    );

    expect(response.status).toBe(500);
    body = await response.json();
    expect(body.error).toBe("Failed to generate report");
    expect(body.errorId).toBeDefined();

    const errorCalls = errorSpy.mock.calls.map((c) => c[0]);
    expect(errorCalls).toContain("report_generation_failed");

    errorSpy.mockRestore();
  });


  it("does not consume quota on failed full report", () => {
    const pass = {
      status: "active" as const,
      startsAt: "2026-06-01T00:00:00Z",
      expiresAt: "2026-09-01T00:00:00Z",
      reportLimit: 10,
      reportRunsUsed: 2,
    };

    const result = consumeQuotaForReportRun(
      {
        id: "run-failed",
        status: "failed",
        runKind: "full_report",
        consumedQuota: false,
        quotaConsumedAt: null,
        decisionPassId: "pass-1",
      },
      pass
    );

    expect(result.consumed).toBe(false);
    expect(result.pass?.reportRunsUsed).toBe(2);
  });

  it("consumes quota idempotently after successful full report", () => {
    const pass = {
      status: "active" as const,
      startsAt: "2026-06-01T00:00:00Z",
      expiresAt: "2026-09-01T00:00:00Z",
      reportLimit: 10,
      reportRunsUsed: 2,
    };

    const completedRun = {
      id: "run-complete",
      status: "completed",
      runKind: "full_report",
      consumedQuota: false,
      quotaConsumedAt: null,
      decisionPassId: "pass-1",
    };

    const first = consumeQuotaForReportRun(completedRun, pass);
    expect(first.consumed).toBe(true);
    expect(first.pass?.reportRunsUsed).toBe(3);

    const second = consumeQuotaForReportRun(
      {
        ...first.reportRun,
        consumedQuota: true,
        quotaConsumedAt: "2026-06-06T12:00:00Z",
      },
      first.pass
    );
    expect(second.consumed).toBe(false);
    expect(second.pass?.reportRunsUsed).toBe(3);
  });

  it("marks latest completed full report stale after workspace input edit", () => {
    const stale = shouldShowStaleBanner(
      {
        status: "completed",
        inputVersion: 1,
        runKind: "full_report",
      },
      { inputVersion: 2 }
    );

    expect(stale).toBe(true);
  });
});
