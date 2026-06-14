import { describe, expect, it } from "vitest";
import { buildContentSecurityPolicy } from "@/lib/security/content-security-policy";

describe("buildContentSecurityPolicy", () => {
  it("includes supabase connect-src", () => {
    const csp = buildContentSecurityPolicy({
      siteUrl: "https://whatsmyoffer.com",
      supabaseUrl: "https://abc.supabase.co",
    });
    expect(csp).toContain("connect-src 'self' https://abc.supabase.co wss://abc.supabase.co");
  });

  it("includes frame-ancestors none", () => {
    const csp = buildContentSecurityPolicy({
      siteUrl: "https://whatsmyoffer.com",
      supabaseUrl: "https://abc.supabase.co",
    });
    expect(csp).toContain("frame-ancestors 'none'");
  });

  it("allows stripe checkout form-action", () => {
    const csp = buildContentSecurityPolicy({
      siteUrl: "https://whatsmyoffer.com",
      supabaseUrl: "https://abc.supabase.co",
    });
    expect(csp).toContain("form-action 'self' https://checkout.stripe.com");
  });

  it("includes hCaptcha sources when enabled", () => {
    const csp = buildContentSecurityPolicy({
      siteUrl: "https://whatsmyoffer.com",
      supabaseUrl: "https://abc.supabase.co",
      hcaptchaEnabled: true,
    });
    expect(csp).toContain("https://js.hcaptcha.com");
    expect(csp).toContain("frame-src 'self' https://newassets.hcaptcha.com");
    expect(csp).toContain("https://hcaptcha.com");
  });
});
