import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { OfferSidebar } from "@/components/workspace/OfferSidebar";

const mockOffers = [
  {
    id: "1",
    company: "Acme Corp",
    title: "Senior Engineer",
    city: "San Francisco",
    state: "CA",
    baseSalary: 150000,
    adjustedValue: 142300,
    rank: 1,
    isCurrentJob: true,
  },
  {
    id: "2",
    company: "Beta Inc",
    title: "Staff Engineer",
    city: "Austin",
    state: "TX",
    baseSalary: 130000,
    adjustedValue: 126780,
    rank: 2,
    isCurrentJob: false,
  },
];

describe("OfferSidebar", () => {
  it("renders all offers", () => {
    render(
      <OfferSidebar
        offers={mockOffers}
        selectedOfferId={null}
        onSelectOffer={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        onAddOffer={vi.fn()}
      />
    );
    expect(screen.getByText("Acme Corp")).toBeInTheDocument();
    expect(screen.getByText("Beta Inc")).toBeInTheDocument();
  });

  it("shows add offer button", () => {
    render(
      <OfferSidebar
        offers={mockOffers}
        selectedOfferId={null}
        onSelectOffer={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        onAddOffer={vi.fn()}
      />
    );
    expect(screen.getByText(/add offer/i)).toBeInTheDocument();
  });

  it("calls onAddOffer when add button clicked", () => {
    const onAddOffer = vi.fn();
    render(
      <OfferSidebar
        offers={mockOffers}
        selectedOfferId={null}
        onSelectOffer={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        onAddOffer={onAddOffer}
      />
    );
    fireEvent.click(screen.getByText(/add offer/i));
    expect(onAddOffer).toHaveBeenCalled();
  });

  it("shows offer count", () => {
    render(
      <OfferSidebar
        offers={mockOffers}
        selectedOfferId={null}
        onSelectOffer={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        onAddOffer={vi.fn()}
      />
    );
    expect(screen.getByText(/2 offers/i)).toBeInTheDocument();
  });

  it("handles empty offers list", () => {
    render(
      <OfferSidebar
        offers={[]}
        selectedOfferId={null}
        onSelectOffer={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        onAddOffer={vi.fn()}
      />
    );
    expect(screen.getByText(/no offers yet/i)).toBeInTheDocument();
  });
});
