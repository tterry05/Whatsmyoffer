import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceEntitlementAction } from "@/app/(app)/workspace/actions";
import { WorkspaceDashboard } from "@/components/workspace/WorkspaceDashboard";
import { shouldShowStaleBanner } from "@/lib/reports/report-state";
import {
  mapDbOfferToClientRow,
  OFFER_DETAIL_SELECT,
} from "@/lib/offers/offer-db-select";
import { parseWorkspacePriorityWeights } from "@/lib/workspace/priority-storage";
import { resolveOfferMathContexts } from "@/lib/enrichment/resolve-offer-math-context";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ workspaceId: string }>;
}

export default async function WorkspaceDetailPage({ params }: PageProps) {
  const { workspaceId } = await params;
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    notFound();
  }

  const { data: workspace, error } = await supabase
    .from("workspaces")
    .select("id, name, status, input_version, priorities, current_offer_id, completed_at")
    .eq("id", workspaceId)
    .eq("user_id", user.id)
    .single();

  if (error || !workspace) {
    notFound();
  }

  const [{ data: offers }, { data: reportRuns }, entitlement] = await Promise.all([
    supabase
      .from("offers")
      .select(OFFER_DETAIL_SELECT)
      .eq("workspace_id", workspaceId)
      .order("offer_order", { ascending: true }),
    supabase
      .from("report_runs")
      .select("id, status, run_kind, input_version, report_snapshot, completed_at, created_at")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false }),
    getWorkspaceEntitlementAction(),
  ]);

  const latestFullReport =
    (reportRuns ?? []).find((r) => r.run_kind === "full_report" && r.status === "completed") ?? null;

  const activeFullReport =
    (reportRuns ?? []).find(
      (r) =>
        r.run_kind === "full_report" && (r.status === "queued" || r.status === "running")
    ) ?? null;

  const latestTeaser =
    (reportRuns ?? []).find((r) => r.run_kind === "teaser" && r.status === "completed") ?? null;

  const latestNegotiation =
    (reportRuns ?? []).find((r) => r.run_kind === "negotiation" && r.status === "completed") ?? null;

  const showStale = shouldShowStaleBanner(
    latestFullReport
      ? {
          status: latestFullReport.status,
          inputVersion: latestFullReport.input_version,
          runKind: latestFullReport.run_kind,
        }
      : null,
    { inputVersion: workspace.input_version }
  );

  const priorityWeights = parseWorkspacePriorityWeights(workspace.priorities);

  const offerRows = (offers ?? []).map((o) => mapDbOfferToClientRow(o));

  const offerMathById = await resolveOfferMathContexts(
    offerRows.map((o) => ({ id: o.id, city: o.city, state: o.state }))
  );

  const reportRunRows = (reportRuns ?? []).map((r) => ({
    id: r.id,
    status: r.status,
    runKind: r.run_kind,
    inputVersion: r.input_version,
    reportSnapshot: r.report_snapshot,
    completedAt: r.completed_at,
  }));

  return (
    <WorkspaceDashboard
      workspace={{
        id: workspace.id,
        name: workspace.name,
        status: workspace.status,
        inputVersion: workspace.input_version,
        priorityWeights,
        currentOfferId: workspace.current_offer_id,
        completedAt: workspace.completed_at,
      }}
      offers={offerRows}
      offerMathById={offerMathById}
      reportRuns={reportRunRows}
      entitlement={entitlement}
      latestFullReportId={latestFullReport?.id ?? null}
      activeFullReport={
        activeFullReport
          ? { id: activeFullReport.id, status: activeFullReport.status }
          : null
      }
      latestTeaserSnapshot={latestTeaser?.report_snapshot ?? null}
      latestNegotiation={latestNegotiation?.report_snapshot ?? null}
      latestNegotiationRunId={latestNegotiation?.id ?? null}
      showStaleBanner={showStale}
      userEmail={user.email ?? ""}
    />
  );
}
