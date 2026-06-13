import { describe, it, expect } from "vitest";
import { isReportSnapshotStructurallyValid } from "@/lib/reports/validate-snapshot";

describe("isReportSnapshotStructurallyValid", () => {
  it("accepts snapshot with rankings or offers arrays", () => {
    expect(isReportSnapshotStructurallyValid({ rankings: [] })).toBe(true);
    expect(isReportSnapshotStructurallyValid({ offers: [] })).toBe(true);
  });

  it("rejects null, primitives, and empty objects", () => {
    expect(isReportSnapshotStructurallyValid(null)).toBe(false);
    expect(isReportSnapshotStructurallyValid("x")).toBe(false);
    expect(isReportSnapshotStructurallyValid({})).toBe(false);
  });
});
