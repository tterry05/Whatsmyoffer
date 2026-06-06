import { describe, expect, it } from "vitest";
import { canStartFullReport, consumeReportRun, isDecisionPassActive } from "@/lib/billing/entitlements";

const activePass = {
  status: "active" as const,
  startsAt: new Date("2026-06-01T00:00:00Z"),
  expiresAt: new Date("2026-08-30T00:00:00Z"),
  reportLimit: 10,
  reportRunsUsed: 9,
};

describe("Decision Pass entitlements", () => {
  it("treats an in-window active pass as active", () => {
    expect(isDecisionPassActive(activePass, new Date("2026-06-06T00:00:00Z"))).toBe(true);
  });

  it("allows full report when quota remains", () => {
    expect(canStartFullReport(activePass, new Date("2026-06-06T00:00:00Z"))).toEqual({ ok: true });
  });

  it("does not consume quota on failed full report", () => {
    expect(consumeReportRun(activePass, { status: "failed" })).toEqual(activePass);
  });

  it("consumes quota after successful full report", () => {
    expect(consumeReportRun(activePass, { status: "completed" }).reportRunsUsed).toBe(10);
  });

  describe("isDecisionPassActive date bounds and status", () => {
    it("is inactive if not yet started", () => {
      expect(isDecisionPassActive(activePass, new Date("2026-05-31T23:59:59Z"))).toBe(false);
    });

    it("is inactive if expired", () => {
      expect(isDecisionPassActive(activePass, new Date("2026-08-30T00:00:01Z"))).toBe(false);
    });

    it("is inactive if status is expired", () => {
      const expiredStatusPass = { ...activePass, status: "expired" as const };
      expect(isDecisionPassActive(expiredStatusPass, new Date("2026-06-06T00:00:00Z"))).toBe(false);
    });

    it("is inactive if status is pending", () => {
      const pendingPass = { ...activePass, status: "pending" as const };
      expect(isDecisionPassActive(pendingPass, new Date("2026-06-06T00:00:00Z"))).toBe(false);
    });

    it("is inactive if status is refunded", () => {
      const refundedPass = { ...activePass, status: "refunded" as const };
      expect(isDecisionPassActive(refundedPass, new Date("2026-06-06T00:00:00Z"))).toBe(false);
    });

    it("is inactive if status is cancelled", () => {
      const cancelledPass = { ...activePass, status: "cancelled" as const };
      expect(isDecisionPassActive(cancelledPass, new Date("2026-06-06T00:00:00Z"))).toBe(false);
    });

    it("is inactive if startsAt is null", () => {
      const nullStartPass = { ...activePass, startsAt: null };
      expect(isDecisionPassActive(nullStartPass, new Date("2026-06-06T00:00:00Z"))).toBe(false);
    });

    it("is inactive if expiresAt is null", () => {
      const nullExpirePass = { ...activePass, expiresAt: null };
      expect(isDecisionPassActive(nullExpirePass, new Date("2026-06-06T00:00:00Z"))).toBe(false);
    });

    it("handles string-based startsAt and expiresAt dates", () => {
      const stringDatePass = {
        ...activePass,
        startsAt: "2026-06-01T00:00:00Z",
        expiresAt: "2026-08-30T00:00:00Z",
      };
      expect(isDecisionPassActive(stringDatePass, new Date("2026-06-06T00:00:00Z"))).toBe(true);
      expect(isDecisionPassActive(stringDatePass, new Date("2026-05-31T23:59:59Z"))).toBe(false);
    });
  });

  describe("report limit and quota checks", () => {
    it("does not allow full report when reportRunsUsed equals reportLimit", () => {
      const fullPass = { ...activePass, reportRunsUsed: 10, reportLimit: 10 };
      expect(canStartFullReport(fullPass, new Date("2026-06-06T00:00:00Z"))).toEqual({
        ok: false,
        error: "Report quota has been reached",
        code: "QUOTA_EXCEEDED",
      });
    });

    it("does not allow full report when reportRunsUsed exceeds reportLimit", () => {
      const overLimitPass = { ...activePass, reportRunsUsed: 11, reportLimit: 10 };
      expect(canStartFullReport(overLimitPass, new Date("2026-06-06T00:00:00Z"))).toEqual({
        ok: false,
        error: "Report quota has been reached",
        code: "QUOTA_EXCEEDED",
      });
    });
  });

  describe("canStartFullReport error handling", () => {
    it("returns proper error payload when pass is inactive", () => {
      const expiredStatusPass = { ...activePass, status: "expired" as const };
      expect(canStartFullReport(expiredStatusPass, new Date("2026-06-06T00:00:00Z"))).toEqual({
        ok: false,
        error: "Decision pass is not active",
        code: "PASS_INACTIVE",
      });
    });

    it("returns proper error payload when pass date is out of bounds", () => {
      expect(canStartFullReport(activePass, new Date("2026-09-01T00:00:00Z"))).toEqual({
        ok: false,
        error: "Decision pass is not active",
        code: "PASS_INACTIVE",
      });
    });
  });

  describe("consumeReportRun kinds", () => {
    it("consumes quota when runKind is undefined", () => {
      expect(consumeReportRun(activePass, { status: "completed" }).reportRunsUsed).toBe(10);
    });

    it("consumes quota when runKind is full_report", () => {
      expect(consumeReportRun(activePass, { status: "completed", runKind: "full_report" }).reportRunsUsed).toBe(10);
    });

    it("does not consume quota when runKind is ai_export", () => {
      expect(consumeReportRun(activePass, { status: "completed", runKind: "ai_export" }).reportRunsUsed).toBe(9);
    });

    it("does not consume quota when runKind is negotiation", () => {
      expect(consumeReportRun(activePass, { status: "completed", runKind: "negotiation" }).reportRunsUsed).toBe(9);
    });
  });
});
