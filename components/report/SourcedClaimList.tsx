import type { SourcedClaim } from "@/lib/sources/types";
import { SourceBadge } from "@/components/report/SourceBadge";

interface SourcedClaimListProps {
  claims: SourcedClaim[];
  variant?: "default" | "risk" | "highlight";
}

const VARIANT_STYLES = {
  default: "text-brand-muted",
  risk: "text-brand-rose/90",
  highlight: "text-brand-teal",
} as const;

/**
 * Renders narrative claims (signals, risks, hidden value) with inline source badges.
 */
export function SourcedClaimList({ claims, variant = "default" }: SourcedClaimListProps) {
  const withText = claims.filter((c) => c.displayValue);
  if (withText.length === 0) return null;

  return (
    <ul className="space-y-2 text-sm">
      {withText.map((claim) => (
        <li key={claim.id} className={`flex flex-wrap items-center gap-x-2 gap-y-1 ${VARIANT_STYLES[variant]}`}>
          <span>• {claim.displayValue}</span>
          <SourceBadge source={claim.source} compact />
        </li>
      ))}
    </ul>
  );
}
