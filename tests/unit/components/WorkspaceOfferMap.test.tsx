import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { WorkspaceOfferMap } from "@/components/workspace/WorkspaceOfferMap";

const mockOffers = [
  {
    id: "1",
    city: "San Francisco",
    state: "CA",
    company: "Acme Corp",
    title: "Senior Engineer",
    adjustedValue: 142300,
    rank: 1,
  },
  {
    id: "2",
    city: "Austin",
    state: "TX",
    company: "Beta Inc",
    title: "Staff Engineer",
    adjustedValue: 126780,
    rank: 2,
  },
];

describe("WorkspaceOfferMap", () => {
  it("shows empty state when no offers", () => {
    render(<WorkspaceOfferMap offers={[]} />);
    expect(
      screen.getByText(/add your first offer/i)
    ).toBeInTheDocument();
  });

  it("shows different message when offers exist but none geocoded", () => {
    const unlocatable = [
      { ...mockOffers[0], city: "UnknownCity", state: "ZZ" },
    ];
    render(<WorkspaceOfferMap offers={unlocatable} />);
    expect(
      screen.getByText(/unable to place/i)
    ).toBeInTheDocument();
  });
});
