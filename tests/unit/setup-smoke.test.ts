import { describe, expect, it } from "vitest";

describe("test setup", () => {
  it("provides browser matchMedia polyfill", () => {
    expect(window.matchMedia("(min-width: 768px)").matches).toBe(false);
  });
});
