import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { StaleBanner } from "@/components/workspace/StaleBanner";

describe("StaleBanner", () => {
  it("renders stale warning text", () => {
    render(<StaleBanner />);
    expect(screen.getByText(/inputs changed since this report/i)).toBeInTheDocument();
  });

  it("renders rerun button when onRerun provided", () => {
    render(<StaleBanner onRerun={vi.fn()} />);
    expect(screen.getByRole("button", { name: /rerun full report/i })).toBeInTheDocument();
  });

  it("does not render rerun button when onRerun not provided", () => {
    render(<StaleBanner />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("calls onRerun when button clicked", () => {
    const onRerun = vi.fn();
    render(<StaleBanner onRerun={onRerun} />);
    fireEvent.click(screen.getByRole("button"));
    expect(onRerun).toHaveBeenCalled();
  });
});
