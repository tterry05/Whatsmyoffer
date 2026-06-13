"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isDecisionPassActive } from "@/lib/billing/entitlements";
import { calculateAdjustedValue } from "@/lib/math/adjusted-value";
import { normalizeOfferField, OfferField } from "@/lib/offers/field-values";
import { getTeaserEnrichmentHighlights } from "@/lib/enrichment/teaser-enrichment";
import { offerColumnsFromInput } from "@/lib/offers/offer-row-mapper";
import { buildPublicTeaserSnapshot } from "@/lib/teaser/teaser-payload";
import { getOrCreateUserWorkspaceId } from "@/lib/workspace/single-workspace";
import { nextInputVersion } from "@/lib/reports/report-state";
import { logger } from "@/lib/logging/logger";
import { CITY_COORDINATES } from "@/lib/city-coordinates";
import { geocodeCityState } from "@/lib/geocoding/nominatim";
import { fetchDrivingCommute } from "@/lib/enrichment/providers/google-maps";
import { resolveSingleOfferMathContext } from "@/lib/enrichment/resolve-offer-math-context";
import type { PriorityWeights } from "@/lib/math/priority-weights";
import {
  serializeWorkspacePriorityWeights,
} from "@/lib/workspace/priority-storage";
import type { EntitlementInfo } from "@/lib/workspace/types";

function logActionError(actionName: string, error: unknown, details?: Record<string, any>) {
  logger.error("workspace_action_failed", {
    action: actionName,
    error: error instanceof Error ? error.message : String(error),
    ...details,
  });
}

function failAction(
  actionName: string,
  error: unknown,
  message = "Something went wrong. Please try again."
): never {
  logActionError(actionName, error);
  throw new Error(message);
}


async function requireUser() {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("Unauthorized");
  }

  return { supabase, user };
}

async function requireWorkspace(supabase: ReturnType<typeof createClient>, workspaceId: string, userId: string) {
  const { data: workspace, error } = await supabase
    .from("workspaces")
    .select("id, user_id, input_version, status, priorities, current_offer_id")
    .eq("id", workspaceId)
    .single();

  if (error || !workspace || workspace.user_id !== userId) {
    throw new Error("Workspace not found or unauthorized");
  }

  return workspace;
}

async function bumpWorkspaceInputVersion(
  supabase: ReturnType<typeof createClient>,
  workspaceId: string,
  currentVersion: number
) {
  const { error } = await supabase
    .from("workspaces")
    .update({ input_version: nextInputVersion(currentVersion) })
    .eq("id", workspaceId);

  if (error) {
    failAction("bumpWorkspaceInputVersion", error);
  }
}

function buildOfferFields(input: CreateOfferInput): Record<string, OfferField> {
  const fields: Record<string, OfferField> = {};
  if (input.companyName !== undefined) fields.companyName = normalizeOfferField({ value: input.companyName });
  if (input.title !== undefined) fields.title = normalizeOfferField({ value: input.title });
  if (input.city !== undefined) fields.city = normalizeOfferField({ value: input.city });
  if (input.state !== undefined) fields.state = normalizeOfferField({ value: input.state });
  if (input.baseSalary !== undefined) fields.baseSalary = normalizeOfferField({ value: input.baseSalary });
  if (input.targetBonusPct !== undefined) fields.targetBonusPct = normalizeOfferField({ value: input.targetBonusPct });
  if (input.targetBonusValue !== undefined) fields.targetBonusValue = normalizeOfferField({ value: input.targetBonusValue });
  if (input.signingBonus !== undefined) fields.signingBonus = normalizeOfferField({ value: input.signingBonus });
  if (input.equityAnnualizedValue !== undefined) {
    fields.equityAnnualizedValue = normalizeOfferField({ value: input.equityAnnualizedValue });
  }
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
      fields.healthcarePremiumDeltaAnnual = normalizeOfferField({
        value: input.benefits.healthcarePremiumDeltaAnnual,
      });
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
    if (input.commute.commuteMinutes !== undefined) {
      fields.commuteMinutes = normalizeOfferField({ value: input.commute.commuteMinutes });
    }
  }

  if (input.location?.colIndex !== undefined) {
    fields.colIndex = normalizeOfferField({ value: input.location.colIndex });
  }

  if (input.workStructure?.remotePolicy !== undefined) {
    fields.remotePolicy = normalizeOfferField({ value: input.workStructure.remotePolicy });
  }
  if (input.workStructure?.ptoDays !== undefined) {
    fields.ptoDays = normalizeOfferField({ value: input.workStructure.ptoDays });
  }
  if (input.workStructure?.weeklyHours !== undefined) {
    fields.weeklyHours = normalizeOfferField({ value: input.workStructure.weeklyHours });
  }

  return fields;
}

