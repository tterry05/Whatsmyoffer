import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@supabase/ssr", () => ({
  createBrowserClient: () => ({
    auth: {
      signInWithPassword: vi.fn(),
      signInWithOAuth: vi.fn(),
    },
  }),
}));

vi.mock("@/lib/supabase/client-config", () => ({
  getBrowserSupabaseConfig: () => ({ url: "https://test.supabase.co", anonKey: "anon" }),
}));

vi.mock("./actions", () => ({
  signUpWithPasswordAction: vi.fn(),
}));

vi.mock("@/components/auth/HcaptchaWidget", () => ({
  HcaptchaWidget: () => null,
}));

import LoginPage from "@/app/(app)/login/page";

describe("LoginPage privacy", () => {
  it("shows privacy trust strip", async () => {
    render(<LoginPage />);
    const strips = await screen.findAllByTestId("privacy-trust-strip");
    expect(strips.length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/privacy");
  });
});
