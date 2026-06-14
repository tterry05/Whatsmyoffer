import { describe, expect, it } from "vitest";
import { confirmOfferField, normalizeOfferField } from "@/lib/offers/field-values";

describe("parse confirm workflow helpers", () => {
  it("marks inferred fields as needs_review until confirmed", () => {
    const inferred = normalizeOfferField({
      value: 60,
      state: "needs_review",
      source: "parsed",
      confidence: 0.55,
    });
    expect(inferred.state).toBe("needs_review");

    const confirmed = confirmOfferField(inferred);
    expect(confirmed.state).toBe("known");
    expect(confirmed.source).toBe("manual");
    expect(confirmed.reviewedAt).toBeTruthy();
  });

  it("keeps unknown distinct from zero", () => {
    const unknown = normalizeOfferField({ value: null, state: "unknown", source: "parsed" });
    const zero = normalizeOfferField({ value: 0, state: "known", source: "manual" });
    expect(unknown.state).toBe("unknown");
    expect(zero.value).toBe(0);
  });
});
