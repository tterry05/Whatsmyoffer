import type { OfferFieldState } from "@/lib/offers/field-values";

const STYLES: Record<OfferFieldState, string> = {
  known: "border-brand-teal/30 bg-brand-teal/10 text-brand-teal",
  unknown: "border-white/15 bg-white/5 text-brand-muted",
  needs_review: "border-brand-gold/30 bg-brand-gold/10 text-brand-gold-soft",
};

const LABELS: Record<OfferFieldState, string> = {
  known: "Known",
  unknown: "Unknown",
  needs_review: "Needs review",
};

export function FieldStateBadge({ state }: { state: OfferFieldState }) {
  return (
    <span
      className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${STYLES[state]}`}
    >
      {LABELS[state]}
    </span>
  );
}