function mapInputToOfferColumns(input: CreateOfferInput) {
  return offerColumnsFromInput({
    companyName: input.companyName,
    title: input.title,
    city: input.city,
    state: input.state,
    baseSalary: input.baseSalary,
    targetBonusPct: input.targetBonusPct,
    targetBonusValue: input.targetBonusValue,
    signingBonus: input.signingBonus,
    equityAnnualizedValue: input.equityAnnualizedValue,
    isCurrentJob: input.isCurrentJob,
    status: input.status,
    remotePolicy: input.workStructure?.remotePolicy,
    weeklyHours: input.workStructure?.weeklyHours,
    ptoDays: input.workStructure?.ptoDays ?? input.benefits?.ptoDays,
    healthPremiumAnnual: input.benefits?.healthcarePremiumDeltaAnnual,
    employer401kMatchPct: input.benefits?.employer401kMatchPct,
    employer401kMaxMatchAnnual: input.benefits?.employer401kMaxMatchVal,
    commuteMinutesRoundTrip: input.commute?.commuteMinutes
      ? input.commute.commuteMinutes * 2
      : undefined,
    commuteAnnualCost: input.commute?.annualCost,
    commuteAnnualTimeValue: input.commute?.annualTimeValue,
    plannedHomeCity: input.location?.plannedHomeCity,
    plannedHomeState: input.location?.plannedHomeState,
    homeAddress: input.location?.homeAddress,
    officeAddress: input.location?.officeAddress,
    carCostAnnual: input.location?.carCostAnnual,
    housingIntent: input.location?.housingIntent,
    vestingSchedule: input.compensation?.vestingSchedule,
    equityStage: input.compensation?.equityStage,
    commissionStructure: input.compensation?.commissionStructure,
    annualRaiseExpectationPct: input.compensation?.annualRaiseExpectationPct,
    raiseCadence: input.compensation?.raiseCadence,
    officeDaysPerWeek: input.workStructure?.officeDaysPerWeek,
    expectedHoursPerWeek: input.workStructure?.expectedHoursPerWeek,
    parentalLeaveWeeks: input.workStructure?.parentalLeaveWeeks,
    ptoSickDays: input.workStructure?.ptoSickDays,
    ptoHolidayDays: input.workStructure?.ptoHolidayDays,
    onCallExpectation: input.workStructure?.onCallExpectation,
    deductibleAnnual: input.benefits?.deductibleAnnual,
    oopMaxAnnual: input.benefits?.oopMaxAnnual,
    hsaEmployerContribAnnual: input.benefits?.hsaEmployerContribAnnual,
    commuterBenefitAnnual: input.benefits?.commuterBenefitAnnual,
    dentalVisionNotes: input.benefits?.dentalVisionNotes,
    lifeDisabilityIncluded: input.benefits?.lifeDisabilityIncluded,
    tuitionReimbursementAnnual: input.benefits?.tuitionReimbursementAnnual,
    childcareBenefitAnnual: input.benefits?.childcareBenefitAnnual,
  });
}

async function attachGeocodeFields(
  fields: Record<string, OfferField>,
  city?: string,
  state?: string
) {
  if (!city?.trim() || !state?.trim() || city.toLowerCase() === "remote") {
    return;
  }

  const cityKey = city.trim();
  const locationKey = `${cityKey}, ${state.trim()}`;
  if (CITY_COORDINATES[cityKey] || CITY_COORDINATES[locationKey]) {
    return;
  }

  const geo = await geocodeCityState(cityKey, state.trim());
  if (!geo) return;

  fields.geoLat = normalizeOfferField({ value: geo.lat, source: "enriched" });
  fields.geoLng = normalizeOfferField({ value: geo.lng, source: "enriched" });
}

