export function StaleBanner({ onRerun }: { onRerun?: () => void }) {
  return (
    <div className="rounded-xl border border-brand-gold/30 bg-brand-gold/10 px-4 py-3">
      <p className="text-sm font-medium text-brand-gold-soft">
        Inputs changed since this report
      </p>
      <p className="mt-1 text-xs text-brand-muted">
        Offer details or priorities were updated after this report was generated. Rerun a full
        report for up-to-date rankings and narrative.
      </p>
      {onRerun ? (
        <button
          type="button"
          onClick={onRerun}
          className="mt-3 rounded-full border border-brand-gold/40 bg-brand-gold/15 px-4 py-1.5 text-xs font-semibold text-brand-gold transition-colors hover:bg-brand-gold/25"
        >
          Rerun full report
        </button>
      ) : null}
    </div>
  );
}
