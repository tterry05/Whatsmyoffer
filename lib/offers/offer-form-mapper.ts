import type { CreateOfferInput } from "@/app/(app)/workspace/actions";
import type { OfferFormData } from "@/components/workspace/OfferForm";

type ClientOfferRow = {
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
  remotePolicy: string | null;
  weeklyHours: number | null;
  officeDaysPerWeek: number | null;
  expectedHoursPerWeek: number | null;
  ptoDays: number | null;
  ptoSickDays: number | null;
  ptoHolidayDays: number | null;
  parentalLeaveWeeks: number | null;
  onCallExpectation: string | null;
  healthPremiumAnnual: number | null;
  deductibleAnnual: number | null;
  oopMaxAnnual: number | null;
  employer401kMatchPct: number | null;
  employer401kMaxMatchAnnual: number | null;
  hsaEmployerContribAnnual: number | null;
  dentalVisionNotes: string | null;
  lifeDisabilityIncluded: boolean | null;
  tuitionReimbursementAnnual: number | null;
  childcareBenefitAnnual: number | null;
  commuterBenefitAnnual: number | null;
  commuteMinutesRoundTrip: number | null;
  commuteAnnualCost: number | null;
  commuteAnnualTimeValue: number | null;
  plannedHomeCity: string | null;
  plannedHomeState: string | null;
  homeAddress: string | null;
  officeAddress: string | null;
  carCostAnnual: number | null;
  housingIntent: "rent" | "buy" | "undecided" | null;
  vestingSchedule: string | null;
  equityStage: string | null;
  commissionStructure: string | null;
  annualRaiseExpectationPct: number | null;
  raiseCadence: string | null;
};

function remotePolicy(
  value: string | null
): "remote" | "hybrid" | "in_person" | undefined {
  if (value === "remote" || value === "hybrid" || value === "in_person") return value;
  return undefined;
}

export function offerRowToFormData(offer: ClientOfferRow): Partial<OfferFormData> {
  return {
    companyName: offer.companyName,
    title: offer.title ?? undefined,
    city: offer.city ?? undefined,
    state: offer.state ?? undefined,
    baseSalary: offer.baseSalary ?? undefined,
    targetBonusPct: offer.targetBonusPct ?? undefined,
    targetBonusValue: offer.targetBonusValue ?? undefined,
    signingBonus: offer.signingBonus ?? undefined,
    equityAnnualizedValue: offer.equityAnnualizedValue ?? undefined,
    isCurrentJob: offer.isCurrentJob,
    workStructure: {
      remotePolicy: remotePolicy(offer.remotePolicy),
      weeklyHours: offer.weeklyHours ?? undefined,
      officeDaysPerWeek: offer.officeDaysPerWeek ?? undefined,
      expectedHoursPerWeek: offer.expectedHoursPerWeek ?? undefined,
      ptoDays: offer.ptoDays ?? undefined,
      ptoSickDays: offer.ptoSickDays ?? undefined,
      ptoHolidayDays: offer.ptoHolidayDays ?? undefined,
      parentalLeaveWeeks: offer.parentalLeaveWeeks ?? undefined,
      onCallExpectation: offer.onCallExpectation ?? undefined,
    },
    benefits: {
      healthcarePremiumDeltaAnnual: offer.healthPremiumAnnual ?? undefined,
      employer401kMatchPct: offer.employer401kMatchPct ?? undefined,
      employer401kMaxMatchVal: offer.employer401kMaxMatchAnnual ?? undefined,
      deductibleAnnual: offer.deductibleAnnual ?? undefined,
      oopMaxAnnual: offer.oopMaxAnnual ?? undefined,
      hsaEmployerContribAnnual: offer.hsaEmployerContribAnnual ?? undefined,
      commuterBenefitAnnual: offer.commuterBenefitAnnual ?? undefined,
      dentalVisionNotes: offer.dentalVisionNotes ?? undefined,
      lifeDisabilityIncluded: offer.lifeDisabilityIncluded ?? undefined,
      tuitionReimbursementAnnual: offer.tuitionReimbursementAnnual ?? undefined,
      childcareBenefitAnnual: offer.childcareBenefitAnnual ?? undefined,
    },
    commute: {
      commuteMinutes: offer.commuteMinutesRoundTrip
        ? Math.round(offer.commuteMinutesRoundTrip / 2)
        : undefined,
      annualCost: offer.commuteAnnualCost ?? undefined,
      annualTimeValue: offer.commuteAnnualTimeValue ?? undefined,
    },
    location: {
      plannedHomeCity: offer.plannedHomeCity ?? undefined,
      plannedHomeState: offer.plannedHomeState ?? undefined,
      homeAddress: offer.homeAddress ?? undefined,
      officeAddress: offer.officeAddress ?? undefined,
      carCostAnnual: offer.carCostAnnual ?? undefined,
      housingIntent: offer.housingIntent ?? undefined,
    },
    compensation: {
      vestingSchedule: offer.vestingSchedule ?? undefined,
      equityStage: offer.equityStage ?? undefined,
      commissionStructure: offer.commissionStructure ?? undefined,
      annualRaiseExpectationPct: offer.annualRaiseExpectationPct ?? undefined,
      raiseCadence: offer.raiseCadence ?? undefined,
    },
  };
}

export function offerFormDataToCreateInput(
  workspaceId: string,
  data: OfferFormData
): CreateOfferInput {
  return {
    workspaceId,
    companyName: data.companyName,
    title: data.title,
    city: data.city,
    state: data.state,
    baseSalary: data.baseSalary,
    targetBonusPct: data.targetBonusPct,
    targetBonusValue: data.targetBonusValue,
    signingBonus: data.signingBonus,
    equityAnnualizedValue: data.equityAnnualizedValue,
    isCurrentJob: data.isCurrentJob,
    workStructure: data.workStructure,
    benefits: data.benefits,
    commute: data.commute,
    location: data.location,
    compensation: data.compensation,
  };
}
