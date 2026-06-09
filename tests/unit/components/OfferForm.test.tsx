import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { OfferForm } from "@/components/workspace/OfferForm";

describe("OfferForm", () => {
  it("renders form fields for company, title, city, state", () => {
    render(<OfferForm onSave={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByPlaceholderText(/company name/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/title/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/city/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/state/i)).toBeInTheDocument();
  });

  it("shows save and cancel buttons", () => {
    render(<OfferForm onSave={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByText(/save offer/i)).toBeInTheDocument();
    expect(screen.getByText(/cancel/i)).toBeInTheDocument();
  });

  it("disables save when company name is empty", () => {
    render(<OfferForm onSave={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByText(/save offer/i)).toBeDisabled();
  });

  it("calls onSave with form data", () => {
    const onSave = vi.fn();
    render(<OfferForm onSave={onSave} onCancel={vi.fn()} />);
    fireEvent.change(screen.getByPlaceholderText(/company name/i), {
      target: { value: "Acme Corp" },
    });
    fireEvent.change(screen.getByPlaceholderText(/base salary/i), {
      target: { value: "150000" },
    });
    fireEvent.click(screen.getByText(/save offer/i));
    expect(onSave).toHaveBeenCalled();
  });

  it("calls onCancel when cancel clicked", () => {
    const onCancel = vi.fn();
    render(<OfferForm onSave={vi.fn()} onCancel={onCancel} />);
    fireEvent.click(screen.getByText(/cancel/i));
    expect(onCancel).toHaveBeenCalled();
  });

  it("shows edit title when initialData provided", () => {
    render(
      <OfferForm
        onSave={vi.fn()}
        onCancel={vi.fn()}
        initialData={{ companyName: "Acme Corp" }}
      />
    );
    expect(screen.getByText(/edit offer/i)).toBeInTheDocument();
  });

  it("pre-fills form with initialData", () => {
    render(
      <OfferForm
        onSave={vi.fn()}
        onCancel={vi.fn()}
        initialData={{ companyName: "Acme Corp", baseSalary: 150000 }}
      />
    );
    const nameInput = screen.getByPlaceholderText(/company name/i) as HTMLInputElement;
    expect(nameInput.value).toBe("Acme Corp");
  });
});
