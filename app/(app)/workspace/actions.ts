"use server";

import { createClient } from "@/lib/supabase/server";
import { calculateAdjustedValue } from "@/lib/math/adjusted-value";
import { normalizeOfferField, OfferField } from "@/lib/offers/field-values";
import { OfferFieldValuesSchema } from "@/lib/offers/field-schema";

export interface CreateWorkspaceInput {
  name: string;
}

export interface CreateOfferInput {
  workspaceId: string;
  companyName: string;
  title?: string;
  city?: string;
  state?: string;
  baseSalary?: number;
  targetBonusPct?: number;
  targetBonusValue?: number;
  signingBonus?: number;
  equityAnnualizedValue?: number;
  isCurrentJob?: boolean;
  status?: "draft" | "needs_review" | "confirmed" | "negotiating" | "accepted" | "declined" | "expired";
  benefits?: {
    employer401kValue?: number;
    employer401kMatchPct?: number;
    employer401kMaxMatchVal?: number;
    healthcarePremiumDeltaAnnual?: number;
    ptoValue?: number;
    ptoDays?: number;
  };
  commute?: {
    annualCost?: number;
    annualTimeValue?: number;
  };
  location?: {
    colIndex?: number;
  };
}

/**
 * Creates a workspace for the authenticated user.
 */
