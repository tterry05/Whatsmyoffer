interface SourcesAppendixEntry {
  label: string;
  url?: string;
  categories: string[];
}

interface SourcesAppendixProps {
  appendix?: SourcesAppendixEntry[];
  methodology?: {
    adjustedValueFormula?: string;
    disclaimer?: string;
  };
}

/**
 * Renders a deduplicated sources appendix with external links and methodology disclaimer.
 */
export function SourcesAppendix({ appendix, methodology }: SourcesAppendixProps) {
  if (!appendix || appendix.length === 0) return null;

  return (
    <section className="surface rounded-2xl p-5">
      <h2 className="font-display text-lg text-brand-text">Data sources</h2>
      <ul className="mt-4 space-y-3">
        {appendix.map((entry) => (
          <li key={entry.label} className="text-sm">
            {entry.url ? (
              <a
                href={entry.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand-gold underline decoration-dotted underline-offset-2 hover:decoration-solid"
              >
                {entry.label}
              </a>
            ) : (
              <span className="text-brand-text">{entry.label}</span>
            )}
            <span className="ml-2 text-xs text-brand-muted">
              {entry.categories.join(", ")}
            </span>
          </li>
        ))}
      </ul>

      {methodology?.adjustedValueFormula ? (
        <div className="mt-5">
          <h3 className="text-xs font-semibold uppercase text-brand-muted">Formula</h3>
          <p className="mt-1 text-xs text-brand-muted/80">
            {methodology.adjustedValueFormula}
          </p>
        </div>
      ) : null}

      {methodology?.disclaimer ? (
        <div className="mt-4 border-t border-white/8 pt-4">
          <p className="text-xs leading-relaxed text-brand-muted/60">
            {methodology.disclaimer}
          </p>
        </div>
      ) : null}
    </section>
  );
}
