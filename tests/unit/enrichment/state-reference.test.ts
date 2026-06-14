import { describe, expect, it } from "vitest";
import {
  US_STATE_CODES,
  buildHealthcareAccessPayload,
  buildQualityOfLifeComposite,
  getStateReference,
} from "@/lib/enrichment/ingest/bulk-reference-data";

describe("state reference bulk data", () => {
  it("includes all 50 US states", () => {
    expect(US_STATE_CODES).toHaveLength(50);
    expect(US_STATE_CODES).toContain("CA");
    expect(US_STATE_CODES).toContain("NY");
    expect(US_STATE_CODES).toContain("TX");
  });

  it("keeps scores within expected ranges", () => {
    for (const state of US_STATE_CODES) {
      const ref = getStateReference(state);
      expect(ref).not.toBeNull();
      expect(ref!.healthcareAccessScore).toBeGreaterThanOrEqual(40);
      expect(ref!.healthcareAccessScore).toBeLessThanOrEqual(100);
      expect(ref!.crimeIndex).toBeGreaterThan(0);
      expect(ref!.schoolQualityIndex).toBeGreaterThanOrEqual(50);
      expect(ref!.schoolQualityIndex).toBeLessThanOrEqual(100);
    }
  });

  it("builds healthcare and QoL payloads from seeds", () => {
    const healthcare = buildHealthcareAccessPayload("MA");
    expect(healthcare?.healthcareAccessScore).toBeGreaterThan(85);

    const qol = buildQualityOfLifeComposite("MA", { city: "Boston" });
    expect(qol?.compositeScore).toBeTypeOf("number");
    expect(qol?.city).toBe("Boston");
    expect(qol?.state).toBe("MA");
  });
});