async function attachCommuteFields(
  fields: Record<string, OfferField>,
  input: Pick<CreateOfferInput, "location" | "commute">
) {
  const home = input.location?.homeAddress?.trim();
  const office = input.location?.officeAddress?.trim();
  if (!home || !office) return;

  if (input.commute?.annualCost != null && input.commute.annualCost > 0) {
    return;
  }

  const estimate = await fetchDrivingCommute(home, office);
  if (!estimate) return;

  fields.annualCost = normalizeOfferField({
    value: estimate.annualCostEstimate,
    source: "enriched",
  });
  fields.commuteMinutes = normalizeOfferField({
    value: estimate.roundTripMinutes,
    source: "enriched",
  });
}

async function buildLocationMathInput(
  city?: string | null,
  state?: string | null,
  colIndexOverride?: number | null
) {
  const cached = await resolveSingleOfferMathContext(city, state);
  return {
    city: city ?? undefined,
    state: state ?? undefined,
    colIndex: colIndexOverride ?? cached.colIndex,
    totalEffectiveTaxRate: cached.totalEffectiveTaxRate,
  };
}

function validateOfferInput(
  input: Pick<
    CreateOfferInput,
    | "state"
    | "baseSalary"
    | "signingBonus"
    | "targetBonusValue"
    | "equityAnnualizedValue"
    | "benefits"
    | "commute"
    | "location"
    | "workStructure"
  >
) {
  if (input.state !== undefined && input.state !== null && input.state.length !== 2) {
    throw new Error("State must be a 2-character code");
  }

  const numericFields: Array<[string, number | undefined | null]> = [
    ["Base salary", input.baseSalary],
    ["Signing bonus", input.signingBonus],
    ["Target bonus value", input.targetBonusValue],
    ["Equity annualized value", input.equityAnnualizedValue],
    ["401(k) value", input.benefits?.employer401kValue],
    ["401(k) match percent", input.benefits?.employer401kMatchPct],
    ["401(k) max match value", input.benefits?.employer401kMaxMatchVal],
    ["Healthcare premium delta", input.benefits?.healthcarePremiumDeltaAnnual],
    ["PTO value", input.benefits?.ptoValue],
    ["PTO days", input.benefits?.ptoDays],
    ["Commute cost", input.commute?.annualCost],
    ["Commute time value", input.commute?.annualTimeValue],
    ["Commute minutes", input.commute?.commuteMinutes],
    ["Cost-of-living index", input.location?.colIndex],
    ["PTO days", input.workStructure?.ptoDays],
    ["Weekly hours", input.workStructure?.weeklyHours],
  ];

  for (const [label, value] of numericFields) {
    if (value !== undefined && value !== null && value < 0) {
      throw new Error(`${label} cannot be negative`);
    }
  }
}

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
  location?: {
    colIndex?: number;
    plannedHomeCity?: string;
    plannedHomeState?: string;
    homeAddress?: string;
    officeAddress?: string;
    carCostAnnual?: number;
    housingIntent?: "rent" | "buy" | "undecided";
  };
  compensation?: {
    vestingSchedule?: string;
    equityStage?: string;
    commissionStructure?: string;
    annualRaiseExpectationPct?: number;
    raiseCadence?: string;
  };
  workStructure?: {
    remotePolicy?: "remote" | "hybrid" | "in_person";
    ptoDays?: number;
    ptoSickDays?: number;
    ptoHolidayDays?: number;
    weeklyHours?: number;
    officeDaysPerWeek?: number;
    expectedHoursPerWeek?: number;
    parentalLeaveWeeks?: number;
    onCallExpectation?: string;
  };
  benefits?: {
    employer401kValue?: number;
    employer401kMatchPct?: number;
    employer401kMaxMatchVal?: number;
    healthcarePremiumDeltaAnnual?: number;
    ptoValue?: number;
    ptoDays?: number;
    deductibleAnnual?: number;
    oopMaxAnnual?: number;
    hsaEmployerContribAnnual?: number;
    commuterBenefitAnnual?: number;
    dentalVisionNotes?: string;
    lifeDisabilityIncluded?: boolean;
    tuitionReimbursementAnnual?: number;
    childcareBenefitAnnual?: number;
  };
  commute?: {
    annualCost?: number;
    annualTimeValue?: number;
    commuteMinutes?: number;
  };
}

