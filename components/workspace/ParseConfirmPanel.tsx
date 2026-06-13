"use client";

import { FieldStateBadge } from "@/components/workspace/FieldStateBadge";
import { confirmOfferField, type OfferField } from "@/lib/offers/field-values";

export interface ParseConfirmField {
  key: string;
  label: string;
  field: OfferField;
}

interface ParseConfirmPanelProps {
  fields: ParseConfirmField[];
  onChange: (key: string, field: OfferField) => void;
  onConfirmAll: () => void;
}

export function ParseConfirmPanel({
  fields,
  onChange,
  onConfirmAll,
}: ParseConfirmPanelProps) {
  const needsReview = fields.filter((f) => f.field.state === "needs_review");

  if (fields.length === 0) {
    return null;
  }

  return (
    <div className="mt-4 space-y-3 rounded-xl border border-brand-gold/25 bg-brand-gold/5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-brand-gold">Review parsed fields</p>
        {needsReview.length > 0 ? (
          <button
            type="button"
            onClick={onConfirmAll}
            className="rounded-full border border-brand-gold/40 bg-brand-gold/15 px-3 py-1 text-xs font-semibold text-brand-gold"
          >
            Confirm all ({needsReview.length})
          </button>
        ) : null}
      </div>
      <ul className="space-y-2">
        {fields.map(({ key, label, field }) => (
          <li
            key={key}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/8 bg-black/20 px-3 py-2 text-sm"
          >
            <span className="text-brand-muted">{label}</span>
            <div className="flex items-center gap-2">
              <span className="text-brand-text">
                {field.value === null || field.value === undefined ? "—" : String(field.value)}
              </span>
              <FieldStateBadge state={field.state} />
              {field.state === "needs_review" ? (
                <button
                  type="button"
                  onClick={() => onChange(key, confirmOfferField(field))}
                  className="text-xs text-brand-teal hover:underline"
                >
                  Confirm
                </button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
