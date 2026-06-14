export type OfferFieldValue = number | string | boolean | null;
export type OfferFieldState = "known" | "unknown" | "needs_review";
export type OfferFieldSource = "manual" | "parsed" | "enriched" | "system";

export interface OfferField {
  value: OfferFieldValue;
  state: OfferFieldState;
  source: OfferFieldSource;
  confidence?: number;
  reviewedAt?: string;
}

/**
 * Normalizes an offer field input, ensuring appropriate defaults and resolving state/source.
 */
export function normalizeOfferField(field: {
  value?: OfferFieldValue;
  state?: OfferFieldState;
  source?: OfferFieldSource;
  confidence?: number;
  reviewedAt?: string;
}): OfferField {
  const value = field.value !== undefined ? field.value : null;
  const state = field.state || (value === null ? "unknown" : "known");
  const source = field.source || "manual";

  const result: OfferField = {
    value,
    state,
    source,
  };

  if (field.confidence !== undefined) {
    result.confidence = field.confidence;
  }

  if (field.reviewedAt !== undefined) {
    result.reviewedAt = field.reviewedAt;
  }

  return result;
}

/**
 * Marks a field as reviewed/confirmed, updating its state to 'known', source to 'manual',
 * and attaching a reviewed timestamp.
 */
export function confirmOfferField(field: OfferField): OfferField {
  return {
    ...field,
    state: "known",
    source: "manual",
    reviewedAt: new Date().toISOString(),
  };
}
