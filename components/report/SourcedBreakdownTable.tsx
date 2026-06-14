import type { SourcedClaim } from "@/lib/sources/types";
import { SourceBadge } from "@/components/report/SourceBadge";

interface SourcedBreakdownTableProps {
  claims: SourcedClaim[];
}

const BREAKDOWN_SECTIONS = [
  "compensation",
  "tax",
  "cost_of_living",
  "benefits",
  "commute",
  "adjusted_value",
] as const;

const SECTION_LABELS: Record<string, string> = {
  compensation: "Compensation",
  tax: "Tax drag",
  cost_of_living: "Cost of living",
  benefits: "Benefits",
  commute: "Commute & flexibility",
  adjusted_value: "Adjusted value",
};

/**
 * Renders a breakdown table from sourced claims, showing Component | Amount | Source.
 */
export function SourcedBreakdownTable({ claims }: SourcedBreakdownTableProps) {
  const filtered = claims.filter((c) =>
    BREAKDOWN_SECTIONS.includes(c.section as (typeof BREAKDOWN_SECTIONS)[number])
  );

  if (filtered.length === 0) return null;

  return (
    <div className="mt-4">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-brand-muted">
            <th className="pb-2 font-medium">Component</th>
            <th className="pb-2 text-right font-medium">Amount</th>
            <th className="pb-2 pl-3 font-medium">Source</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((claim) => (
            <tr
              key={claim.id}
              className={`border-t border-white/8 ${
                claim.section === "adjusted_value"
                  ? "font-semibold text-brand-text"
                  : "text-brand-muted"
              }`}
            >
              <td className="py-2">
                {SECTION_LABELS[claim.section] ?? claim.label}
                {claim.degraded ? (
                  <span className="ml-1.5 text-[10px] text-brand-rose/70">(degraded)</span>
                ) : null}
              </td>
              <td className="py-2 text-right tabular-nums">
                {claim.displayValue ?? "—"}
              </td>
              <td className="py-2 pl-3">
                <SourceBadge source={claim.source} compact />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {filtered.some((c) => c.methodologyNote) ? (
        <div className="mt-3 space-y-1">
          {filtered
            .filter((c) => c.methodologyNote)
            .map((c) => (
              <p key={`note-${c.id}`} className="text-[11px] leading-relaxed text-brand-muted/70">
                {c.label}: {c.methodologyNote}
              </p>
            ))}
        </div>
      ) : null}
    </div>
  );
}
