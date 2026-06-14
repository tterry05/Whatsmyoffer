import Link from "next/link";
import type { ArchivedReportOffer, PerOfferSnapshot } from "@/lib/reports/build-snapshot";
import type { SourcedClaim } from "@/lib/sources/types";
import { SourcedBreakdownTable } from "@/components/report/SourcedBreakdownTable";
import { SourcedClaimList } from "@/components/report/SourcedClaimList";
import { SourcesAppendix } from "@/components/report/SourcesAppendix";

function formatCurrency(value: number | null | undefined) {
  if (value == null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

interface FullReportViewerProps {
  snapshot: Record<string, unknown>;
  workspaceId: string;
  workspaceName?: string;
  showStale: boolean;
  canRerun: boolean;
}

export function FullReportViewer({
  snapshot,
  workspaceId,
  workspaceName,
  showStale,
  canRerun,
}: FullReportViewerProps) {
  const rankings = Array.isArray(snapshot.rankings)
    ? (snapshot.rankings as Array<{
        offerId?: string;
        companyName?: string;
        adjustedValue?: number | null;
        rank?: number;
      }>)
    : [];

  const archivedOffers = Array.isArray(snapshot.offers)
    ? (snapshot.offers as ArchivedReportOffer[])
    : [];

  const perOffer = (snapshot.perOffer ?? {}) as Record<string, PerOfferSnapshot>;
  const crossOffer = snapshot.crossOffer as
    | {
        recommendedFit?: { companyName?: string; rationale?: string } | null;
        leavingOnTable?: Array<{
          companyName?: string;
          amount?: number;
          description?: string;
        }>;
      }
    | undefined;

  const narrative = typeof snapshot.narrative === "string" ? snapshot.narrative : null;

  const sourcesAppendix = Array.isArray(snapshot.sourcesAppendix)
    ? (snapshot.sourcesAppendix as Array<{ label: string; url?: string; categories: string[] }>)
    : undefined;

  const methodology = snapshot.methodology as
    | { adjustedValueFormula?: string; disclaimer?: string }
    | undefined;

  return (
    <div className="space-y-8">
      {showStale ? (
        <div className="rounded-xl border border-brand-gold/30 bg-brand-gold/10 px-4 py-3 text-sm text-brand-gold">
          Workspace inputs changed since this report was generated.{" "}
          {canRerun ? (
            <Link href={`/workspace/${workspaceId}`} className="font-semibold underline">
              Return to workspace to rerun →
            </Link>
          ) : (
            <span>Purchase or renew a Decision Pass to rerun.</span>
          )}
        </div>
      ) : null}

      {rankings.length > 0 ? (
        <section className="surface rounded-2xl p-5">
          <h2 className="font-display text-lg text-brand-text">Stack ranking</h2>
          <table className="mt-4 w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-brand-muted">
                <th className="pb-2">Rank</th>
                <th className="pb-2">Company</th>
                <th className="pb-2 text-right">Adjusted value</th>
              </tr>
            </thead>
            <tbody>
              {rankings.map((row, i) => (
                <tr key={row.offerId ?? i} className="border-t border-white/8">
                  <td className="py-2 text-brand-gold">{row.rank ?? i + 1}</td>
                  <td className="py-2 text-brand-text">{row.companyName ?? "—"}</td>
                  <td className="py-2 text-right text-brand-text">
                    {formatCurrency(row.adjustedValue ?? null)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {crossOffer?.recommendedFit ? (
        <section className="surface rounded-2xl p-5">
          <h2 className="font-display text-lg text-brand-text">Recommended fit</h2>
          <p className="mt-2 text-sm font-medium text-brand-gold">
            {crossOffer.recommendedFit.companyName}
          </p>
          <p className="mt-2 text-sm text-brand-muted">{crossOffer.recommendedFit.rationale}</p>
        </section>
      ) : null}

      {archivedOffers.map((offer) => {
        const detail = perOffer[offer.offerId];
        const claims = (detail?.sourcedClaims ?? []) as SourcedClaim[];
        const signalClaims = claims.filter((c) => c.section === "signal");
        const riskClaims = claims.filter((c) => c.section === "risk");
        const hiddenClaims = claims.filter((c) => c.section === "hidden_value");

        return (
          <section key={offer.offerId} className="surface rounded-2xl p-5">
            <h2 className="font-display text-lg text-brand-text">
              {offer.isCurrentJob ? "Current job · " : ""}
              {offer.companyName}
            </h2>
            <p className="text-xs text-brand-muted">
              {offer.title ?? "No title"}
              {offer.city && offer.state ? ` · ${offer.city}, ${offer.state}` : ""}
            </p>
            <p className="mt-2 text-sm text-brand-gold">
              {formatCurrency(offer.adjustedValue)} adjusted value
            </p>
            {detail?.sourcedClaims?.length ? (
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase text-brand-muted">
                  Sourced breakdown
                </p>
                <SourcedBreakdownTable claims={claims} />
              </div>
            ) : null}
            {signalClaims.length > 0 ? (
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase text-brand-muted">Signals</p>
                <div className="mt-2">
                  <SourcedClaimList claims={signalClaims} />
                </div>
              </div>
            ) : detail?.signals?.length ? (
              <ul className="mt-4 space-y-1 text-sm text-brand-muted">
                {detail.signals.map((s) => (
                  <li key={s}>• {s}</li>
                ))}
              </ul>
            ) : null}
            {riskClaims.length > 0 ? (
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase text-brand-rose">Risk flags</p>
                <div className="mt-2">
                  <SourcedClaimList claims={riskClaims} variant="risk" />
                </div>
              </div>
            ) : detail?.riskFlags?.length ? (
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase text-brand-rose">Risk flags</p>
                <ul className="mt-1 space-y-1 text-sm text-brand-rose/90">
                  {detail.riskFlags.map((r) => (
                    <li key={r}>• {r}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {hiddenClaims.length > 0 ? (
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase text-brand-teal">Hidden value</p>
                <div className="mt-2">
                  <SourcedClaimList claims={hiddenClaims} variant="highlight" />
                </div>
              </div>
            ) : detail?.hiddenValue?.length ? (
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase text-brand-teal">Hidden value</p>
                <ul className="mt-1 space-y-1 text-sm text-brand-muted">
                  {detail.hiddenValue.map((h) => (
                    <li key={h}>• {h}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        );
      })}

      {crossOffer?.leavingOnTable?.length ? (
        <section className="surface rounded-2xl p-5">
          <h2 className="font-display text-lg text-brand-text">Leaving on the table</h2>
          <ul className="mt-3 space-y-2 text-sm text-brand-muted">
            {crossOffer.leavingOnTable.map((row, i) => (
              <li key={i}>
                <span className="text-brand-text">{row.companyName}</span>:{" "}
                {formatCurrency(row.amount ?? null)} — {row.description}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {narrative ? (
        <section className="surface rounded-2xl p-5">
          <h2 className="font-display text-lg text-brand-text">Narrative summary</h2>
          <div className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-brand-muted">
            {narrative}
          </div>
        </section>
      ) : null}

      {sourcesAppendix ? (
        <SourcesAppendix appendix={sourcesAppendix} methodology={methodology} />
      ) : methodology?.disclaimer ? (
        <section className="surface rounded-2xl p-5">
          <p className="text-xs leading-relaxed text-brand-muted/60">
            {methodology.disclaimer}
          </p>
        </section>
      ) : null}

      <p className="text-xs text-brand-muted">
        <Link href={`/workspace/${workspaceId}`} className="text-brand-gold hover:underline">
          ← Back to {workspaceName ?? "workspace"}
        </Link>
      </p>
    </div>
  );
}
