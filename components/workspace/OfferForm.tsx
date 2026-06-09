"use client";

import { useState } from "react";

interface OfferFormData {
  companyName: string;
  title?: string;
  city?: string;
  state?: string;
  baseSalary?: number;
  signingBonus?: number;
  equityAnnualizedValue?: number;
  isCurrentJob?: boolean;
}

interface OfferFormProps {
  onSave: (data: OfferFormData) => void;
  onCancel: () => void;
  initialData?: Partial<OfferFormData>;
  isSaving?: boolean;
}

export function OfferForm({ onSave, onCancel, initialData, isSaving }: OfferFormProps) {
  const [form, setForm] = useState({
    companyName: initialData?.companyName ?? "",
    title: initialData?.title ?? "",
    city: initialData?.city ?? "",
    state: initialData?.state ?? "",
    baseSalary: initialData?.baseSalary?.toString() ?? "",
    signingBonus: initialData?.signingBonus?.toString() ?? "",
    equityAnnualizedValue: initialData?.equityAnnualizedValue?.toString() ?? "",
    isCurrentJob: initialData?.isCurrentJob ?? false,
  });

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-brand-surface-2 px-3 py-2 text-sm text-brand-text placeholder:text-brand-muted focus:border-brand-gold/40 focus:outline-none";

  function handleSave() {
    onSave({
      companyName: form.companyName.trim(),
      title: form.title || undefined,
      city: form.city || undefined,
      state: form.state || undefined,
      baseSalary: form.baseSalary ? Number(form.baseSalary) : undefined,
      signingBonus: form.signingBonus ? Number(form.signingBonus) : undefined,
      equityAnnualizedValue: form.equityAnnualizedValue
        ? Number(form.equityAnnualizedValue)
        : undefined,
      isCurrentJob: form.isCurrentJob,
    });
  }

  return (
    <div className="space-y-4 rounded-xl border border-white/8 bg-brand-surface-2/30 p-4">
      <p className="text-sm font-medium text-brand-text">
        {initialData ? "Edit offer" : "Add offer"}
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <input
          className={inputClass}
          placeholder="Company name *"
          value={form.companyName}
          onChange={(e) => setForm({ ...form, companyName: e.target.value })}
        />
        <input
          className={inputClass}
          placeholder="Title"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
        <input
          className={inputClass}
          placeholder="City"
          value={form.city}
          onChange={(e) => setForm({ ...form, city: e.target.value })}
        />
        <input
          className={inputClass}
          placeholder="State (2-letter)"
          maxLength={2}
          value={form.state}
          onChange={(e) => setForm({ ...form, state: e.target.value.toUpperCase() })}
        />
        <input
          className={inputClass}
          placeholder="Base salary"
          type="number"
          value={form.baseSalary}
          onChange={(e) => setForm({ ...form, baseSalary: e.target.value })}
        />
        <input
          className={inputClass}
          placeholder="Signing bonus"
          type="number"
          value={form.signingBonus}
          onChange={(e) => setForm({ ...form, signingBonus: e.target.value })}
        />
        <input
          className={inputClass}
          placeholder="Equity (annualized)"
          type="number"
          value={form.equityAnnualizedValue}
          onChange={(e) => setForm({ ...form, equityAnnualizedValue: e.target.value })}
        />
        <label className="flex items-center gap-2 text-sm text-brand-muted">
          <input
            type="checkbox"
            checked={form.isCurrentJob}
            onChange={(e) => setForm({ ...form, isCurrentJob: e.target.checked })}
            className="rounded border-white/20"
          />
          Current job (Offer 0)
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving || !form.companyName.trim()}
          className="rounded-full border border-brand-gold/30 bg-brand-gold/15 px-4 py-2 text-sm font-semibold text-brand-gold disabled:opacity-50"
        >
          {isSaving ? "Saving..." : initialData ? "Update offer" : "Save offer"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full border border-white/10 px-4 py-2 text-sm text-brand-muted"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