export async function createWorkspaceAction(input: CreateWorkspaceInput) {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("Unauthorized");
  }

  if (!input.name || typeof input.name !== "string" || input.name.trim() === "") {
    throw new Error("Workspace name is required");
  }

  const { data, error } = await supabase
    .from("workspaces")
    .insert({
      name: input.name.trim(),
      user_id: user.id,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

/**
 * Creates an offer for a workspace after validating user ownership and offer constraints.
 */
export async function createOfferAction(input: CreateOfferInput) {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("Unauthorized");
  }

  // 1. Verify workspace exists and belongs to the current user (RLS policy check emulation)
  const { data: workspace, error: wsError } = await supabase
    .from("workspaces")
    .select("id, user_id")
    .eq("id", input.workspaceId)
    .single();

  if (wsError || !workspace || workspace.user_id !== user.id) {
    throw new Error("Workspace not found or unauthorized");
  }

  // 2. Validate input constraints
  if (input.state !== undefined && input.state !== null && input.state.length !== 2) {
    throw new Error("State must be a 2-character code");
  }

  if (input.baseSalary !== undefined && input.baseSalary !== null && input.baseSalary < 0) {
    throw new Error("Base salary cannot be negative");
  }

  // 3. Count existing offers to enforce max 6 limit and assign offer_order
  const { data: existingOffers, error: offersError } = await supabase
    .from("offers")
    .select("offer_order")
    .eq("workspace_id", input.workspaceId);

  if (offersError) {
    throw new Error(offersError.message);
  }

  const existingOrders = (existingOffers || []).map((o: { offer_order: number }) => o.offer_order);
  if (existingOrders.length >= 6) {
    throw new Error("Workspace offer limit exceeded (max 6)");
  }

  const offerOrder = [0, 1, 2, 3, 4, 5].find((idx) => !existingOrders.includes(idx));
  if (offerOrder === undefined) {
    throw new Error("Workspace offer limit exceeded (max 6)");
  }

  // 4. Calculate adjusted value
  const mathInput = {
    compensation: {
      baseSalary: input.baseSalary,
      targetBonusValue: input.targetBonusValue,
      signingBonusAnnualized: input.signingBonus,
      equityAnnualizedValue: input.equityAnnualizedValue,
    },
    location: {
      city: input.city,
      state: input.state,
      colIndex: input.location?.colIndex,
    },
    benefits: input.benefits,
    commute: input.commute,
  };

  const breakdown = calculateAdjustedValue(mathInput);
  const adjustedValue = breakdown.adjustedValue;

  // 5. Build and validate field_values JSONB
  const fields: Record<string, OfferField> = {};
  if (input.companyName !== undefined) fields.companyName = normalizeOfferField({ value: input.companyName });
  if (input.title !== undefined) fields.title = normalizeOfferField({ value: input.title });
  if (input.city !== undefined) fields.city = normalizeOfferField({ value: input.city });
  if (input.state !== undefined) fields.state = normalizeOfferField({ value: input.state });
  if (input.baseSalary !== undefined) fields.baseSalary = normalizeOfferField({ value: input.baseSalary });
  if (input.targetBonusPct !== undefined) fields.targetBonusPct = normalizeOfferField({ value: input.targetBonusPct });
  if (input.targetBonusValue !== undefined) fields.targetBonusValue = normalizeOfferField({ value: input.targetBonusValue });
  if (input.signingBonus !== undefined) fields.signingBonus = normalizeOfferField({ value: input.signingBonus });
  if (input.equityAnnualizedValue !== undefined) fields.equityAnnualizedValue = normalizeOfferField({ value: input.equityAnnualizedValue });
  if (input.isCurrentJob !== undefined) fields.isCurrentJob = normalizeOfferField({ value: input.isCurrentJob });

  if (input.benefits) {
    if (input.benefits.employer401kValue !== undefined) {
      fields.employer401kValue = normalizeOfferField({ value: input.benefits.employer401kValue });
    }
    if (input.benefits.employer401kMatchPct !== undefined) {
      fields.employer401kMatchPct = normalizeOfferField({ value: input.benefits.employer401kMatchPct });
    }
    if (input.benefits.employer401kMaxMatchVal !== undefined) {
      fields.employer401kMaxMatchVal = normalizeOfferField({ value: input.benefits.employer401kMaxMatchVal });
    }
    if (input.benefits.healthcarePremiumDeltaAnnual !== undefined) {
      fields.healthcarePremiumDeltaAnnual = normalizeOfferField({ value: input.benefits.healthcarePremiumDeltaAnnual });
    }
    if (input.benefits.ptoValue !== undefined) {
      fields.ptoValue = normalizeOfferField({ value: input.benefits.ptoValue });
    }
    if (input.benefits.ptoDays !== undefined) {
      fields.ptoDays = normalizeOfferField({ value: input.benefits.ptoDays });
    }
  }

  if (input.commute) {
    if (input.commute.annualCost !== undefined) {
      fields.annualCost = normalizeOfferField({ value: input.commute.annualCost });
    }
    if (input.commute.annualTimeValue !== undefined) {
      fields.annualTimeValue = normalizeOfferField({ value: input.commute.annualTimeValue });
    }
  }

  if (input.location?.colIndex !== undefined) {
    fields.colIndex = normalizeOfferField({ value: input.location.colIndex });
  }

  const fieldValues = {
    schemaVersion: 1,
    fields,
  };

  // Validate field_values against Zod schema
  const parsedFieldValues = OfferFieldValuesSchema.parse(fieldValues);

  // 6. Insert offer into the database
  const { data: newOffer, error: insertError } = await supabase
    .from("offers")
    .insert({
      workspace_id: input.workspaceId,
      user_id: user.id,
      offer_order: offerOrder,
      company_name: input.companyName,
      title: input.title || null,
      city: input.city || null,
      state: input.state || null,
      base_salary: input.baseSalary !== undefined ? input.baseSalary : null,
      target_bonus_pct: input.targetBonusPct !== undefined ? input.targetBonusPct : null,
      target_bonus_value: input.targetBonusValue !== undefined ? input.targetBonusValue : null,
      signing_bonus: input.signingBonus !== undefined ? input.signingBonus : null,
      equity_annualized_value: input.equityAnnualizedValue !== undefined ? input.equityAnnualizedValue : null,
      is_current_job: input.isCurrentJob ?? false,
      status: input.status || "draft",
      adjusted_value: adjustedValue,
      adjusted_value_breakdown: breakdown,
      field_values: parsedFieldValues,
    })
    .select()
    .single();

  if (insertError) {
    throw new Error(insertError.message);
  }

  return newOffer;
}

/**
 * Generates a free teaser report snapshot without consuming Decision Pass quota.
 */
export async function generateTeaserReportAction(input: { workspaceId: string }) {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("Unauthorized");
  }

  const { data: workspace, error: workspaceError } = await supabase
    .from("workspaces")
    .select("id, user_id, input_version")
    .eq("id", input.workspaceId)
    .single();

  if (workspaceError || !workspace || workspace.user_id !== user.id) {
    throw new Error("Workspace not found or unauthorized");
  }

  const { data: offers, error: offersError } = await supabase
    .from("offers")
    .select("id, company_name, adjusted_value, adjusted_value_breakdown")
    .eq("workspace_id", input.workspaceId)
    .order("offer_order", { ascending: true });

  if (offersError) {
    throw new Error(offersError.message);
  }

  const rankings = (offers || [])
    .map((offer: { id: string; company_name: string; adjusted_value: number | null }) => ({
      offerId: offer.id,
      companyName: offer.company_name,
      adjustedValue: offer.adjusted_value,
    }))
    .sort((a, b) => (b.adjustedValue ?? 0) - (a.adjustedValue ?? 0));

  const { data: reportRun, error: insertError } = await supabase
    .from("report_runs")
    .insert({
      user_id: user.id,
      workspace_id: input.workspaceId,
      decision_pass_id: null,
      status: "completed",
      run_kind: "teaser",
      input_version: workspace.input_version,
      consumed_quota: false,
      completed_at: new Date().toISOString(),
      report_snapshot: { rankings },
      provider_metadata: { source: "workspace/generateTeaserReportAction" },
    })
    .select()
    .single();

  if (insertError || !reportRun) {
    throw new Error(insertError?.message || "Failed to create teaser report");
  }

  return {
    reportRunId: reportRun.id,
    rankings,
    inputVersion: workspace.input_version,
  };
}
