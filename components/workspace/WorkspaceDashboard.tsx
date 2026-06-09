"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  completeWorkspaceAction,
  createOfferAction,
  deleteOfferAction,
  generateTeaserReportAction,
  promoteAcceptedOfferAction,
  saveCounterofferAction,
  saveNegotiationScriptAction,
  updateOfferAction,
  updateWorkspacePrioritiesAction,
} from "@/app/(app)/workspace/actions";
import {
  WORKSPACE_PRIORITY_KEYS,
  type EntitlementInfo,
  type WorkspacePriorityKey,
} from "@/lib/workspace/types";
import { DecisionPassStatus } from "@/components/workspace/DecisionPassStatus";
import { FieldStateBadge } from "@/components/workspace/FieldStateBadge";
import { ReportGenerationPoller } from "@/components/workspace/ReportGenerationPoller";
import { StaleBanner } from "@/components/workspace/StaleBanner";
import { formatUsdFromCents } from "@/lib/billing/pricing";
import { DECISION_PASS_PRICE_CENTS } from "@/lib/billing/pricing";
import { OfferSidebar } from "@/components/workspace/OfferSidebar";
import { WorkspaceOfferMap } from "@/components/workspace/WorkspaceOfferMap";
import { PrioritySliders } from "@/components/workspace/PrioritySliders";
import { createDefaultWeights, type PriorityWeights } from "@/lib/math/priority-weights";
import type { OfferFieldState } from "@/lib/offers/field-values";

interface OfferRow {
  id: string;
  companyName: string;
  title: string | null;
  city: string | null;
  state: string | null;
  baseSalary: number | null;
  targetBonusPct: number | null;
  targetBonusValue: number | null;
  signingBonus: number | null;
  equityAnnualizedValue: number | null;
  isCurrentJob: boolean;
  status: string;
  adjustedValue: number | null;
  offerOrder: number;
  fieldValues: unknown;
}

interface ReportRunRow {
  id: string;
  status: string;
  runKind: string;
  inputVersion: number;
  reportSnapshot: unknown;
  completedAt: string | null;
}

interface WorkspaceDashboardProps {
  workspace: {
    id: string;
    name: string;
    status: string;
    inputVersion: number;
    priorities: WorkspacePriorityKey[];
    currentOfferId: string | null;
    completedAt: string | null;
  };
  offers: OfferRow[];
  reportRuns: ReportRunRow[];
  entitlement: EntitlementInfo;
  latestFullReportId: string | null;
  activeFullReport: { id: string; status: string } | null;
  latestTeaserSnapshot: unknown;
  latestNegotiation: unknown;
  latestNegotiationRunId: string | null;
  showStaleBanner: boolean;
  userEmail: string;
}

const PRIORITY_LABELS: Record<WorkspacePriorityKey, string> = {
  compensation: "Total compensation",
  location: "Location & COL",
  growth: "Career growth",
  family: "Family & schools",
  worklife: "Work-life balance",
};

const EMPTY_FORM = {
  companyName: "",
  title: "",
  city: "",
  state: "",
  baseSalary: "",
  targetBonusPct: "",
  targetBonusValue: "",
  signingBonus: "",
  equityAnnualizedValue: "",
  isCurrentJob: false,
};

