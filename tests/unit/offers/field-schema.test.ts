import { describe, expect, it } from "vitest";
import { OfferFieldValuesSchema } from "@/lib/offers/field-schema";

describe("offer field schema validation", () => {
  it("validates a correct field values map", () => {
    const validData = {
      schemaVersion: 1,
      fields: {
        baseSalary: {
          value: 120000,
          state: "known",
          source: "parsed",
          confidence: 0.9,
          reviewedAt: "2026-06-06T15:00:00Z",
        },
        signOnBonus: {
          value: 10000,
          state: "needs_review",
          source: "enriched",
        },
        isRemote: {
          value: true,
          state: "known",
          source: "manual",
        },
        notes: {
          value: "some text",
          state: "known",
          source: "system",
        },
        equity: {
          value: null,
          state: "unknown",
          source: "parsed",
        },
      },
    };

    const result = OfferFieldValuesSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it("fails if schemaVersion is not a positive integer", () => {
    const dataWithZeroVersion = {
      schemaVersion: 0,
      fields: {},
    };
    const resultZero = OfferFieldValuesSchema.safeParse(dataWithZeroVersion);
    expect(resultZero.success).toBe(false);

    const dataWithNegativeVersion = {
      schemaVersion: -1,
      fields: {},
    };
    const resultNeg = OfferFieldValuesSchema.safeParse(dataWithNegativeVersion);
    expect(resultNeg.success).toBe(false);

    const dataWithFloatVersion = {
      schemaVersion: 1.5,
      fields: {},
    };
    const resultFloat = OfferFieldValuesSchema.safeParse(dataWithFloatVersion);
    expect(resultFloat.success).toBe(false);
  });

  it("fails if field value is an unsupported type", () => {
    const dataWithInvalidValue = {
      schemaVersion: 1,
      fields: {
        baseSalary: {
          value: { amount: 120000 }, // objects not allowed
          state: "known",
          source: "parsed",
        },
      },
    };

    const result = OfferFieldValuesSchema.safeParse(dataWithInvalidValue);
    expect(result.success).toBe(false);
  });

  it("fails if state is invalid", () => {
    const dataWithInvalidState = {
      schemaVersion: 1,
      fields: {
        baseSalary: {
          value: 120000,
          state: "invalid_state_value",
          source: "parsed",
        },
      },
    };

    const result = OfferFieldValuesSchema.safeParse(dataWithInvalidState);
    expect(result.success).toBe(false);
  });

  it("fails if source is invalid", () => {
    const dataWithInvalidSource = {
      schemaVersion: 1,
      fields: {
        baseSalary: {
          value: 120000,
          state: "known",
          source: "invalid_source_value",
        },
      },
    };

    const result = OfferFieldValuesSchema.safeParse(dataWithInvalidSource);
    expect(result.success).toBe(false);
  });

  it("fails if required properties are missing", () => {
    const dataMissingState = {
      schemaVersion: 1,
      fields: {
        baseSalary: {
          value: 120000,
          source: "parsed",
        },
      },
    };
    const result = OfferFieldValuesSchema.safeParse(dataMissingState);
    expect(result.success).toBe(false);
  });
});
