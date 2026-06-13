import { describe, expect, it } from "vitest";
import { calculateAdjustedValue, computeWeightedAdjustedValue } from "@/lib/math/adjusted-value";
import { createDefaultWeights } from "@/lib/math/priority-weights";
import type { PriorityWeights } from "@/lib/math/priority-weights";

describe("calculateAdjustedValue", () => {
  it("reconciles adjusted value from all component parts", () => {
    const result = calculateAdjustedValue({
      compensation: {
        baseSalary: 120000,
        targetBonusValue: 12000,
        signingBonusAnnualized: 5000,
        equityAnnualizedValue: 8000,
      },
      location: {
        city: "Seattle",
        state: "WA",
        colIndex: 122,
      },
      benefits: {
        employer401kValue: 4800,
        healthcarePremiumDeltaAnnual: 2400,
        ptoValue: 0,
      },
      commute: {
        annualCost: 1560,
        annualTimeValue: 7800,
      },
    });

    expect(result.adjustedValue).toBe(
      result.grossPackage +
        result.tax +
        result.costOfLiving +
        result.benefits +
        result.flexCommute
    );
  });

  it("distinguishes explicit 0 values from unknown/missing fields", () => {
    // 401k match with explicit 0 vs undefined
    const withExplicitZero401k = calculateAdjustedValue({
      compensation: { baseSalary: 100000 },
      benefits: {
        employer401kValue: 0,
        employer401kMatchPct: 0.06,
        employer401kMaxMatchVal: 5000,
      },
    });
    // Explicit 0 means benefits value is 0
    expect(withExplicitZero401k.benefits).toBe(0);

    const withUndefined401k = calculateAdjustedValue({
      compensation: { baseSalary: 100000 },
      benefits: {
        employer401kValue: undefined,
        employer401kMatchPct: 0.06,
        employer401kMaxMatchVal: 5000,
      },
    });
    // Undefined fallback should compute based on baseSalary * match pct = 6000, capped at 5000
    expect(withUndefined401k.benefits).toBe(5000);

    // PTO with explicit 0 vs undefined
    const withExplicitZeroPto = calculateAdjustedValue({
      compensation: { baseSalary: 100000 },
      benefits: {
        ptoValue: 0,
        ptoDays: 15,
      },
    });
    expect(withExplicitZeroPto.benefits).toBe(0);

    const withUndefinedPto = calculateAdjustedValue({
      compensation: { baseSalary: 100000 },
      benefits: {
        ptoValue: undefined,
        ptoDays: 15,
      },
    });
    expect(withUndefinedPto.benefits).toBe((100000 / 250) * 15);
  });

  it("calculates 401k match and caps correctly when raw inputs are provided", () => {
    // Under cap
    const resultUnderCap = calculateAdjustedValue({
      compensation: { baseSalary: 50000 },
      benefits: {
        employer401kMatchPct: 0.06,
        employer401kMaxMatchVal: 5000,
      },
    });
    expect(resultUnderCap.benefits).toBe(3000); // 50000 * 0.06 = 3000

    // Over cap
    const resultOverCap = calculateAdjustedValue({
      compensation: { baseSalary: 100000 },
      benefits: {
        employer401kMatchPct: 0.06,
        employer401kMaxMatchVal: 5000,
      },
    });
    expect(resultOverCap.benefits).toBe(5000); // 100000 * 0.06 = 6000 capped at 5000

    // Handles percent value > 1 (e.g. 6 instead of 0.06)
    const resultPctOverOne = calculateAdjustedValue({
      compensation: { baseSalary: 50000 },
      benefits: {
        employer401kMatchPct: 6,
        employer401kMaxMatchVal: 5000,
      },
    });
    expect(resultPctOverOne.benefits).toBe(3000);

    // Handles percent value exactly equal to 1
    const resultPctExactlyOne = calculateAdjustedValue({
      compensation: { baseSalary: 100000 },
      benefits: {
        employer401kMatchPct: 1,
        employer401kMaxMatchVal: 5000,
      },
    });
    expect(resultPctExactlyOne.benefits).toBe(1000); // 100000 * 0.01 = 1000
  });

  it("monetizes PTO if ptoDays and baseSalary are provided", () => {
    const result = calculateAdjustedValue({
      compensation: { baseSalary: 100000 },
      benefits: { ptoDays: 10 },
    });
    expect(result.benefits).toBe((100000 / 250) * 10); // 400 * 10 = 4000
  });

  it("calculates tax drag relative to 0% baseline correctly", () => {
    // WA should have 0 tax drag
    const waResult = calculateAdjustedValue({
      compensation: { baseSalary: 150000 },
      location: { state: "WA" },
    });
    expect(waResult.tax).toBe(0);

    // TX should have 0 tax drag
    const txResult = calculateAdjustedValue({
      compensation: { baseSalary: 150000 },
      location: { state: "TX" },
    });
    expect(txResult.tax).toBe(0);

    const enrichedTax = calculateAdjustedValue({
      compensation: { baseSalary: 150000 },
      location: { state: "TX", totalEffectiveTaxRate: 0.05 },
    });
    expect(enrichedTax.tax).toBe(-7500);

    // IL should have flat 4.95% tax drag (negative)
    const ilResult = calculateAdjustedValue({
      compensation: { baseSalary: 150000 },
      location: { state: "IL" },
    });
    expect(ilResult.tax).toBe(- (150000 * 0.0495));

    // CA should have progressive tax drag (negative)
    const caResult = calculateAdjustedValue({
      compensation: { baseSalary: 150000 },
      location: { state: "CA" },
    });
    // Expected CA progressive tax computation for 150000:
    // Brackets:
    // 10412 * 0.01 = 104.12
    // (24684 - 10412) * 0.02 = 14272 * 0.02 = 285.44
    // (38959 - 24684) * 0.04 = 14275 * 0.04 = 571
    // (54081 - 38959) * 0.06 = 15122 * 0.06 = 907.32
    // (68350 - 54081) * 0.08 = 14269 * 0.08 = 1141.52
    // (150000 - 68350) * 0.093 = 81650 * 0.093 = 7593.45
    // Total = 104.12 + 285.44 + 571 + 907.32 + 1141.52 + 7593.45 = 10602.85
    expect(caResult.tax).toBeCloseTo(-10602.85, 2);

    // NY with NYC local tax of 3.877% should have progressive state tax + local flat tax (negative)
    const nycResult = calculateAdjustedValue({
      compensation: { baseSalary: 150000 },
      location: { city: "New York", state: "NY" },
    });
    // Expected NY progressive tax computation for 150000:
    // Brackets:
    // 8500 * 0.04 = 340
    // (11700 - 8500) * 0.045 = 3200 * 0.045 = 144
    // (13900 - 11700) * 0.0525 = 2200 * 0.0525 = 115.5
    // (21400 - 13900) * 0.059 = 7500 * 0.059 = 442.5
    // (80650 - 21400) * 0.0585 = 59250 * 0.0585 = 3466.125
    // (150000 - 80650) * 0.0625 = 69350 * 0.0625 = 4334.375
    // Total state = 340 + 144 + 115.5 + 442.5 + 3466.125 + 4334.375 = 8842.5
    // Local NYC tax = 150000 * 0.03877 = 5815.5
    // Total drag = 8842.5 + 5815.5 = 14658
    expect(nycResult.tax).toBeCloseTo(-14658, 2);
  });

  it("calculates cost of living drag/premium correctly", () => {
    // colIndex > 100 => negative COL adjustment
    const highCol = calculateAdjustedValue({
      compensation: { baseSalary: 100000 },
      location: { colIndex: 120 },
    });
    expect(highCol.costOfLiving).toBe(-20000); // -100000 * 0.20

    // colIndex < 100 => positive COL adjustment
    const lowCol = calculateAdjustedValue({
      compensation: { baseSalary: 100000 },
      location: { colIndex: 85 },
    });
    expect(lowCol.costOfLiving).toBe(15000); // -100000 * -0.15 = 15000

    // colIndex === 100 => 0 COL adjustment
    const baselineCol = calculateAdjustedValue({
      compensation: { baseSalary: 100000 },
      location: { colIndex: 100 },
    });
    expect(baselineCol.costOfLiving).toBe(0);

    // colIndex missing => 0 COL adjustment
    const missingCol = calculateAdjustedValue({
      compensation: { baseSalary: 100000 },
      location: { colIndex: null },
    });
    expect(missingCol.costOfLiving).toBe(0);
  });

  it("guards against negative compensation in tax calculations", () => {
    const negativeComp = calculateAdjustedValue({
      compensation: {
        baseSalary: -50000,
        targetBonusValue: -5000,
      },
      location: {
        state: "CA",
        colIndex: 120,
      },
    });

    expect(negativeComp.grossPackage).toBe(-55000);
    expect(negativeComp.tax).toBe(0); // Tax drag is 0, not a positive offset
  });
});

