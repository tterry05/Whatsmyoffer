import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StaleBanner } from "@/components/workspace/StaleBanner";
import type { ArchivedReportOffer } from "@/lib/reports/build-snapshot";
import { shouldShowStaleBanner } from "@/lib/reports/report-state";
import { logger } from "@/lib/logging/logger";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ reportRunId: string }>;
}

function formatCurrency(value: number | null | undefined) {
  if (value == null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function archivedOffersFromSnapshot(snapshot: Record<string, unknown>): ArchivedReportOffer[] {
  if (!Array.isArray(snapshot.offers)) {
    return [];
  }

  return snapshot.offers
    .filter((entry): entry is Record<string, unknown> => !!entry && typeof entry === "object")
    .map((entry) => ({
      offerId: String(entry.offerId ?? ""),
      companyName: String(entry.companyName ?? "Unknown"),
      title: typeof entry.title === "string" ? entry.title : null,
      city: typeof entry.city === "string" ? entry.city : null,
      state: typeof entry.state === "string" ? entry.state : null,
      baseSalary: typeof entry.baseSalary === "number" ? entry.baseSalary : null,
      adjustedValue: typeof entry.adjustedValue === "number" ? entry.adjustedValue : null,
      isCurrentJob: entry.isCurrentJob === true,
      offerOrder: typeof entry.offerOrder === "number" ? entry.offerOrder : undefined,
    }))
    .filter((offer) => offer.offerId.length > 0)
    .toSorted((a, b) => (a.offerOrder ?? 0) - (b.offerOrder ?? 0));
}

export default async function ReportViewerPage({ params }: PageProps) {
  const { reportRunId } = await params;
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=/report/${reportRunId}`);
  }

  const { data: reportRun, error } = await supabase
    .from("report_runs")
    .select("id, workspace_id, status, run_kind, input_version, report_snapshot, completed_at")
    .eq("id", reportRunId)
    .eq("user_id", user.id)
    .single();

  if (error || !reportRun) {
    notFound();
  }

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id, name, input_version")
    .eq("id", reportRun.workspace_id)
    .single();

  const snapshot = (reportRun.report_snapshot as Record<string, unknown>) ?? {};
  const archivedOffers = archivedOffersFromSnapshot(snapshot);
  const rankings = Array.isArray(snapshot.rankings)
    ? (snapshot.rankings as Array<{
        offerId?: string;
        companyName?: string;
        adjustedValue?: number | null;
      }>)
    : [];

  const narrative = typeof snapshot.narrative === "string" ? snapshot.narrative : null;

  if (reportRun.status === "completed") {
    const hasOffers = archivedOffers.length > 0;
    const hasRankings = rankings.length > 0;
    const hasNarrative = typeof narrative === "string" && narrative.trim().length > 0;

    if (!hasOffers || !hasRankings || !hasNarrative) {
      logger.warn("report_snapshot_invalid", {
        reportRunId,
        userId: user.id,
        hasOffers,
        hasRankings,
        hasNarrative,
      });
    }
  }

  const showStale =
    workspace &&
    shouldShowStaleBanner(
      {
        status: reportRun.status,
        inputVersion: reportRun.input_version,
        runKind: reportRun.run_kind,
      },
      { inputVersion: workspace.input_version }
    );

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <Link
        href={`/workspace/${reportRun.workspace_id}`}
        className="text-xs text-brand-muted hover:text-brand-gold"
      >
        ← Back to {workspace?.name ?? "workspace"}
      </Link>

      <h1 className="mt-4 font-display text-3xl text-brand-text">Full report</h1>
      <p className="mt-1 text-sm text-brand-muted">
        {reportRun.run_kind.replace("_", " ")} · Input v{reportRun.input_version}
        {reportRun.completed_at
          ? ` · ${new Date(reportRun.completed_at).toLocaleDateString("en-US")}`
          : ""}
      </p>

      {showStale ? (
        <div className="mt-6">
          <StaleBanner />
        </div>
      ) : null}

      {rankings.length > 0 ? (
        <section className="surface mt-8 rounded-2xl p-5">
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
                  <td className="py-2 text-brand-gold">{i + 1}</td>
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

      {archivedOffers.length > 0 ? (
        <section className="mt-6 space-y-3">
          <h2 className="font-display text-lg text-brand-text">Per-offer breakdown</h2>
          {archivedOffers.map((offer) => (
            <div key={offer.offerId} className="surface rounded-xl p-4">
              <p className="font-medium text-brand-text">
                {offer.isCurrentJob ? "Current job · " : ""}
                {offer.companyName}
              </p>
              <p className="text-xs text-brand-muted">
                {offer.title ?? "No title"}
                {offer.city && offer.state ? ` · ${offer.city}, ${offer.state}` : ""}
              </p>
              <p className="mt-2 text-sm text-brand-gold">
                {formatCurrency(offer.adjustedValue)} adjusted value
              </p>
            </div>
          ))}
        </section>
      ) : null}

      {narrative ? (
        <section className="surface mt-6 rounded-2xl p-5">
          <h2 className="font-display text-lg text-brand-text">Narrative summary</h2>
          <div className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-brand-muted">
            {narrative}
          </div>
        </section>
      ) : null}

      {reportRun.status !== "completed" ? (
        <p className="mt-6 text-sm text-brand-muted">
          Report status: {reportRun.status}. Refresh this page when generation completes.
        </p>
      ) : null}
    </div>
  );
}