function formatCurrency(value: number | null | undefined) {
  if (value == null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="surface rounded-2xl p-5">
      <h2 className="font-display text-lg text-brand-text">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function WorkspaceDashboard({
  workspace,
  offers,
  entitlement,
  latestFullReportId,
  activeFullReport,
  latestTeaserSnapshot,
  latestNegotiation,
  latestNegotiationRunId,
  showStaleBanner,
}: WorkspaceDashboardProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const [priorityWeights, setPriorityWeights] = useState<PriorityWeights>(
    createDefaultWeights()
  );
  const mapOffers = useMemo(
    () =>
      offers.map((o, i) => ({
        id: o.id,
        city: o.city ?? "",
        state: o.state ?? "",
        company: o.companyName,
        title: o.title ?? "",
        adjustedValue: o.adjustedValue ?? 0,
        rank: i + 1,
      })),
    [offers]
  );

  const [priorities, setPriorities] = useState<WorkspacePriorityKey[]>(workspace.priorities);
  const [editingOfferId, setEditingOfferId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(offers.length === 0);
  const [form, setForm] = useState(EMPTY_FORM);
  const [parseText, setParseText] = useState("");
  const [parseLoading, setParseLoading] = useState(false);
  const [parsedFields, setParsedFields] = useState<Record<string, { state: OfferFieldState }>>({});

  const [teaserRankings, setTeaserRankings] = useState<Array<{
    offerId: string;
    companyName: string;
    adjustedValue: number | null;
  }> | null>(() => {
    const snap = latestTeaserSnapshot as {
      rankings?: Array<{ offerId: string; companyName: string; adjustedValue: number | null }>;
    } | null;
    return snap?.rankings ?? null;
  });

  const [teaserEnrichment, setTeaserEnrichment] = useState<
    Array<{
      offerId: string;
      highlights: Array<{ category: string; label: string; value: string; source: string }>;
    }> | null
  >(() => {
    const snap = latestTeaserSnapshot as {
      enrichmentByOffer?: Array<{
        offerId: string;
        highlights: Array<{ category: string; label: string; value: string; source: string }>;
      }>;
    } | null;
    return snap?.enrichmentByOffer ?? null;
  });

  const [tone, setTone] = useState<"professional" | "assertive" | "warm">("professional");
  const [audience, setAudience] = useState<"recruiter" | "hiring_manager" | "hr">("recruiter");
  const [targetOfferId, setTargetOfferId] = useState(offers[0]?.id ?? "");
  const [negotiationScript, setNegotiationScript] = useState<string>(() => {
    const snap = latestNegotiation as { script?: string } | null;
    return snap?.script ?? "";
  });
  const [negotiationRunId, setNegotiationRunId] = useState<string | null>(latestNegotiationRunId);

  const [exportFormat, setExportFormat] = useState<
    "summary_pdf" | "comparison_table" | "negotiation_brief"
  >("summary_pdf");
  const [exportContent, setExportContent] = useState<string | null>(null);

  const [counterAmount, setCounterAmount] = useState("");
  const [counterNotes, setCounterNotes] = useState("");

  const [promoteOfferId, setPromoteOfferId] = useState(workspace.currentOfferId ?? "");

  const canAddOffer = offers.length < 6;
  const isCompleted = workspace.status === "completed";

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-brand-surface-2 px-3 py-2 text-sm text-brand-text placeholder:text-brand-muted focus:border-brand-gold/40 focus:outline-none";

  const selectClass =
    "rounded-xl border border-white/10 bg-brand-surface-2 px-3 py-2 text-sm text-brand-text focus:border-brand-gold/40 focus:outline-none";

  function resetForm() {
    setForm(EMPTY_FORM);
    setParsedFields({});
    setEditingOfferId(null);
  }

  function loadOfferIntoForm(offer: OfferRow) {
    setEditingOfferId(offer.id);
    setShowAddForm(true);
    setForm({
      companyName: offer.companyName,
      title: offer.title ?? "",
      city: offer.city ?? "",
      state: offer.state ?? "",
      baseSalary: offer.baseSalary?.toString() ?? "",
      targetBonusPct: offer.targetBonusPct?.toString() ?? "",
      targetBonusValue: offer.targetBonusValue?.toString() ?? "",
      signingBonus: offer.signingBonus?.toString() ?? "",
      equityAnnualizedValue: offer.equityAnnualizedValue?.toString() ?? "",
      isCurrentJob: offer.isCurrentJob,
    });
  }

  function buildOfferPayload() {
    return {
      workspaceId: workspace.id,
      companyName: form.companyName.trim(),
      title: form.title || undefined,
      city: form.city || undefined,
      state: form.state || undefined,
      baseSalary: form.baseSalary ? Number(form.baseSalary) : undefined,
      targetBonusPct: form.targetBonusPct ? Number(form.targetBonusPct) : undefined,
      targetBonusValue: form.targetBonusValue ? Number(form.targetBonusValue) : undefined,
      signingBonus: form.signingBonus ? Number(form.signingBonus) : undefined,
      equityAnnualizedValue: form.equityAnnualizedValue
        ? Number(form.equityAnnualizedValue)
        : undefined,
      isCurrentJob: form.isCurrentJob,
    };
  }

  async function handleParseOffer() {
    setParseLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/parse-offer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: parseText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Parse failed");

      const summary = data.parsed?.summary ?? {};
      const fields = data.parsed?.fields ?? {};
      setForm((prev) => ({
        ...prev,
        companyName: summary.companyName ?? prev.companyName,
        title: summary.title ?? prev.title,
        city: summary.city ?? prev.city,
        state: summary.state ?? prev.state,
        baseSalary: summary.baseSalary != null ? String(summary.baseSalary) : prev.baseSalary,
      }));
      const fieldStates: Record<string, { state: OfferFieldState }> = {};
      for (const [key, val] of Object.entries(fields)) {
        const f = val as { state?: OfferFieldState };
        if (f.state) fieldStates[key] = { state: f.state };
      }
      setParsedFields(fieldStates);
      setMessage("Parsed offer applied to form — review fields marked needs review.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Parse failed");
    } finally {
      setParseLoading(false);
    }
  }

  function handleSaveOffer() {
    setError(null);
    startTransition(async () => {
      try {
        const payload = buildOfferPayload();
        if (editingOfferId) {
          await updateOfferAction({ ...payload, offerId: editingOfferId });
          setMessage("Offer updated.");
        } else {
          await createOfferAction(payload);
          setMessage("Offer added.");
        }
        resetForm();
        setShowAddForm(false);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Save failed");
      }
    });
  }

  function handleDeleteOffer(offerId: string) {
    if (!confirm("Delete this offer?")) return;
    startTransition(async () => {
      try {
        await deleteOfferAction({ workspaceId: workspace.id, offerId });
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Delete failed");
      }
    });
  }

  function handlePrioritiesSave() {
    startTransition(async () => {
      try {
        await updateWorkspacePrioritiesAction({ workspaceId: workspace.id, priorities });
        setMessage("Priorities saved.");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to save priorities");
      }
    });
  }

  const [teaserGenerating, setTeaserGenerating] = useState(false);

  function handleTeaserGenerate() {
    setTeaserGenerating(true);
    startTransition(async () => {
      try {
        const result = await generateTeaserReportAction({ workspaceId: workspace.id });
        setTeaserRankings(result.rankings);
        setTeaserEnrichment(result.enrichmentByOffer);
        setMessage("Teaser report generated.");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Teaser generation failed");
      } finally {
        setTeaserGenerating(false);
      }
    });
  }

  async function handleCheckout() {
    setError(null);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purpose: "decision_pass", workspaceId: workspace.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Checkout failed");
      if (data.url) window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed");
    }
  }

  function handleFullReportGenerate() {
    startTransition(async () => {
      try {
        const res = await fetch("/api/reports/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ workspaceId: workspace.id }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Report generation failed");
        setMessage("Full report queued — refresh in a moment to view.");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Report generation failed");
      }
    });
  }

  async function handleNegotiationGenerate() {
    if (!targetOfferId) {
      setError("Select a target offer for negotiation.");
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        const res = await fetch("/api/negotiation/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workspaceId: workspace.id,
            targetOfferId,
            tone,
            audience,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Negotiation generation failed");
        setNegotiationScript(data.script);
        const saved = await saveNegotiationScriptAction({
          workspaceId: workspace.id,
          targetOfferId,
          tone,
          audience,
          script: data.script,
          decisionPassId: entitlement.pass?.id ?? null,
        });
        setNegotiationRunId(saved.reportRunId);
        setMessage("Negotiation script generated.");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Negotiation generation failed");
      }
    });
  }

  async function handleExportGenerate() {
    if (!latestFullReportId) {
      setError("Complete a full report before exporting.");
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        const res = await fetch("/api/exports/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workspaceId: workspace.id,
            reportRunId: latestFullReportId,
            format: exportFormat,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Export failed");
        setExportContent(data.content);
        setMessage("Export generated.");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Export failed");
      }
    });
  }

  function handleCounterofferSave() {
    startTransition(async () => {
      try {
        await saveCounterofferAction({
          workspaceId: workspace.id,
          negotiationRunId: negotiationRunId ?? undefined,
          amount: counterAmount ? Number(counterAmount) : undefined,
          notes: counterNotes || undefined,
        });
        setCounterAmount("");
        setCounterNotes("");
        setMessage("Counteroffer logged.");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to log counteroffer");
      }
    });
  }

  function handleCompleteWorkspace() {
    startTransition(async () => {
      try {
        await completeWorkspaceAction({ workspaceId: workspace.id });
        setMessage("Workspace marked complete.");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to complete workspace");
      }
    });
  }

  function handlePromoteOffer() {
    if (!promoteOfferId) return;
    startTransition(async () => {
      try {
        await promoteAcceptedOfferAction({ workspaceId: workspace.id, offerId: promoteOfferId });
        setMessage("Accepted offer promoted as current job.");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to promote offer");
      }
    });
  }

  const parsedFieldBadges = useMemo(
    () =>
      Object.entries(parsedFields).slice(0, 8).map(([key, val]) => (
        <span key={key} className="inline-flex items-center gap-1.5 text-xs text-brand-muted">
          {key} <FieldStateBadge state={val.state} />
        </span>
      )),
    [parsedFields]
  );

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/workspace" className="text-xs text-brand-muted hover:text-brand-gold">
            ← All workspaces
          </Link>
          <h1 className="mt-2 font-display text-3xl text-brand-text">{workspace.name}</h1>
          <p className="mt-1 text-sm text-brand-muted">
            Input v{workspace.inputVersion}
            {isCompleted ? " · Completed" : " · Active"}
          </p>
        </div>
      </div>

      {error ? (
        <p className="mb-4 rounded-xl border border-brand-rose/30 bg-brand-rose/10 px-4 py-3 text-sm text-brand-rose">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="mb-4 rounded-xl border border-brand-teal/30 bg-brand-teal/10 px-4 py-3 text-sm text-brand-teal">
          {message}
        </p>
      ) : null}

      {showStaleBanner ? (
        <div className="mb-6">
          <StaleBanner onRerun={entitlement.active ? handleFullReportGenerate : undefined} />
        </div>
      ) : null}

      <div className="space-y-6">
        <Section title="Offers">
          <ul className="space-y-2">
            {offers.map((offer) => (
              <li
                key={offer.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/8 bg-brand-surface-2/50 px-4 py-3"
              >
                <div>
                  <p className="font-medium text-brand-text">
                    {offer.isCurrentJob ? "Current job · " : ""}
                    {offer.companyName}
                  </p>
                  <p className="text-xs text-brand-muted">
                    {offer.title ?? "No title"} · {formatCurrency(offer.adjustedValue)} adjusted
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => loadOfferIntoForm(offer)}
                    className="rounded-full border border-white/10 px-3 py-1 text-xs text-brand-muted hover:text-brand-text"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteOffer(offer.id)}
                    disabled={pending}
                    className="rounded-full border border-brand-rose/20 px-3 py-1 text-xs text-brand-rose hover:bg-brand-rose/10"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>

          {canAddOffer && !isCompleted ? (
            <div className="mt-4">
              {!showAddForm ? (
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setShowAddForm(true);
                  }}
                  className="text-sm font-medium text-brand-gold hover:text-brand-gold-soft"
                >
                  + Add offer
                </button>
              ) : (
                <div className="mt-4 space-y-4 rounded-xl border border-white/8 bg-brand-surface-2/30 p-4">
                  <p className="text-sm font-medium text-brand-text">
                    {editingOfferId ? "Edit offer" : "Add offer"}
                  </p>

                  <details className="rounded-xl border border-brand-teal/20 bg-brand-teal/5 p-3">
                    <summary className="text-sm font-medium text-brand-teal">
                      Parse from offer letter (paste text)
                    </summary>
                    <textarea
                      value={parseText}
                      onChange={(e) => setParseText(e.target.value)}
                      rows={4}
                      placeholder="Paste offer letter text…"
                      className={`${inputClass} mt-3`}
                    />
                    {parsedFieldBadges.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-2">{parsedFieldBadges}</div>
                    ) : null}
                    <button
                      type="button"
                      onClick={handleParseOffer}
                      disabled={parseLoading || !parseText.trim()}
                      className="mt-3 rounded-full border border-brand-teal/30 bg-brand-teal/10 px-4 py-1.5 text-xs font-semibold text-brand-teal disabled:opacity-50"
                    >
                      {parseLoading ? "Parsing…" : "Parse & apply"}
                    </button>
                  </details>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      className={inputClass}
                      placeholder="Company name *"
                      value={form.companyName}
                      onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                    />
                    <input
                      className={inputClass}
                      placeholder="Title"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                    />
                    <input
                      className={inputClass}
                      placeholder="City"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                    />
                    <input
                      className={inputClass}
                      placeholder="State (2-letter)"
                      maxLength={2}
                      value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value.toUpperCase() })}
                    />
                    <input
                      className={inputClass}
                      placeholder="Base salary"
                      type="number"
                      value={form.baseSalary}
                      onChange={(e) => setForm({ ...form, baseSalary: e.target.value })}
                    />
                    <input
                      className={inputClass}
                      placeholder="Signing bonus"
                      type="number"
                      value={form.signingBonus}
                      onChange={(e) => setForm({ ...form, signingBonus: e.target.value })}
                    />
                    <input
                      className={inputClass}
                      placeholder="Equity (annualized)"
                      type="number"
                      value={form.equityAnnualizedValue}
                      onChange={(e) => setForm({ ...form, equityAnnualizedValue: e.target.value })}
                    />
                    <label className="flex items-center gap-2 text-sm text-brand-muted">
                      <input
                        type="checkbox"
                        checked={form.isCurrentJob}
                        onChange={(e) => setForm({ ...form, isCurrentJob: e.target.checked })}
                        className="rounded border-white/20"
                      />
                      Current job (Offer 0)
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleSaveOffer}
                      disabled={pending || !form.companyName.trim()}
                      className="rounded-full border border-brand-gold/30 bg-brand-gold/15 px-4 py-2 text-sm font-semibold text-brand-gold disabled:opacity-50"
                    >
                      {pending ? "Saving…" : editingOfferId ? "Update offer" : "Save offer"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        resetForm();
                        setShowAddForm(false);
                      }}
                      className="rounded-full border border-white/10 px-4 py-2 text-sm text-brand-muted"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </Section>

        <Section title="Priorities">
          <p className="mb-3 text-sm text-brand-muted">
            Select what matters most — used to weight full report recommendations.
          </p>
          <div className="flex flex-wrap gap-3">
            {WORKSPACE_PRIORITY_KEYS.map((key) => (
              <label
                key={key}
                className="flex cursor-pointer items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-sm text-brand-text has-checked:border-brand-gold/40 has-checked:bg-brand-gold/10"
              >
                <input
                  type="checkbox"
                  checked={priorities.includes(key)}
                  onChange={(e) => {
                    setPriorities((prev) =>
                      e.target.checked ? [...prev, key] : prev.filter((p) => p !== key)
                    );
                  }}
                  className="rounded border-white/20"
                />
                {PRIORITY_LABELS[key]}
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={handlePrioritiesSave}
            disabled={pending}
            className="mt-4 rounded-full border border-brand-gold/30 bg-brand-gold/15 px-4 py-2 text-sm font-semibold text-brand-gold disabled:opacity-50"
          >
            Save priorities
          </button>
        </Section>

        <Section title="Teaser report">
          <p className="mb-3 text-sm text-brand-muted">
            Free stack ranking plus cached location and company signals — no live enrichment or
            Decision Pass quota.
          </p>
          <button
            type="button"
            onClick={handleTeaserGenerate}
            disabled={pending || teaserGenerating || offers.length === 0}
            className="rounded-full border border-brand-teal/30 bg-brand-teal/10 px-4 py-2 text-sm font-semibold text-brand-teal disabled:opacity-50"
          >
            {teaserGenerating ? "Generating..." : "Generate teaser"}
          </button>
          {teaserRankings && teaserRankings.length > 0 ? (
            <table className="mt-4 w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-brand-muted">
                  <th className="pb-2">Rank</th>
                  <th className="pb-2">Company</th>
                  <th className="pb-2 text-right">Adjusted value</th>
                </tr>
              </thead>
              <tbody>
                {teaserRankings.map((row, i) => (
                  <tr key={row.offerId} className="border-t border-white/8">
                    <td className="py-2 text-brand-gold">{i + 1}</td>
                    <td className="py-2 text-brand-text">{row.companyName}</td>
                    <td className="py-2 text-right text-brand-text">
                      {formatCurrency(row.adjustedValue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
          {teaserEnrichment && teaserEnrichment.length > 0 ? (
            <div className="mt-6 space-y-4">
              {teaserEnrichment.map((row) => {
                const company =
                  teaserRankings?.find((r) => r.offerId === row.offerId)?.companyName ??
                  offers.find((o) => o.id === row.offerId)?.companyName ??
                  "Offer";
                if (row.highlights.length === 0) return null;
                return (
                  <div
                    key={row.offerId}
                    className="rounded-xl border border-white/8 bg-brand-surface-2/50 p-4"
                  >
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-brand-muted">
                      {company} — cached signals
                    </p>
                    <ul className="grid gap-2 sm:grid-cols-2">
                      {row.highlights.map((h) => (
                        <li key={`${row.offerId}-${h.category}`} className="text-sm text-brand-text">
                          <span className="text-brand-muted">{h.label}:</span> {h.value}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          ) : null}
        </Section>

        <Section title="Decision Pass">
          <DecisionPassStatus entitlement={entitlement} />
          {!entitlement.active ? (
            <button
              type="button"
              onClick={handleCheckout}
              className="mt-4 rounded-full border border-brand-gold/40 bg-brand-gold/20 px-5 py-2.5 text-sm font-semibold text-brand-gold transition-colors hover:bg-brand-gold/30"
            >
              Get Decision Pass — {formatUsdFromCents(DECISION_PASS_PRICE_CENTS)}
            </button>
          ) : null}
        </Section>

        <Section title="Full report">
          <p className="mb-3 text-sm text-brand-muted">
            Paid full report with live enrichment and narrative. Consumes one report from your pass.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleFullReportGenerate}
              disabled={pending || !entitlement.active || offers.length === 0}
              className="rounded-full border border-brand-gold/30 bg-brand-gold/15 px-4 py-2 text-sm font-semibold text-brand-gold disabled:opacity-50"
            >
              Generate full report
            </button>
            {latestFullReportId ? (
              <Link
                href={`/report/${latestFullReportId}`}
                className="rounded-full border border-white/10 px-4 py-2 text-sm text-brand-teal hover:border-brand-teal/30"
              >
                View latest report →
              </Link>
            ) : null}
          </div>
          {activeFullReport ? (
            <ReportGenerationPoller
              reportRunId={activeFullReport.id}
              status={activeFullReport.status}
            />
          ) : null}
        </Section>

        {entitlement.active ? (
          <>
            <Section title="Negotiation">
              <div className="grid gap-3 sm:grid-cols-3">
                <select
                  className={selectClass}
                  value={targetOfferId}
                  onChange={(e) => setTargetOfferId(e.target.value)}
                >
                  {offers.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.companyName}
                    </option>
                  ))}
                </select>
                <select className={selectClass} value={tone} onChange={(e) => setTone(e.target.value as typeof tone)}>
                  <option value="professional">Professional</option>
                  <option value="assertive">Assertive</option>
                  <option value="warm">Warm</option>
                </select>
                <select
                  className={selectClass}
                  value={audience}
                  onChange={(e) => setAudience(e.target.value as typeof audience)}
                >
                  <option value="recruiter">Recruiter</option>
                  <option value="hiring_manager">Hiring manager</option>
                  <option value="hr">HR</option>
                </select>
              </div>
              <button
                type="button"
                onClick={handleNegotiationGenerate}
                disabled={pending}
                className="mt-4 rounded-full border border-brand-teal/30 bg-brand-teal/10 px-4 py-2 text-sm font-semibold text-brand-teal disabled:opacity-50"
              >
                Generate script
              </button>
              {negotiationScript ? (
                <pre className="mt-4 max-h-64 overflow-auto rounded-xl border border-white/8 bg-brand-surface-2/50 p-4 text-xs whitespace-pre-wrap text-brand-text">
                  {negotiationScript}
                </pre>
              ) : null}

              <div className="mt-6 border-t border-white/8 pt-4">
                <p className="text-sm font-medium text-brand-text">Log counteroffer</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <input
                    className={inputClass}
                    placeholder="Amount"
                    type="number"
                    value={counterAmount}
                    onChange={(e) => setCounterAmount(e.target.value)}
                  />
                  <input
                    className={inputClass}
                    placeholder="Notes"
                    value={counterNotes}
                    onChange={(e) => setCounterNotes(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleCounterofferSave}
                  disabled={pending}
                  className="mt-3 rounded-full border border-white/10 px-4 py-2 text-sm text-brand-muted hover:text-brand-text"
                >
                  Save counteroffer
                </button>
              </div>
            </Section>

            <Section title="AI export">
              <select
                className={selectClass}
                value={exportFormat}
                onChange={(e) => setExportFormat(e.target.value as typeof exportFormat)}
              >
                <option value="summary_pdf">Summary (PDF-ready markdown)</option>
                <option value="comparison_table">Comparison table</option>
                <option value="negotiation_brief">Negotiation brief</option>
              </select>
              <button
                type="button"
                onClick={handleExportGenerate}
                disabled={pending || !latestFullReportId}
                className="mt-4 rounded-full border border-brand-teal/30 bg-brand-teal/10 px-4 py-2 text-sm font-semibold text-brand-teal disabled:opacity-50"
              >
                Generate export
              </button>
              {exportContent ? (
                <pre className="mt-4 max-h-64 overflow-auto rounded-xl border border-white/8 bg-brand-surface-2/50 p-4 text-xs whitespace-pre-wrap text-brand-text">
                  {exportContent}
                </pre>
              ) : null}
            </Section>
          </>
        ) : null}

        <Section title="Complete journey">
          {!isCompleted ? (
            <>
              <p className="text-sm text-brand-muted">
                Mark this workspace complete when you accept, decline, or walk away.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <select
                  className={selectClass}
                  value={promoteOfferId}
                  onChange={(e) => setPromoteOfferId(e.target.value)}
                >
                  <option value="">Promote accepted offer (optional)</option>
                  {offers.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.companyName}
                    </option>
                  ))}
                </select>
                {promoteOfferId ? (
                  <button
                    type="button"
                    onClick={handlePromoteOffer}
                    disabled={pending}
                    className="rounded-full border border-brand-teal/30 px-4 py-2 text-sm text-brand-teal"
                  >
                    Promote as current job
                  </button>
                ) : null}
              </div>
              <button
                type="button"
                onClick={handleCompleteWorkspace}
                disabled={pending}
                className="mt-4 rounded-full border border-brand-gold/30 bg-brand-gold/15 px-4 py-2 text-sm font-semibold text-brand-gold disabled:opacity-50"
              >
                Mark workspace complete
              </button>
            </>
          ) : (
            <p className="text-sm text-brand-teal">
              Completed
              {workspace.completedAt
                ? ` on ${new Date(workspace.completedAt).toLocaleDateString("en-US")}`
                : ""}
              .
            </p>
          )}
          <Link
            href="/settings"
            className="mt-4 inline-block text-sm text-brand-rose hover:underline"
          >
            Delete all my data →
          </Link>
        </Section>
      </div>
    </div>
  );
}