describe("computeWeightedAdjustedValue", () => {
  const offer = {
    grossPackage: 100000,
    taxDrag: -5000,
    colDelta: -10000,
    benefitsValue: 8000,
    flexCommuteValue: 2000,
    roleGrowthValue: 3000,
    healthcareFamilyValue: 1000,
    qolValue: -2000,
  };

  it("with equal weights equals unweighted adjusted value", () => {
    const equalWeights = createDefaultWeights();
    const weighted = computeWeightedAdjustedValue(offer, equalWeights);
    const unweighted =
      100000 - 5000 - 10000 + 8000 + 2000 + 3000 + 1000 - 2000;
    expect(weighted).toBeCloseTo(unweighted, 0);
  });

  it("zero weight on locationCOL removes tax and COL impact", () => {
    const weights: PriorityWeights = {
      ...createDefaultWeights(),
      locationCOL: 0,
    };
    const result = computeWeightedAdjustedValue(offer, weights);
    const expected = 100000 + 8000 + 2000 + 3000 + 1000 - 2000;
    expect(result).toBeCloseTo(expected, 0);
  });

  it("doubling benefits weight amplifies benefit impact", () => {
    const defaultWeights = createDefaultWeights();
    const baseResult = computeWeightedAdjustedValue(offer, defaultWeights);
    const doubledBenefits: PriorityWeights = {
      ...defaultWeights,
      benefits: defaultWeights.benefits * 2,
    };
    const weightedResult = computeWeightedAdjustedValue(
      offer,
      doubledBenefits
    );
    expect(weightedResult).toBeGreaterThan(baseResult);
  });

  it("works with default weights when none provided", () => {
    const result = computeWeightedAdjustedValue(offer);
    const unweighted =
      100000 - 5000 - 10000 + 8000 + 2000 + 3000 + 1000 - 2000;
    expect(result).toBeCloseTo(unweighted, 0);
  });
});
