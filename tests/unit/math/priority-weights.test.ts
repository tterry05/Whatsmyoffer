import { describe, it, expect } from "vitest";
import {
  PRIORITY_CATEGORIES,
  createDefaultWeights,
  normalizeWeights,
  weightsToPercentages,
  PriorityWeights,
  CATEGORY_META,
} from "@/lib/math/priority-weights";

describe("priority-weights", () => {
  it("defines 8 priority categories", () => {
    expect(PRIORITY_CATEGORIES).toHaveLength(8);
  });

  it("creates default equal weights", () => {
    const weights = createDefaultWeights();
    for (const key of PRIORITY_CATEGORIES) {
      expect(weights[key]).toBe(100 / 8);
    }
  });

  it("normalizes weights to sum to 1", () => {
    const weights: PriorityWeights = {
      compensation: 40,
      benefits: 10,
      workStructure: 10,
      locationCOL: 20,
      commute: 5,
      roleGrowth: 5,
      healthcareFamily: 5,
      qualityOfLife: 5,
    };
    const normalized = normalizeWeights(weights);
    const sum = Object.values(normalized).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1, 5);
  });

  it("handles all-zero weights by falling back to equal defaults", () => {
    const zeroed = Object.fromEntries(
      PRIORITY_CATEGORIES.map((k) => [k, 0])
    ) as PriorityWeights;
    const normalized = normalizeWeights(zeroed);
    const sum = Object.values(normalized).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1, 5);
    expect(normalized.compensation).toBeGreaterThan(0);
  });

  it("each category has a label and description", () => {
    for (const key of PRIORITY_CATEGORIES) {
      expect(CATEGORY_META[key]).toBeDefined();
      expect(CATEGORY_META[key].label).toBeTruthy();
      expect(CATEGORY_META[key].description).toBeTruthy();
    }
  });

  it("weightsToPercentages returns percentage values summing to ~100", () => {
    const weights: PriorityWeights = {
      compensation: 50,
      benefits: 50,
      workStructure: 0,
      locationCOL: 0,
      commute: 0,
      roleGrowth: 0,
      healthcareFamily: 0,
      qualityOfLife: 0,
    };
    const result = weightsToPercentages(weights);
    expect(result.compensation).toBe(50);
    expect(result.locationCOL).toBe(0);
    expect(result.workStructure).toBe(0);
    expect(result.commute).toBe(0);
    // Normalized should sum to 1, with compensation=0.5, benefits=0.5
    const normalized = normalizeWeights(weights);
    expect(normalized.compensation).toBeCloseTo(0.5, 2);
    expect(normalized.benefits).toBeCloseTo(0.5, 2);
  });
});
