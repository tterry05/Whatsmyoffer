import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("@/components/workspace/AppSignOutButton", () => ({
  AppSignOutButton: () => <button type="button">Sign out</button>,
}));

import AppLayout from "@/app/(app)/layout";

describe("AppLayout", () => {
  it("includes Privacy nav link", () => {
    render(
      <AppLayout>
        <div>child</div>
      </AppLayout>
    );
    expect(screen.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/privacy");
  });
});
