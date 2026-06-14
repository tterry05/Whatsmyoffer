import {
  PRIORITY_CATEGORIES,
  createDefaultWeights,
  type PriorityWeights,
} from "@/lib/math/priority-weights";

export const PRIORITY_WEIGHTS_SCHEMA_VERSION = 2;

export function parseWorkspacePriorityWeights(raw: unknown): PriorityWeights {
  if (!raw || typeof raw !== "object") {
    return createDefaultWeights();
  }

  const obj = raw as Record<string, unknown>;

  if (obj.schemaVersion === PRIORITY_WEIGHTS_SCHEMA_VERSION && obj.weights) {
    return normalizePartialWeights(obj.weights);
  }

  return createDefaultWeights();
}

function normalizePartialWeights(raw: unknown): PriorityWeights {
  const weights = createDefaultWeights();
  if (!raw || typeof raw !== "object") {
    return weights;
  }

  const partial = raw as Record<string, unknown>;
  for (const key of PRIORITY_CATEGORIES) {
    const value = partial[key];
    if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
      weights[key] = value;
    }
  }

  return weights;
}

export function serializeWorkspacePriorityWeights(
  weights: PriorityWeights
): { schemaVersion: number; weights: PriorityWeights } {
  return {
    schemaVersion: PRIORITY_WEIGHTS_SCHEMA_VERSION,
    weights,
  };
}
