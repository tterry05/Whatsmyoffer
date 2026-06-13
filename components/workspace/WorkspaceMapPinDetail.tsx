"use client";

interface WorkspaceMapPinDetailProps {
  company: string;
  title: string;
  city: string;
  state: string;
  rank: number;
  rankLabel?: string;
  showExactValue: boolean;
  adjustedValue?: number | null;
  onClose: () => void;
  onEdit?: () => void;
}

export function WorkspaceMapPinDetail({
  company,
  title,
  city,
  state,
  rank,
  rankLabel,
  showExactValue,
  adjustedValue,
  onClose,
  onEdit,
}: WorkspaceMapPinDetailProps) {
  const location =
    city.toLowerCase() === "remote" ? "Remote" : [city, state].filter(Boolean).join(", ");

  return (
    <div
      className="animate-in fade-in slide-in-from-bottom-2 rounded-2xl border border-brand-gold/30 bg-[#0a0c10]/95 p-4 shadow-2xl backdrop-blur-md duration-300"
      data-testid="map-pin-detail"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-gold">
            #{rank} {rankLabel ?? "offer"}
          </p>
          <p className="mt-1 font-display text-lg text-brand-text">{company}</p>
          {title ? <p className="text-sm text-brand-muted">{title}</p> : null}
          <p className="mt-1 text-xs text-brand-muted">{location}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full border border-white/10 px-2 py-1 text-xs text-brand-muted hover:text-brand-text"
          aria-label="Close pin detail"
        >
          ✕
        </button>
      </div>
      <div className="mt-3 rounded-xl border border-white/8 bg-black/30 px-3 py-2">
        {showExactValue && adjustedValue != null ? (
          <p className="font-mono text-xl font-semibold text-brand-gold">
            ${adjustedValue.toLocaleString()}
            <span className="ml-1 text-xs font-normal text-brand-muted">adj. / yr</span>
          </p>
        ) : (
          <p className="text-sm text-brand-muted">
            Adjusted value locked — unlock Decision Pass for exact $
          </p>
        )}
      </div>
      {onEdit ? (
        <button
          type="button"
          onClick={onEdit}
          className="mt-3 w-full rounded-full border border-white/10 px-3 py-2 text-sm text-brand-teal hover:border-brand-teal/40"
        >
          Edit offer
        </button>
      ) : null}
    </div>
  );
}
