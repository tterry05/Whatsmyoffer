import { formatUsdFromCents, DECISION_PASS_PRICE_CENTS } from "@/lib/billing/pricing";
import type { EntitlementInfo } from "@/lib/workspace/types";

export function DecisionPassStatus({ entitlement }: { entitlement: EntitlementInfo }) {
  if (!entitlement.active || !entitlement.pass) {
    return (
      <div className="surface rounded-2xl p-5">
        <p className="text-sm font-medium text-brand-text">No active Decision Pass</p>
        <p className="mt-1 text-sm text-brand-muted">
          Unlock full reports, negotiation mode, and AI export with a one-time{" "}
          {formatUsdFromCents(DECISION_PASS_PRICE_CENTS)} pass (90 days, 10 full reports).
        </p>
      </div>
    );
  }

  const { pass } = entitlement;
  const expires = new Date(pass.expiresAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="surface soft-glow rounded-2xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-brand-teal">Decision Pass active</p>
          <p className="mt-1 text-xs text-brand-muted">Expires {expires}</p>
        </div>
        <div className="text-right">
          <p className="font-display text-2xl text-brand-gold">{pass.remaining}</p>
          <p className="text-xs text-brand-muted">
            of {pass.reportLimit} reports left
          </p>
        </div>
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-brand-gold transition-all"
          style={{
            width: `${Math.min(100, (pass.reportRunsUsed / pass.reportLimit) * 100)}%`,
          }}
        />
      </div>
    </div>
  );
}