/**
 * Returns or creates the user's single workspace (v1).
 */
export async function createWorkspaceAction(input: CreateWorkspaceInput) {
  try {
    const { supabase, user } = await requireUser();
    const name = input.name?.trim() || "My offer decision";
    const workspaceId = await getOrCreateUserWorkspaceId(supabase, user.id, name);

    const { data, error } = await supabase
      .from("workspaces")
      .update({ name })
      .eq("id", workspaceId)
      .eq("user_id", user.id)
      .select()
      .single();

    if (error) {
      failAction("updateWorkspaceProfile", error);
    }

    return data;
  } catch (error) {
    logActionError("createWorkspaceAction", error, { input });
    throw error;
  }
}

/**
 * Creates an offer for a workspace after validating user ownership and offer constraints.
 */
export async function createOfferAction(input: CreateOfferInput) {
  try {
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
      .select("id, user_id, input_version")
      .eq("id", input.workspaceId)
      .single();

    if (wsError || !workspace || workspace.user_id !== user.id) {
      throw new Error("Workspace not found or unauthorized");
    }

    validateOfferInput(input);

    // 3. Count existing offers to enforce max 6 limit and assign offer_order
    const { data: existingOffers, error: offersError } = await supabase
      .from("offers")
      .select("offer_order")
      .eq("workspace_id", input.workspaceId);

    if (offersError) {
      failAction("createOffer", offersError);
    }

    const existingOrders = (existingOffers || []).map((o: { offer_order: number }) => o.offer_order);
    if (existingOrders.length >= 6) {
      throw new Error("Workspace offer limit exceeded (max 6)");
    }

    const offerOrder = [0, 1, 2, 3, 4, 5].find((idx) => !existingOrders.includes(idx));
    if (offerOrder === undefined) {
      throw new Error("Workspace offer limit exceeded (max 6)");
    }

    if (input.isCurrentJob) {
      await supabase
        .from("offers")
        .update({ is_current_job: false })
        .eq("workspace_id", input.workspaceId);
    }

    // 4. Calculate adjusted value
    const locationMath = await buildLocationMathInput(
      input.city,
      input.state,
      input.location?.colIndex
    );

    const mathInput = {
      compensation: {
        baseSalary: input.baseSalary,
        targetBonusValue: input.targetBonusValue,
        signingBonusAnnualized: input.signingBonus,
        equityAnnualizedValue: input.equityAnnualizedValue,
      },
      location: locationMath,
      benefits: input.benefits,
      commute: input.commute,
    };

    const breakdown = calculateAdjustedValue(mathInput);
    const adjustedValue = breakdown.adjustedValue;

    const fields = buildOfferFields(input);
    await attachGeocodeFields(fields, input.city, input.state);
    await attachCommuteFields(fields, input);

    const fieldMeta = { fields };
    const columnRow = mapInputToOfferColumns(input);

    const { data: newOffer, error: insertError } = await supabase
      .from("offers")
      .insert({
        workspace_id: input.workspaceId,
        user_id: user.id,
        offer_order: offerOrder,
        adjusted_value: adjustedValue,
        adjusted_value_breakdown: breakdown,
        field_meta: fieldMeta,
        field_values: { schemaVersion: 1, fields: {} },
        geo_lat: typeof columnRow.geo_lat === "number" ? columnRow.geo_lat : fields.geoLat?.value,
        geo_lng: typeof columnRow.geo_lng === "number" ? columnRow.geo_lng : fields.geoLng?.value,
        ...columnRow,
      })
      .select()
      .single();

    if (insertError) {
      failAction("createOffer", insertError);
    }

    await bumpWorkspaceInputVersion(supabase, input.workspaceId, workspace.input_version ?? 1);
    revalidatePath(`/workspace/${input.workspaceId}`);
    revalidatePath("/workspace");

    return newOffer;
  } catch (error) {
    logActionError("createOfferAction", error, { workspaceId: input.workspaceId });
    throw error;
  }
}

