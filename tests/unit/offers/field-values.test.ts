import { describe, expect, it } from "vitest";
import { confirmOfferField, normalizeOfferField } from "@/lib/offers/field-values";

describe("offer field metadata", () => {
  it("keeps unknown numeric fields distinct from zero", () => {
    const field = normalizeOfferField({
      value: null,
      state: "unknown",
      source: "parsed",
      confidence: 0.2,
    });

    expect(field.value).toBeNull();
    expect(field.state).toBe("unknown");
  });

  it("allows explicit zero as a known value", () => {
    const field = normalizeOfferField({
      value: 0,
      state: "known",
      source: "manual",
    });

    expect(field.value).toBe(0);
    expect(field.state).toBe("known");
  });

  it("confirms a needs_review field with manual provenance", () => {
    const field = confirmOfferField({
      value: 120000,
      state: "needs_review",
      source: "parsed",
      confidence: 0.61,
    });

    expect(field.state).toBe("known");
    expect(field.source).toBe("manual");
    expect(field.reviewedAt).toEqual(expect.any(String));
  });
});
