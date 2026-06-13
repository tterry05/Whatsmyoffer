import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("reserve_full_report_run migration", () => {
  it("uses SELECT FOR UPDATE on decision_passes", () => {
    const sql = readFileSync(
      join(process.cwd(), "supabase/migrations/20260607000000_report_quota_rpc.sql"),
      "utf8"
    );
    expect(sql.toLowerCase()).toContain("for update");
    expect(sql).toContain("reserve_full_report_run");
  });
});
