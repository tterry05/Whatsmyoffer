import { describe, it, expect } from "vitest";
import { mapPinProfiles, getAdjustedValue } from "@/lib/map-data";
import { personas } from "@/lib/data";

function parseDisplayedValue(value: string): number {
  const normalized = value.replace(/[$,k]/gi, "").trim();
  const numeric = Number(normalized);
  return value.toLowerCase().includes("k") ? numeric * 1000 : numeric;
}

describe("demo map math reconciliation", () => {
  it("reconciles all persona pins with map profile math", () => {
    let pinCount = 0;

    for (const persona of personas) {
      const profiles = mapPinProfiles[persona.id];
      expect(profiles).toBeDefined();

      for (const pin of persona.pins) {
        pinCount += 1;
        const profile = profiles[pin.label];
        expect(profile).toBeDefined();

        const computed = getAdjustedValue(profile);
        const displayed = parseDisplayedValue(pin.value);
        expect(Math.abs(computed - displayed)).toBeLessThanOrEqual(100);
      }
    }

    expect(pinCount).toBe(23);
    console.log("All 23 pins reconcile. ✅");
  });
});
