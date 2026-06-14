import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { OfferCard } from "@/components/workspace/OfferCard";

const mockOffer = {
  id: "offer-1",
  company: "Acme Corp",
  title: "Senior Engineer",
  city: "San Francisco",
  state: "CA",
  baseSalary: 150000,
  adjustedValue: 142300,
  rank: 1,
  isCurrentJob: true,
};

describe("OfferCard", () => {
  it("renders company, title, and location", () => {
    render(
      <OfferCard
        offer={mockOffer}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        isFirst={true}
        isLast={false}
      />
    );
    expect(screen.getByText("Acme Corp")).toBeInTheDocument();
    expect(screen.getByText("Senior Engineer")).toBeInTheDocument();
    expect(screen.getByText(/San Francisco, CA/)).toBeInTheDocument();
  });

  it("renders adjusted value with rank badge", () => {
    render(
      <OfferCard
        offer={mockOffer}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        isFirst={true}
        isLast={false}
      />
    );
    expect(screen.getByText("$142,300")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
  });

  it("shows current job badge", () => {
    render(
      <OfferCard
        offer={mockOffer}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        isFirst={true}
        isLast={false}
      />
    );
    expect(screen.getByText(/current job/i)).toBeInTheDocument();
  });

  it("hides move up when isFirst", () => {
    render(
      <OfferCard
        offer={mockOffer}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        isFirst={true}
        isLast={false}
      />
    );
    expect(screen.queryByLabelText(/move up/i)).not.toBeInTheDocument();
  });

  it("hides move down when isLast", () => {
    render(
      <OfferCard
        offer={mockOffer}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        isFirst={false}
        isLast={true}
      />
    );
    expect(screen.queryByLabelText(/move down/i)).not.toBeInTheDocument();
  });

  it("calls onEdit when edit clicked", () => {
    const onEdit = vi.fn();
    render(
      <OfferCard
        offer={mockOffer}
        onEdit={onEdit}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        isFirst={true}
        isLast={false}
      />
    );
    fireEvent.click(screen.getByLabelText(/edit/i));
    expect(onEdit).toHaveBeenCalledWith("offer-1");
  });
});
