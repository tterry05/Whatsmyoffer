import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PrivacyTrustStrip } from "@/components/privacy/PrivacyTrustStrip";

describe("PrivacyTrustStrip", () => {
  it("renders trust bullets and privacy link", () => {
    render(<PrivacyTrustStrip />);
    expect(screen.getByText(/Private to your account/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /privacy/i })).toHaveAttribute("href", "/privacy");
  });
});
