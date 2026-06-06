import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StaleBanner } from "@/components/workspace/StaleBanner";
import { shouldShowStaleBanner } from "@/lib/reports/report-state";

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

  const { data: offers } = await supabase
    .from("offers")
    .select("id, company_name, title, city, state, adjusted_value, is_current_job, adjusted_value_breakdown")
    .eq("workspace_id", reportRun.workspace_id)
    .order("offer_order", { ascending: true });

  const snapshot = (reportRun.report_snapshot as Record<string, unknown>) ?? {};
  const rankings = Array.isArray(snapshot.rankings)
    ? (snapshot.rankings as Array<{
        offerId?: string;
        companyName?: string;
        adjustedValue?: number | null;
      }>)
    : [];

  const narrative = typeof snapshot.narrative === "string" ? snapshot.narrative : null;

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

      {offers && offers.length > 0 ? (
        <section className="mt-6 space-y-3">
          <h2 className="font-display text-lg text-brand-text">Per-offer breakdown</h2>
          {offers.map((offer) => (
            <div key={offer.id} className="surface rounded-xl p-4">
              <p className="font-medium text-brand-text">
                {offer.is_current_job ? "Current job · " : ""}
                {offer.company_name}
              </p>
              <p className="text-xs text-brand-muted">
                {offer.title ?? "No title"}
                {offer.city && offer.state ? ` · ${offer.city}, ${offer.state}` : ""}
              </p>
              <p className="mt-2 text-sm text-brand-gold">
                {formatCurrency(offer.adjusted_value)} adjusted value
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
