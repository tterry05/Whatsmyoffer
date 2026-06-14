import { appendSourcesSection } from "@/lib/ai/report-narrative";
import { describe, expect, it } from "vitest";

describe("appendSourcesSection", () => {
  it("appends structured sources section", () => {
    const result = appendSourcesSection("Summary.", [
      { label: "API Ninjas Tax", url: "https://api-ninjas.com", categories: ["tax"] },
    ]);
    expect(result).toContain("## Data sources");
    expect(result).toContain("API Ninjas Tax");
  });

  it("returns original narrative when appendix is empty", () => {
    const result = appendSourcesSection("Summary.", []);
    expect(result).toBe("Summary.");
  });

  it("includes URLs when present", () => {
    const result = appendSourcesSection("Summary.", [
      { label: "BLS OEWS", url: "https://bls.gov/oes", categories: ["salary_benchmark"] },
    ]);
    expect(result).toContain("https://bls.gov/oes");
  });

  it("includes categories in each line", () => {
    const result = appendSourcesSection("Summary.", [
      { label: "Test Source", categories: ["tax", "cost_of_living"] },
    ]);
    expect(result).toContain("tax, cost_of_living");
  });
});
