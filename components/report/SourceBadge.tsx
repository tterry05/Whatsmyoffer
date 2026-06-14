import type { DataSourceRef } from "@/lib/sources/types";

interface SourceBadgeProps {
  source: DataSourceRef;
  compact?: boolean;
}

/**
 * Renders a source citation badge with label, optional link, and confidence indicator.
 * Muted style when confidence is not "verified".
 */
export function SourceBadge({ source, compact }: SourceBadgeProps) {
  const isVerified = source.confidence === "verified";
  const isUserProvided = source.confidence === "user-provided";

  if (compact) {
    const content = (
      <>
        {source.label}
        {!isVerified ? " ⚠" : null}
      </>
    );
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${
          isVerified
            ? "bg-brand-teal/10 text-brand-teal"
            : "bg-brand-rose/10 text-brand-rose/90"
        }`}
        title={source.label}
      >
        {source.url ? (
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-dotted underline-offset-2 hover:decoration-solid"
          >
            {content}
          </a>
        ) : (
          content
        )}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs ${
        isVerified
          ? "bg-brand-teal/10 text-brand-teal"
          : isUserProvided
            ? "bg-white/5 text-brand-muted"
            : "bg-brand-rose/10 text-brand-rose/90"
      }`}
    >
      {source.url ? (
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-dotted underline-offset-2 hover:decoration-solid"
        >
          {source.label}
        </a>
      ) : (
        <span>{source.label}</span>
      )}
      {source.datasetVintage ? (
        <span className="text-[10px] opacity-70">({source.datasetVintage})</span>
      ) : null}
      {!isVerified ? (
        <span className="text-[10px] opacity-70">
          {isUserProvided ? "— you provided this" : "— degraded"}
        </span>
      ) : null}
    </span>
  );
}