export interface UpdateOfferInput extends CreateOfferInput {
  offerId: string;
}

/**
 * Updates an offer and bumps workspace input_version.
 */
export async function updateOfferAction(input: UpdateOfferInput) {
  try {
    const { supabase, user } = await requireUser();
    const workspace = await requireWorkspace(supabase, input.workspaceId, user.id);

    validateOfferInput(input);

    const { data: existingOffer, error: offerError } = await supabase
      .from("offers")
      .select("*")
      .eq("id", input.offerId)
      .eq("workspace_id", input.workspaceId)
      .single();

    if (offerError || !existingOffer) {
      throw new Error("Offer not found");
    }

    const city = input.city ?? existingOffer.city;
    const state = input.state ?? existingOffer.state;

    const locationMath = await buildLocationMathInput(
      city,
      state,
      input.location?.colIndex
    );

    const mathInput = {
      compensation: {
        baseSalary: input.baseSalary ?? existingOffer.base_salary,
        targetBonusValue: input.targetBonusValue ?? existingOffer.target_bonus_value,
        signingBonusAnnualized: input.signingBonus ?? existingOffer.signing_bonus,
        equityAnnualizedValue: input.equityAnnualizedValue ?? existingOffer.equity_annualized_value,
      },
      location: locationMath,
      benefits: input.benefits,
      commute: input.commute,
    };

    const breakdown = calculateAdjustedValue(mathInput);
    const fields = buildOfferFields(input);
    const existingFieldValues = (existingOffer.field_values as { fields?: Record<string, OfferField> })?.fields ?? {};
    const mergedFields = { ...existingFieldValues, ...fields };
    await attachGeocodeFields(mergedFields, city ?? undefined, state ?? undefined);
    await attachCommuteFields(mergedFields, input);

    const fieldMeta = { fields: mergedFields };
    const columnRow = mapInputToOfferColumns({
      ...input,
      companyName: input.companyName ?? existingOffer.company_name,
    });

    const { data: updatedOffer, error: updateError } = await supabase
      .from("offers")
      .update({
        ...columnRow,
        adjusted_value: breakdown.adjustedValue,
        adjusted_value_breakdown: breakdown,
        field_meta: fieldMeta,
        field_values: { schemaVersion: 1, fields: {} },
        geo_lat:
          typeof columnRow.geo_lat === "number"
            ? columnRow.geo_lat
            : mergedFields.geoLat?.value ?? existingOffer.geo_lat,
        geo_lng:
          typeof columnRow.geo_lng === "number"
            ? columnRow.geo_lng
            : mergedFields.geoLng?.value ?? existingOffer.geo_lng,
      })
      .eq("id", input.offerId)
      .select()
      .single();

    if (updateError || !updatedOffer) {
      failAction("updateOffer", updateError, "Failed to update offer");
    }

    await bumpWorkspaceInputVersion(supabase, input.workspaceId, workspace.input_version);
    revalidatePath(`/workspace/${input.workspaceId}`);

    return updatedOffer;
  } catch (error) {
    logActionError("updateOfferAction", error, { workspaceId: input.workspaceId, offerId: input.offerId });
    throw error;
  }
}

/**
 * Deletes an offer and bumps workspace input_version.
 */
export async function deleteOfferAction(input: { workspaceId: string; offerId: string }) {
  try {
    const { supabase, user } = await requireUser();
    const workspace = await requireWorkspace(supabase, input.workspaceId, user.id);

    const { error: deleteError } = await supabase
      .from("offers")
      .delete()
      .eq("id", input.offerId)
      .eq("workspace_id", input.workspaceId);

    if (deleteError) {
      failAction("deleteOffer", deleteError);
    }

    await bumpWorkspaceInputVersion(supabase, input.workspaceId, workspace.input_version);
    revalidatePath(`/workspace/${input.workspaceId}`);

    return { deleted: true };
  } catch (error) {
    logActionError("deleteOfferAction", error, { workspaceId: input.workspaceId, offerId: input.offerId });
    throw error;
  }
}

