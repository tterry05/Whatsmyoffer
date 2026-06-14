import { describe, expect, it } from "vitest";
import { validatePassword } from "@/lib/auth/password-policy";

describe("validatePassword", () => {
  it("accepts a password that meets all requirements", () => {
    expect(validatePassword("Abcdef1!")).toEqual({ ok: true });
  });

  it("rejects passwords shorter than 8 characters", () => {
    expect(validatePassword("Ab1!")).toEqual({
      ok: false,
      message: "Password must be at least 8 characters.",
    });
  });

  it("requires an uppercase letter", () => {
    expect(validatePassword("abcdef1!")).toEqual({
      ok: false,
      message: "Password must include at least one uppercase letter.",
    });
  });

  it("requires a lowercase letter", () => {
    expect(validatePassword("ABCDEF1!")).toEqual({
      ok: false,
      message: "Password must include at least one lowercase letter.",
    });
  });

  it("requires a symbol from the allowed set", () => {
    expect(validatePassword("Abcdef12")).toEqual({
      ok: false,
      message:
        "Password must include at least one symbol (for example ! @ # $ % ^ & *).",
    });
  });
});
