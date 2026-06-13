import type { OfferField } from "@/lib/offers/field-values";

/** Maps CreateOfferInput-shaped data to offers table columns. */
export interface OfferColumnInput {
  companyName?: string;
  title?: string;
  city?: string;
  state?: string;
  baseSalary?: number;
  targetBonusPct?: number;
  targetBonusValue?: number;
  signingBonus?: number;
  equityAnnualizedValue?: number;
  isCurrentJob?: boolean;
  status?: string;
  remotePolicy?: "remote" | "hybrid" | "in_person";
  weeklyHours?: number;
  officeDaysPerWeek?: number;
  expectedHoursPerWeek?: number;
  ptoDays?: number;
  ptoSickDays?: number;
  ptoHolidayDays?: number;
  parentalLeaveWeeks?: number;
  onCallExpectation?: string;
  healthPremiumAnnual?: number;
  deductibleAnnual?: number;
  oopMaxAnnual?: number;
  employer401kMatchPct?: number;
  employer401kMaxMatchAnnual?: number;
  hsaEmployerContribAnnual?: number;
  dentalVisionNotes?: string;
  lifeDisabilityIncluded?: boolean;
  tuitionReimbursementAnnual?: number;
  childcareBenefitAnnual?: number;
  commuterBenefitAnnual?: number;
  commuteMinutesRoundTrip?: number;
  commuteAnnualCost?: number;
  commuteAnnualTimeValue?: number;
  plannedHomeCity?: string;
  plannedHomeState?: string;
  homeAddress?: string;
  officeAddress?: string;
  carCostAnnual?: number;
  housingIntent?: "rent" | "buy" | "undecided";
  vestingSchedule?: string;
  equityStage?: string;
  commissionStructure?: string;
  annualRaiseExpectationPct?: number;
  raiseCadence?: string;
  geoLat?: number;
  geoLng?: number;
}

export function offerColumnsFromInput(
  input: OfferColumnInput
): Record<string, unknown> {
  const row: Record<string, unknown> = {};

  const set = (key: string, value: unknown) => {
    if (value !== undefined) row[key] = value;
  };

  set("company_name", input.companyName);
  set("title", input.title ?? null);
  set("city", input.city ?? null);
  set("state", input.state ?? null);
  set("base_salary", input.baseSalary ?? null);
  set("target_bonus_pct", input.targetBonusPct ?? null);
  set("target_bonus_value", input.targetBonusValue ?? null);
  set("signing_bonus", input.signingBonus ?? null);
  set("equity_annualized_value", input.equityAnnualizedValue ?? null);
  set("is_current_job", input.isCurrentJob ?? false);
  set("status", input.status ?? "draft");
  set("remote_policy", input.remotePolicy ?? null);
  set("weekly_hours", input.weeklyHours ?? null);
  set("office_days_per_week", input.officeDaysPerWeek ?? null);
  set("expected_hours_per_week", input.expectedHoursPerWeek ?? null);
  set("pto_days", input.ptoDays ?? null);
  set("pto_sick_days", input.ptoSickDays ?? null);
  set("pto_holiday_days", input.ptoHolidayDays ?? null);
  set("parental_leave_weeks", input.parentalLeaveWeeks ?? null);
  set("on_call_expectation", input.onCallExpectation ?? null);
  set("health_premium_annual", input.healthPremiumAnnual ?? null);
  set("deductible_annual", input.deductibleAnnual ?? null);
  set("oop_max_annual", input.oopMaxAnnual ?? null);
  set("employer_401k_match_pct", input.employer401kMatchPct ?? null);
  set("employer_401k_max_match_annual", input.employer401kMaxMatchAnnual ?? null);
  set("hsa_employer_contrib_annual", input.hsaEmployerContribAnnual ?? null);
  set("dental_vision_notes", input.dentalVisionNotes ?? null);
  set("life_disability_included", input.lifeDisabilityIncluded ?? null);
  set("tuition_reimbursement_annual", input.tuitionReimbursementAnnual ?? null);
  set("childcare_benefit_annual", input.childcareBenefitAnnual ?? null);
  set("commuter_benefit_annual", input.commuterBenefitAnnual ?? null);
  set("commute_minutes_round_trip", input.commuteMinutesRoundTrip ?? null);
  set("commute_annual_cost", input.commuteAnnualCost ?? null);
  set("commute_annual_time_value", input.commuteAnnualTimeValue ?? null);
  set("planned_home_city", input.plannedHomeCity ?? null);
  set("planned_home_state", input.plannedHomeState ?? null);
  set("home_address", input.homeAddress ?? null);
  set("office_address", input.officeAddress ?? null);
  set("car_cost_annual", input.carCostAnnual ?? null);
  set("housing_intent", input.housingIntent ?? null);
  set("vesting_schedule", input.vestingSchedule ?? null);
  set("equity_stage", input.equityStage ?? null);
  set("commission_structure", input.commissionStructure ?? null);
  set("annual_raise_expectation_pct", input.annualRaiseExpectationPct ?? null);
  set("raise_cadence", input.raiseCadence ?? null);
  set("geo_lat", input.geoLat ?? null);
  set("geo_lng", input.geoLng ?? null);

  return row;
}

export function fieldMetaFromFields(
  fields: Record<string, OfferField>
): Record<string, OfferField> {
  return fields;
}