/**
 * Updates workspace decision priorities.
 */
export async function updateWorkspacePrioritiesAction(input: {
  workspaceId: string;
  weights: PriorityWeights;
}) {
  try {
    const { supabase, user } = await requireUser();
    const workspace = await requireWorkspace(supabase, input.workspaceId, user.id);

    const { error } = await supabase
      .from("workspaces")
      .update({
        priorities: serializeWorkspacePriorityWeights(input.weights),
        input_version: nextInputVersion(workspace.input_version),
      })
      .eq("id", input.workspaceId);

    if (error) {
      failAction("updateWorkspaceProfile", error);
    }

    revalidatePath(`/workspace/${input.workspaceId}`);
    return { weights: input.weights };
  } catch (error) {
    logActionError("updateWorkspacePrioritiesAction", error, { workspaceId: input.workspaceId });
    throw error;
  }
}

/**
 * Marks a workspace as completed.
 */
export async function completeWorkspaceAction(input: { workspaceId: string }) {
  try {
    const { supabase, user } = await requireUser();
    await requireWorkspace(supabase, input.workspaceId, user.id);

    const { error } = await supabase
      .from("workspaces")
      .update({
        status: "completed",
        completed_at: new Date().toISOString(),
      })
      .eq("id", input.workspaceId);

    if (error) {
      failAction("updateWorkspaceProfile", error);
    }

    revalidatePath(`/workspace/${input.workspaceId}`);
    revalidatePath("/workspace");
    return { completed: true };
  } catch (error) {
    logActionError("completeWorkspaceAction", error, { workspaceId: input.workspaceId });
    throw error;
  }
}

/**
 * Promotes an accepted offer to the user's current job baseline.
 */
export async function promoteAcceptedOfferAction(input: { workspaceId: string; offerId: string }) {
  try {
    const { supabase, user } = await requireUser();
    await requireWorkspace(supabase, input.workspaceId, user.id);

    const { data: offer, error: offerError } = await supabase
      .from("offers")
      .select("id, status")
      .eq("id", input.offerId)
      .eq("workspace_id", input.workspaceId)
      .single();

    if (offerError || !offer) {
      throw new Error("Offer not found");
    }

    await supabase
      .from("offers")
      .update({ is_current_job: false })
      .eq("workspace_id", input.workspaceId);

    const { error: offerUpdateError } = await supabase
      .from("offers")
      .update({ status: "accepted", is_current_job: true })
      .eq("id", input.offerId);

    if (offerUpdateError) {
      failAction("setCurrentOffer", offerUpdateError);
    }

    const { error: workspaceError } = await supabase
      .from("workspaces")
      .update({ current_offer_id: input.offerId })
      .eq("id", input.workspaceId);

    if (workspaceError) {
      failAction("setCurrentOffer", workspaceError);
    }

    revalidatePath(`/workspace/${input.workspaceId}`);
    return { currentOfferId: input.offerId };
  } catch (error) {
    logActionError("promoteAcceptedOfferAction", error, { workspaceId: input.workspaceId, offerId: input.offerId });
    throw error;
  }
}

/**
 * Returns active Decision Pass entitlement for the current user.
 */
export async function getWorkspaceEntitlementAction(): Promise<EntitlementInfo> {
  try {
    const { supabase, user } = await requireUser();

    const { data: activePass } = await supabase
      .from("decision_passes")
      .select("id, status, starts_at, expires_at, report_limit, report_runs_used")
      .eq("user_id", user.id)
      .eq("status", "active")
      .gte("expires_at", new Date().toISOString())
      .order("expires_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!activePass || !isDecisionPassActive({
      status: activePass.status,
      startsAt: activePass.starts_at,
      expiresAt: activePass.expires_at,
    })) {
      return { active: false, pass: null };
    }

    const remaining = Math.max(0, activePass.report_limit - activePass.report_runs_used);

    return {
      active: true,
      pass: {
        id: activePass.id,
        expiresAt: activePass.expires_at,
        reportLimit: activePass.report_limit,
        reportRunsUsed: activePass.report_runs_used,
        remaining,
      },
    };
  } catch (error) {
    logActionError("getWorkspaceEntitlementAction", error);
    throw error;
  }
}

