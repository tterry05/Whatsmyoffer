import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { PrioritySliders } from "@/components/workspace/PrioritySliders";
import { createDefaultWeights } from "@/lib/math/priority-weights";

describe("PrioritySliders", () => {
  it("renders all 8 category labels", () => {
    const weights = createDefaultWeights();
    render(<PrioritySliders weights={weights} onChange={vi.fn()} />);
    expect(screen.getByText("Compensation")).toBeInTheDocument();
    expect(screen.getByText("Benefits")).toBeInTheDocument();
    expect(screen.getByText("Work Structure")).toBeInTheDocument();
    expect(screen.getByText("Location & COL")).toBeInTheDocument();
    expect(screen.getByText("Commute")).toBeInTheDocument();
    expect(screen.getByText("Role & Growth")).toBeInTheDocument();
    expect(screen.getByText("Healthcare & Family")).toBeInTheDocument();
    expect(screen.getByText("Quality of Life")).toBeInTheDocument();
  });

  it("renders weight percentages", () => {
    const weights = createDefaultWeights();
    render(<PrioritySliders weights={weights} onChange={vi.fn()} />);
    const elements = screen.getAllByText("13%");
    expect(elements).toHaveLength(8);
  });

  it("calls onChange when slider adjusted", () => {
    const onChange = vi.fn();
    const weights = createDefaultWeights();
    render(<PrioritySliders weights={weights} onChange={onChange} />);
    const sliders = screen.getAllByRole("slider");
    fireEvent.change(sliders[0], { target: { value: "50" } });
    expect(onChange).toHaveBeenCalled();
  });

  it("does not claim drag-to-reorder (not implemented yet)", () => {
    const weights = createDefaultWeights();
    render(<PrioritySliders weights={weights} onChange={vi.fn()} />);
    expect(screen.queryByText(/drag to reorder/i)).not.toBeInTheDocument();
  });
});
