/** Supabase select fragment for full offer row (column-first storage). */
export const OFFER_DETAIL_SELECT =
  "id, company_name, title, city, state, base_salary, target_bonus_pct, target_bonus_value, signing_bonus, equity_annualized_value, is_current_job, status, adjusted_value, offer_order, field_meta, remote_policy, weekly_hours, office_days_per_week, expected_hours_per_week, pto_days, pto_sick_days, pto_holiday_days, parental_leave_weeks, on_call_expectation, health_premium_annual, deductible_annual, oop_max_annual, employer_401k_match_pct, employer_401k_max_match_annual, hsa_employer_contrib_annual, dental_vision_notes, life_disability_included, tuition_reimbursement_annual, childcare_benefit_annual, commuter_benefit_annual, commute_minutes_round_trip, commute_annual_cost, commute_annual_time_value, planned_home_city, planned_home_state, home_address, office_address, car_cost_annual, housing_intent, vesting_schedule, equity_stage, commission_structure, annual_raise_expectation_pct, raise_cadence, geo_lat, geo_lng";

export interface DbOfferRow {
  id: string;
  company_name: string | null;
  title: string | null;
  city: string | null;
  state: string | null;
  base_salary: number | null;
  target_bonus_pct: number | null;
  target_bonus_value: number | null;
  signing_bonus: number | null;
  equity_annualized_value: number | null;
  is_current_job: boolean;
  status: string;
  adjusted_value: number | null;
  offer_order: number;
  field_meta: unknown;
  remote_policy: string | null;
  weekly_hours: number | null;
  office_days_per_week: number | null;
  expected_hours_per_week: number | null;
  pto_days: number | null;
  pto_sick_days: number | null;
  pto_holiday_days: number | null;
  parental_leave_weeks: number | null;
  on_call_expectation: string | null;
  health_premium_annual: number | null;
  deductible_annual: number | null;
  oop_max_annual: number | null;
  employer_401k_match_pct: number | null;
  employer_401k_max_match_annual: number | null;
  hsa_employer_contrib_annual: number | null;
  dental_vision_notes: string | null;
  life_disability_included: boolean | null;
  tuition_reimbursement_annual: number | null;
  childcare_benefit_annual: number | null;
  commuter_benefit_annual: number | null;
  commute_minutes_round_trip: number | null;
  commute_annual_cost: number | null;
  commute_annual_time_value: number | null;
  planned_home_city: string | null;
  planned_home_state: string | null;
  home_address: string | null;
  office_address: string | null;
  car_cost_annual: number | null;
  housing_intent: string | null;
  vesting_schedule: string | null;
  equity_stage: string | null;
  commission_structure: string | null;
  annual_raise_expectation_pct: number | null;
  raise_cadence: string | null;
  geo_lat: number | null;
  geo_lng: number | null;
}

export function mapDbOfferToClientRow(o: DbOfferRow) {
  return {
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
    fieldMeta: o.field_meta,
    remotePolicy: o.remote_policy,
    weeklyHours: o.weekly_hours,
    officeDaysPerWeek: o.office_days_per_week,
    expectedHoursPerWeek: o.expected_hours_per_week,
    ptoDays: o.pto_days,
    ptoSickDays: o.pto_sick_days,
    ptoHolidayDays: o.pto_holiday_days,
    parentalLeaveWeeks: o.parental_leave_weeks,
    onCallExpectation: o.on_call_expectation,
    healthPremiumAnnual: o.health_premium_annual,
    deductibleAnnual: o.deductible_annual,
    oopMaxAnnual: o.oop_max_annual,
    employer401kMatchPct: o.employer_401k_match_pct,
    employer401kMaxMatchAnnual: o.employer_401k_max_match_annual,
    hsaEmployerContribAnnual: o.hsa_employer_contrib_annual,
    dentalVisionNotes: o.dental_vision_notes,
    lifeDisabilityIncluded: o.life_disability_included,
    tuitionReimbursementAnnual: o.tuition_reimbursement_annual,
    childcareBenefitAnnual: o.childcare_benefit_annual,
    commuterBenefitAnnual: o.commuter_benefit_annual,
    commuteMinutesRoundTrip: o.commute_minutes_round_trip,
    commuteAnnualCost: o.commute_annual_cost,
    commuteAnnualTimeValue: o.commute_annual_time_value,
    plannedHomeCity: o.planned_home_city,
    plannedHomeState: o.planned_home_state,
    homeAddress: o.home_address,
    officeAddress: o.office_address,
    carCostAnnual: o.car_cost_annual,
    housingIntent: o.housing_intent as "rent" | "buy" | "undecided" | null,
    vestingSchedule: o.vesting_schedule,
    equityStage: o.equity_stage,
    commissionStructure: o.commission_structure,
    annualRaiseExpectationPct: o.annual_raise_expectation_pct,
    raiseCadence: o.raise_cadence,
    geoLat: o.geo_lat,
    geoLng: o.geo_lng,
  };
}

/** Bridge column storage to legacy field_values shape used by ranking math. */
export function offerColumnsToFieldValues(
  o: ReturnType<typeof mapDbOfferToClientRow>
): { fields: Record<string, { value: unknown }> } {
  const fields: Record<string, { value: unknown }> = {};
  const add = (key: string, value: unknown) => {
    if (value != null && value !== "") fields[key] = { value };
  };

  add("geoLat", o.geoLat);
  add("geoLng", o.geoLng);
  add("employer401kMatchPct", o.employer401kMatchPct);
  add("employer401kMaxMatchVal", o.employer401kMaxMatchAnnual);
  add("healthcarePremiumDeltaAnnual", o.healthPremiumAnnual);
  add("ptoDays", o.ptoDays);
  add("annualCost", o.commuteAnnualCost);
  add("annualTimeValue", o.commuteAnnualTimeValue);
  add("commuteMinutes", o.commuteMinutesRoundTrip ? o.commuteMinutesRoundTrip / 2 : undefined);
  add("remotePolicy", o.remotePolicy);

  return { fields };
}