/**
 * Persists a negotiation script as a completed negotiation report run.
 */
export async function saveNegotiationScriptAction(input: {
  workspaceId: string;
  targetOfferId: string;
  tone: "professional" | "assertive" | "warm";
  audience: "recruiter" | "hiring_manager" | "hr";
  script: string;
  decisionPassId?: string | null;
}) {
  try {
    const { supabase, user } = await requireUser();
    const workspace = await requireWorkspace(supabase, input.workspaceId, user.id);

    const snapshot = {
      schemaVersion: 1,
      targetOfferId: input.targetOfferId,
      tone: input.tone,
      audience: input.audience,
      script: input.script,
      counteroffers: [] as Array<{ amount?: number; notes?: string; loggedAt: string }>,
    };

    const { data: reportRun, error } = await supabase
      .from("report_runs")
      .insert({
        user_id: user.id,
        workspace_id: input.workspaceId,
        decision_pass_id: input.decisionPassId ?? null,
        status: "completed",
        run_kind: "negotiation",
        input_version: workspace.input_version,
        consumed_quota: false,
        completed_at: new Date().toISOString(),
        report_snapshot: snapshot,
        provider_metadata: { source: "workspace/saveNegotiationScriptAction" },
      })
      .select()
      .single();

    if (error || !reportRun) {
      failAction("saveNegotiationScript", error, "Failed to save negotiation script");
    }

    revalidatePath(`/workspace/${input.workspaceId}`);
    return { reportRunId: reportRun.id, snapshot };
  } catch (error) {
    logActionError("saveNegotiationScriptAction", error, { workspaceId: input.workspaceId, targetOfferId: input.targetOfferId });
    throw error;
  }
}

/**
 * Appends a counteroffer to an existing negotiation run or creates a new one.
 */
export async function saveCounterofferAction(input: {
  workspaceId: string;
  negotiationRunId?: string;
  amount?: number;
  notes?: string;
}) {
  try {
    const { supabase, user } = await requireUser();
    const workspace = await requireWorkspace(supabase, input.workspaceId, user.id);

    const entry = {
      amount: input.amount,
      notes: input.notes,
      loggedAt: new Date().toISOString(),
    };

    if (input.negotiationRunId) {
      const { data: existing, error: fetchError } = await supabase
        .from("report_runs")
        .select("id, report_snapshot")
        .eq("id", input.negotiationRunId)
        .eq("workspace_id", input.workspaceId)
        .eq("run_kind", "negotiation")
        .single();

      if (fetchError || !existing) {
        throw new Error("Negotiation run not found");
      }

      const snapshot = (existing.report_snapshot as Record<string, unknown>) ?? {};
      const counteroffers = Array.isArray(snapshot.counteroffers)
        ? [...(snapshot.counteroffers as typeof entry[]), entry]
        : [entry];

      const { error: updateError } = await supabase
        .from("report_runs")
        .update({ report_snapshot: { ...snapshot, counteroffers } })
        .eq("id", input.negotiationRunId);

      if (updateError) {
        failAction("saveCounteroffer", updateError);
      }

      revalidatePath(`/workspace/${input.workspaceId}`);
      return { reportRunId: input.negotiationRunId, counteroffers };
    }

    const snapshot = {
      schemaVersion: 1,
      counteroffers: [entry],
    };

    const { data: reportRun, error } = await supabase
      .from("report_runs")
      .insert({
        user_id: user.id,
        workspace_id: input.workspaceId,
        status: "completed",
        run_kind: "negotiation",
        input_version: workspace.input_version,
        consumed_quota: false,
        completed_at: new Date().toISOString(),
        report_snapshot: snapshot,
        provider_metadata: { source: "workspace/saveCounterofferAction" },
      })
      .select()
      .single();

    if (error || !reportRun) {
      failAction("saveCounteroffer", error, "Failed to save counteroffer");
    }

    revalidatePath(`/workspace/${input.workspaceId}`);
    return { reportRunId: reportRun.id, counteroffers: [entry] };
  } catch (error) {
    logActionError("saveCounterofferAction", error, { workspaceId: input.workspaceId, negotiationRunId: input.negotiationRunId });
    throw error;
  }
}

