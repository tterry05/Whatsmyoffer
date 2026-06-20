import { describe, expect, it } from "vitest";
import {
  buildEnrichmentBatchPlan,
  enrichmentDedupeKey,
  mapEnrichmentResultsToOffers,
} from "@/lib/enrichment/orchestrate";
import { ALL_ENRICHMENT_CATEGORIES } from "@/lib/enrichment/providers";

describe("enrichment orchestration", () => {
  it("dedupes offers with the same company, location, and salary", () => {
    const keyA = enrichmentDedupeKey({
      companyName: "Acme",
      city: "Austin",
      state: "TX",
    });
    const keyB = enrichmentDedupeKey({
      companyName: "acme",
      city: "Austin",
      state: "tx",
    });
    expect(keyA).toBe(keyB);
  });

  it("does not dedupe offers with different salaries", () => {
    const keyA = enrichmentDedupeKey({
      companyName: "Acme",
      city: "Austin",
      state: "TX",
      baseSalary: 120_000,
    });
    const keyB = enrichmentDedupeKey({
      companyName: "Acme",
      city: "Austin",
      state: "TX",
      baseSalary: 180_000,
    });
    expect(keyA).not.toBe(keyB);
  });

  it("builds one batch item per category per unique context", () => {
    const offers = [
      { id: "o1", companyName: "Acme", city: "Austin", state: "TX" },
      { id: "o2", companyName: "Acme", city: "Austin", state: "TX" },
      { id: "o3", companyName: "Beta", city: "Denver", state: "CO" },
    ];

    const plan = buildEnrichmentBatchPlan(offers, false);
    expect(plan).toHaveLength(2 * ALL_ENRICHMENT_CATEGORIES.length);
  });

  it("maps deduped enrichment back to each offer id", () => {
    const offers = [
      { id: "o1", companyName: "Acme", city: "Austin", state: "TX" },
      { id: "o2", companyName: "Acme", city: "Austin", state: "TX" },
    ];
    const key = enrichmentDedupeKey(offers[0]);
    const results = ALL_ENRICHMENT_CATEGORIES.map((category) => ({
      category,
      payload: { ok: true },
      degraded: false,
      provider: "test",
    }));

    const mapped = mapEnrichmentResultsToOffers(offers, new Map([[key, results]]));
    expect(mapped.o1).toEqual(results);
    expect(mapped.o2).toEqual(results);
  });
});
