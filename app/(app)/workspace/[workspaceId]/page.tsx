import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceEntitlementAction } from "@/app/(app)/workspace/actions";
import { WorkspaceDashboard } from "@/components/workspace/WorkspaceDashboard";
import { shouldShowStaleBanner } from "@/lib/reports/report-state";
import type { WorkspacePriorityKey } from "@/lib/workspace/types";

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
    redirect(`/login?next=/workspace/${workspaceId}`);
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
      .select(
        "id, company_name, title, city, state, base_salary, target_bonus_pct, target_bonus_value, signing_bonus, equity_annualized_value, is_current_job, status, adjusted_value, offer_order, field_values"
      )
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

  const priorityItems = Array.isArray(
    (workspace.priorities as { items?: unknown })?.items
  )
    ? ((workspace.priorities as { items: string[] }).items as WorkspacePriorityKey[])
    : [];

  return (
    <WorkspaceDashboard
      workspace={{
        id: workspace.id,
        name: workspace.name,
        status: workspace.status,
        inputVersion: workspace.input_version,
        priorities: priorityItems,
        currentOfferId: workspace.current_offer_id,
        completedAt: workspace.completed_at,
      }}
      offers={(offers ?? []).map((o) => ({
        id: o.id,
        companyName: o.company_name ?? "",
        title: o.title,
        city: o.city,
        state: o.state,
        baseSalary: o.base_salary,
        targetBonusPct: o.target_bonus_pct,
        targetBonusValue: o.target_bonus_value,
        signingBonus: o.signing_bonus,
        equityAnnualizedValue: o.equity_annualized_value,
        isCurrentJob: o.is_current_job,
        status: o.status,
        adjustedValue: o.adjusted_value,
        offerOrder: o.offer_order,
        fieldValues: o.field_values,
      }))}
      reportRuns={(reportRuns ?? []).map((r) => ({
        id: r.id,
        status: r.status,
        runKind: r.run_kind,
        inputVersion: r.input_version,
        reportSnapshot: r.report_snapshot,
        completedAt: r.completed_at,
      }))}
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
