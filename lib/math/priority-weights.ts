export const PRIORITY_CATEGORIES = [
  "compensation",
  "benefits",
  "workStructure",
  "locationCOL",
  "commute",
  "roleGrowth",
  "healthcareFamily",
  "qualityOfLife",
] as const;

export type PriorityCategory = (typeof PRIORITY_CATEGORIES)[number];

export type PriorityWeights = Record<PriorityCategory, number>;

export const CATEGORY_META: Record<
  PriorityCategory,
  { label: string; description: string }
> = {
  compensation: {
    label: "Compensation",
    description:
      "Base salary, bonus, equity, signing bonus, commission, raise cadence",
  },
  benefits: {
    label: "Benefits",
    description:
      "Health premium, 401k match, dental/vision, HSA/FSA, life/disability",
  },
  workStructure: {
    label: "Work Structure",
    description:
      "PTO, remote/hybrid/in-person, expected hours, flexibility, sabbatical",
  },
  locationCOL: {
    label: "Location & COL",
    description:
      "Tax drag, cost of living delta, housing, food, transport indexes",
  },
  commute: {
    label: "Commute",
    description: "Commute time and cost, commuter benefits",
  },
  roleGrowth: {
    label: "Role & Growth",
    description:
      "Title, level, career trajectory, team size, brand/prestige, company stage",
  },
  healthcareFamily: {
    label: "Healthcare & Family",
    description:
      "Healthcare access, school quality, parental leave, childcare benefits",
  },
  qualityOfLife: {
    label: "Quality of Life",
    description:
      "Crime rate, air quality, walkability, culture, job security",
  },
};

export function createDefaultWeights(): PriorityWeights {
  const equal = 100 / PRIORITY_CATEGORIES.length;
  return Object.fromEntries(
    PRIORITY_CATEGORIES.map((k) => [k, equal])
  ) as PriorityWeights;
}

export function normalizeWeights(weights: PriorityWeights): PriorityWeights {
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  if (total === 0) {
    const equal = 1 / PRIORITY_CATEGORIES.length;
    return Object.fromEntries(
      PRIORITY_CATEGORIES.map((k) => [k, equal])
    ) as PriorityWeights;
  }
  return Object.fromEntries(
    PRIORITY_CATEGORIES.map((k) => [k, weights[k] / total])
  ) as PriorityWeights;
}

export function weightsToPercentages(
  weights: PriorityWeights
): PriorityWeights {
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  if (total === 0) {
    return createDefaultWeights();
  }
  return Object.fromEntries(
    PRIORITY_CATEGORIES.map((k) => [k, (weights[k] / total) * 100])
  ) as PriorityWeights;
}
