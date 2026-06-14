import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PrivacyNotice } from "@/components/privacy/PrivacyNotice";
import { PARSE_PRIVACY_NOTICE } from "@/lib/copy/privacy";

describe("PrivacyNotice", () => {
  it("renders title, body, and policy link", () => {
    render(
      <PrivacyNotice
        title={PARSE_PRIVACY_NOTICE.title}
        body={PARSE_PRIVACY_NOTICE.body}
        policyHref={PARSE_PRIVACY_NOTICE.policyHref}
        policyLabel={PARSE_PRIVACY_NOTICE.policyLabel}
      />
    );
    expect(screen.getByText(PARSE_PRIVACY_NOTICE.title)).toBeInTheDocument();
    expect(screen.getByText(/do not store/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: PARSE_PRIVACY_NOTICE.policyLabel })).toBeInTheDocument();
  });
});
