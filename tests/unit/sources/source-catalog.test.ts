import { describe, expect, it } from "vitest";
import { ENRICHMENT_SOURCE_REGISTRY } from "@/lib/enrichment/source-registry";
import { resolveSourceRef } from "@/lib/sources/source-catalog";

describe("source-catalog", () => {
  it("resolves every enrichment registry id", () => {
    for (const entry of ENRICHMENT_SOURCE_REGISTRY) {
      const ref = resolveSourceRef(entry.id);
      expect(ref.id).toBe(entry.id);
      expect(ref.label.length).toBeGreaterThan(3);
      expect(ref.confidence).toBe("verified");
    }
  });

  it("resolves legacy tax fallback", () => {
    const ref = resolveSourceRef("legacy-state-brackets");
    expect(ref.label).toMatch(/legacy/i);
    expect(ref.confidence).toBe("degraded");
  });

  it("falls back for unknown provider strings", () => {
    const ref = resolveSourceRef("unknown-provider-xyz");
    expect(ref.label).toBe("unknown-provider-xyz");
    expect(ref.confidence).toBe("degraded");
  });

  it("resolves google-distance-matrix alias to Maps commute", () => {
    const ref = resolveSourceRef("google-distance-matrix");
    expect(ref.id).toBe("google-maps-commute");
    expect(ref.url).toContain("google.com");
  });
});