/**
 * Generates a free teaser report snapshot without consuming Decision Pass quota.
 */
export async function generateTeaserReportAction(input: { workspaceId: string }) {
  try {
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
      .select("id, company_name, city, state, adjusted_value, adjusted_value_breakdown")
      .eq("workspace_id", input.workspaceId)
      .order("offer_order", { ascending: true });

    if (offersError) {
      failAction("createOffer", offersError);
    }

    const rankings = (offers || [])
      .map((offer: { id: string; company_name: string; adjusted_value: number | null }) => ({
        offerId: offer.id,
        companyName: offer.company_name,
        adjustedValue: offer.adjusted_value,
      }))
      .sort((a, b) => (b.adjustedValue ?? 0) - (a.adjustedValue ?? 0));

    const enrichmentByOffer = await Promise.all(
      (offers || []).map(
        async (offer: {
          id: string;
          company_name: string;
          city: string | null;
          state: string | null;
        }) => ({
          offerId: offer.id,
          highlights: await getTeaserEnrichmentHighlights({
            companyName: offer.company_name,
            city: offer.city,
            state: offer.state,
          }),
        })
      )
    );

    const publicSnapshot = buildPublicTeaserSnapshot({ rankings, enrichmentByOffer });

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
        report_snapshot: {
          schemaVersion: 2,
          public: publicSnapshot,
          internal: { rankings, enrichmentByOffer },
        },
        provider_metadata: { source: "workspace/generateTeaserReportAction", mode: "cache-only" },
      })
      .select()
      .single();

    if (insertError || !reportRun) {
      failAction("generateTeaserReport", insertError, "Failed to create teaser report");
    }

    return {
      reportRunId: reportRun.id,
      publicSnapshot,
      inputVersion: workspace.input_version,
    };
  } catch (error) {
    logActionError("generateTeaserReportAction", error, { workspaceId: input.workspaceId });
    throw error;
  }
}

/**
 * Reorders an offer within a workspace by swapping offer_order with an adjacent offer.
 */
export async function reorderOfferAction(
  workspaceId: string,
  offerId: string,
  direction: "up" | "down"
) {
  const { createClient } = await import("@/lib/supabase/server");
  const supabase = createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("Unauthorized");
  }

  const { data: workspace, error: wsError } = await supabase
    .from("workspaces")
    .select("id, user_id, input_version")
    .eq("id", workspaceId)
    .single();

  if (wsError || !workspace || workspace.user_id !== user.id) {
    throw new Error("Workspace not found or unauthorized");
  }

  const { data: offer, error: fetchErr } = await supabase
    .from("offers")
    .select("id, offer_order")
    .eq("id", offerId)
    .eq("workspace_id", workspaceId)
    .single();

  if (fetchErr || !offer) throw new Error("Offer not found");

  const comparison = direction === "up" ? "lt" : "gt";
  const sortOrder = direction === "up" ? "desc" : "asc";

  const { data: adjacent, error: adjErr } = await supabase
    .from("offers")
    .select("id, offer_order")
    .eq("workspace_id", workspaceId)
    .filter("offer_order", comparison, offer.offer_order)
    .order("offer_order", { ascending: direction === "down" })
    .limit(1)
    .single();

  if (adjErr || !adjacent) return;

  const { error: swapErr } = await supabase.rpc("swap_offer_order", {
    p_offer_a: offer.id,
    p_order_a: offer.offer_order,
    p_offer_b: adjacent.id,
    p_order_b: adjacent.offer_order,
  });

  if (swapErr) throw swapErr;

  await bumpWorkspaceInputVersion(supabase, workspaceId, workspace.input_version ?? 1);

  const { revalidatePath } = await import("next/cache");
  revalidatePath(`/workspace/${workspaceId}`);
}
