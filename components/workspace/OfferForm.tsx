"use client";

import { useState } from "react";

export interface OfferFormData {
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
    healthcarePremiumDeltaAnnual?: number;
    employer401kMatchPct?: number;
    employer401kMaxMatchVal?: number;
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
    commuteMinutes?: number;
    annualCost?: number;
    annualTimeValue?: number;
  };
  location?: {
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
}

interface OfferFormProps {
  onSave: (data: OfferFormData) => void;
  onCancel: () => void;
  initialData?: Partial<OfferFormData>;
  isSaving?: boolean;
}

type Tab = "core" | "work" | "benefits" | "commute" | "equity";

function numStr(v?: number) {
  return v != null ? String(v) : "";
}

export function OfferForm({ onSave, onCancel, initialData, isSaving }: OfferFormProps) {
  const [tab, setTab] = useState<Tab>("core");
  const [form, setForm] = useState({
    companyName: initialData?.companyName ?? "",
    title: initialData?.title ?? "",
    city: initialData?.city ?? "",
    state: initialData?.state ?? "",
    baseSalary: numStr(initialData?.baseSalary),
    targetBonusPct: numStr(initialData?.targetBonusPct),
    targetBonusValue: numStr(initialData?.targetBonusValue),
    signingBonus: numStr(initialData?.signingBonus),
    equityAnnualizedValue: numStr(initialData?.equityAnnualizedValue),
    isCurrentJob: initialData?.isCurrentJob ?? false,
    remotePolicy: initialData?.workStructure?.remotePolicy ?? "",
    ptoDays: numStr(initialData?.workStructure?.ptoDays),
    ptoSickDays: numStr(initialData?.workStructure?.ptoSickDays),
    ptoHolidayDays: numStr(initialData?.workStructure?.ptoHolidayDays),
    weeklyHours: numStr(initialData?.workStructure?.weeklyHours),
    officeDaysPerWeek: numStr(initialData?.workStructure?.officeDaysPerWeek),
    expectedHoursPerWeek: numStr(initialData?.workStructure?.expectedHoursPerWeek),
    parentalLeaveWeeks: numStr(initialData?.workStructure?.parentalLeaveWeeks),
    onCallExpectation: initialData?.workStructure?.onCallExpectation ?? "",
    healthcarePremium: numStr(initialData?.benefits?.healthcarePremiumDeltaAnnual),
    employer401kMatchPct: numStr(initialData?.benefits?.employer401kMatchPct),
    employer401kMaxMatch: numStr(initialData?.benefits?.employer401kMaxMatchVal),
    deductibleAnnual: numStr(initialData?.benefits?.deductibleAnnual),
    oopMaxAnnual: numStr(initialData?.benefits?.oopMaxAnnual),
    hsaEmployerContrib: numStr(initialData?.benefits?.hsaEmployerContribAnnual),
    commuterBenefit: numStr(initialData?.benefits?.commuterBenefitAnnual),
    dentalVisionNotes: initialData?.benefits?.dentalVisionNotes ?? "",
    lifeDisabilityIncluded: initialData?.benefits?.lifeDisabilityIncluded ?? false,
    tuitionReimbursement: numStr(initialData?.benefits?.tuitionReimbursementAnnual),
    childcareBenefit: numStr(initialData?.benefits?.childcareBenefitAnnual),
    commuteMinutes: numStr(initialData?.commute?.commuteMinutes),
    commuteAnnualCost: numStr(initialData?.commute?.annualCost),
    commuteAnnualTimeValue: numStr(initialData?.commute?.annualTimeValue),
    plannedHomeCity: initialData?.location?.plannedHomeCity ?? "",
    plannedHomeState: initialData?.location?.plannedHomeState ?? "",
    homeAddress: initialData?.location?.homeAddress ?? "",
    officeAddress: initialData?.location?.officeAddress ?? "",
    carCostAnnual: numStr(initialData?.location?.carCostAnnual),
    housingIntent: initialData?.location?.housingIntent ?? "",
    vestingSchedule: initialData?.compensation?.vestingSchedule ?? "",
    equityStage: initialData?.compensation?.equityStage ?? "",
    commissionStructure: initialData?.compensation?.commissionStructure ?? "",
    annualRaiseExpectationPct: numStr(initialData?.compensation?.annualRaiseExpectationPct),
    raiseCadence: initialData?.compensation?.raiseCadence ?? "",
  });

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-brand-surface-2 px-3 py-2 text-sm text-brand-text placeholder:text-brand-muted focus:border-brand-gold/40 focus:outline-none";
  const selectClass =
    "w-full rounded-xl border border-white/10 bg-brand-surface-2 px-3 py-2 text-sm text-brand-text focus:border-brand-gold/40 focus:outline-none";
  const tabClass = (t: Tab) =>
    `rounded-full px-3 py-1 text-xs font-medium ${
      tab === t
        ? "border border-brand-gold/40 bg-brand-gold/15 text-brand-gold"
        : "border border-white/10 text-brand-muted"
    }`;

  const parseNum = (s: string) => (s.trim() ? Number(s) : undefined);
  const parseRemote = (s: string): "remote" | "hybrid" | "in_person" | undefined =>
    s === "remote" || s === "hybrid" || s === "in_person" ? s : undefined;
  const parseHousing = (s: string): "rent" | "buy" | "undecided" | undefined =>
    s === "rent" || s === "buy" || s === "undecided" ? s : undefined;

  function handleSave() {
    const remotePolicy = parseRemote(form.remotePolicy);
    const housingIntent = parseHousing(form.housingIntent);

    onSave({
      companyName: form.companyName.trim(),
      title: form.title || undefined,
      city: form.city || undefined,
      state: form.state || undefined,
      baseSalary: parseNum(form.baseSalary),
      targetBonusPct: parseNum(form.targetBonusPct),
      targetBonusValue: parseNum(form.targetBonusValue),
      signingBonus: parseNum(form.signingBonus),
      equityAnnualizedValue: parseNum(form.equityAnnualizedValue),
      isCurrentJob: form.isCurrentJob,
      workStructure: {
        remotePolicy,
        ptoDays: parseNum(form.ptoDays),
        ptoSickDays: parseNum(form.ptoSickDays),
        ptoHolidayDays: parseNum(form.ptoHolidayDays),
        weeklyHours: parseNum(form.weeklyHours),
        officeDaysPerWeek: parseNum(form.officeDaysPerWeek),
        expectedHoursPerWeek: parseNum(form.expectedHoursPerWeek),
        parentalLeaveWeeks: parseNum(form.parentalLeaveWeeks),
        onCallExpectation: form.onCallExpectation || undefined,
      },
      benefits: {
        healthcarePremiumDeltaAnnual: parseNum(form.healthcarePremium),
        employer401kMatchPct: parseNum(form.employer401kMatchPct),
        employer401kMaxMatchVal: parseNum(form.employer401kMaxMatch),
        deductibleAnnual: parseNum(form.deductibleAnnual),
        oopMaxAnnual: parseNum(form.oopMaxAnnual),
        hsaEmployerContribAnnual: parseNum(form.hsaEmployerContrib),
        commuterBenefitAnnual: parseNum(form.commuterBenefit),
        dentalVisionNotes: form.dentalVisionNotes || undefined,
        lifeDisabilityIncluded: form.lifeDisabilityIncluded || undefined,
        tuitionReimbursementAnnual: parseNum(form.tuitionReimbursement),
        childcareBenefitAnnual: parseNum(form.childcareBenefit),
      },
      commute: {
        commuteMinutes: parseNum(form.commuteMinutes),
        annualCost: parseNum(form.commuteAnnualCost),
        annualTimeValue: parseNum(form.commuteAnnualTimeValue),
      },
      location: {
        plannedHomeCity: form.plannedHomeCity || undefined,
        plannedHomeState: form.plannedHomeState || undefined,
        homeAddress: form.homeAddress || undefined,
        officeAddress: form.officeAddress || undefined,
        carCostAnnual: parseNum(form.carCostAnnual),
        housingIntent,
      },
      compensation: {
        vestingSchedule: form.vestingSchedule || undefined,
        equityStage: form.equityStage || undefined,
        commissionStructure: form.commissionStructure || undefined,
        annualRaiseExpectationPct: parseNum(form.annualRaiseExpectationPct),
        raiseCadence: form.raiseCadence || undefined,
      },
    });
  }

  return (
    <div className="space-y-4 rounded-xl border border-white/8 bg-brand-surface-2/30 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-brand-text">
          {initialData ? "Edit offer" : "Add offer"}
        </p>
        <div className="flex flex-wrap gap-1">
          {(["core", "work", "benefits", "commute", "equity"] as Tab[]).map((t) => (
            <button key={t} type="button" onClick={() => setTab(t)} className={tabClass(t)}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === "core" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <input className={inputClass} placeholder="Company name *" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
          <input className={inputClass} placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <input className={inputClass} placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          <input className={inputClass} placeholder="State (2-letter)" maxLength={2} value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value.toUpperCase() })} />
          <input className={inputClass} placeholder="Base salary" type="number" value={form.baseSalary} onChange={(e) => setForm({ ...form, baseSalary: e.target.value })} />
          <input className={inputClass} placeholder="Target bonus %" type="number" value={form.targetBonusPct} onChange={(e) => setForm({ ...form, targetBonusPct: e.target.value })} />
          <input className={inputClass} placeholder="Target bonus ($)" type="number" value={form.targetBonusValue} onChange={(e) => setForm({ ...form, targetBonusValue: e.target.value })} />
          <input className={inputClass} placeholder="Signing bonus" type="number" value={form.signingBonus} onChange={(e) => setForm({ ...form, signingBonus: e.target.value })} />
          <label className="flex items-center gap-2 text-sm text-brand-muted sm:col-span-2">
            <input type="checkbox" checked={form.isCurrentJob} onChange={(e) => setForm({ ...form, isCurrentJob: e.target.checked })} className="rounded border-white/20" />
            Current job (Offer 0)
          </label>
        </div>
      ) : null}

      {tab === "work" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <select className={selectClass} value={form.remotePolicy} onChange={(e) => setForm({ ...form, remotePolicy: e.target.value })}>
            <option value="">Work arrangement</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="in_person">In person</option>
          </select>
          <input className={inputClass} placeholder="Weekly hours" type="number" value={form.weeklyHours} onChange={(e) => setForm({ ...form, weeklyHours: e.target.value })} />
          <input className={inputClass} placeholder="Office days / week" type="number" value={form.officeDaysPerWeek} onChange={(e) => setForm({ ...form, officeDaysPerWeek: e.target.value })} />
          <input className={inputClass} placeholder="Expected hours / week" type="number" value={form.expectedHoursPerWeek} onChange={(e) => setForm({ ...form, expectedHoursPerWeek: e.target.value })} />
          <input className={inputClass} placeholder="PTO days" type="number" value={form.ptoDays} onChange={(e) => setForm({ ...form, ptoDays: e.target.value })} />
          <input className={inputClass} placeholder="Sick days" type="number" value={form.ptoSickDays} onChange={(e) => setForm({ ...form, ptoSickDays: e.target.value })} />
          <input className={inputClass} placeholder="Holiday days" type="number" value={form.ptoHolidayDays} onChange={(e) => setForm({ ...form, ptoHolidayDays: e.target.value })} />
          <input className={inputClass} placeholder="Parental leave (weeks)" type="number" value={form.parentalLeaveWeeks} onChange={(e) => setForm({ ...form, parentalLeaveWeeks: e.target.value })} />
          <input className={`${inputClass} sm:col-span-2`} placeholder="On-call expectation" value={form.onCallExpectation} onChange={(e) => setForm({ ...form, onCallExpectation: e.target.value })} />
        </div>
      ) : null}

      {tab === "benefits" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <input className={inputClass} placeholder="Health premium delta ($/yr)" type="number" value={form.healthcarePremium} onChange={(e) => setForm({ ...form, healthcarePremium: e.target.value })} />
          <input className={inputClass} placeholder="Deductible ($/yr)" type="number" value={form.deductibleAnnual} onChange={(e) => setForm({ ...form, deductibleAnnual: e.target.value })} />
          <input className={inputClass} placeholder="OOP max ($/yr)" type="number" value={form.oopMaxAnnual} onChange={(e) => setForm({ ...form, oopMaxAnnual: e.target.value })} />
          <input className={inputClass} placeholder="401(k) match %" type="number" value={form.employer401kMatchPct} onChange={(e) => setForm({ ...form, employer401kMatchPct: e.target.value })} />
          <input className={inputClass} placeholder="401(k) max match ($/yr)" type="number" value={form.employer401kMaxMatch} onChange={(e) => setForm({ ...form, employer401kMaxMatch: e.target.value })} />
          <input className={inputClass} placeholder="HSA employer ($/yr)" type="number" value={form.hsaEmployerContrib} onChange={(e) => setForm({ ...form, hsaEmployerContrib: e.target.value })} />
          <input className={inputClass} placeholder="Commuter benefit ($/yr)" type="number" value={form.commuterBenefit} onChange={(e) => setForm({ ...form, commuterBenefit: e.target.value })} />
          <input className={inputClass} placeholder="Tuition reimbursement ($/yr)" type="number" value={form.tuitionReimbursement} onChange={(e) => setForm({ ...form, tuitionReimbursement: e.target.value })} />
          <input className={inputClass} placeholder="Childcare benefit ($/yr)" type="number" value={form.childcareBenefit} onChange={(e) => setForm({ ...form, childcareBenefit: e.target.value })} />
          <input className={`${inputClass} sm:col-span-2`} placeholder="Dental / vision notes" value={form.dentalVisionNotes} onChange={(e) => setForm({ ...form, dentalVisionNotes: e.target.value })} />
          <label className="flex items-center gap-2 text-sm text-brand-muted sm:col-span-2">
            <input type="checkbox" checked={form.lifeDisabilityIncluded} onChange={(e) => setForm({ ...form, lifeDisabilityIncluded: e.target.checked })} className="rounded border-white/20" />
            Life / disability included
          </label>
        </div>
      ) : null}

      {tab === "commute" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <input className={inputClass} placeholder="Commute (min each way)" type="number" value={form.commuteMinutes} onChange={(e) => setForm({ ...form, commuteMinutes: e.target.value })} />
          <input className={inputClass} placeholder="Commute cost ($/yr)" type="number" value={form.commuteAnnualCost} onChange={(e) => setForm({ ...form, commuteAnnualCost: e.target.value })} />
          <input className={inputClass} placeholder="Commute time value ($/yr)" type="number" value={form.commuteAnnualTimeValue} onChange={(e) => setForm({ ...form, commuteAnnualTimeValue: e.target.value })} />
          <input className={inputClass} placeholder="Car cost ($/yr)" type="number" value={form.carCostAnnual} onChange={(e) => setForm({ ...form, carCostAnnual: e.target.value })} />
          <input className={inputClass} placeholder="Planned home city" value={form.plannedHomeCity} onChange={(e) => setForm({ ...form, plannedHomeCity: e.target.value })} />
          <input className={inputClass} placeholder="Planned home state" maxLength={2} value={form.plannedHomeState} onChange={(e) => setForm({ ...form, plannedHomeState: e.target.value.toUpperCase() })} />
          <input className={`${inputClass} sm:col-span-2`} placeholder="Home address" value={form.homeAddress} onChange={(e) => setForm({ ...form, homeAddress: e.target.value })} />
          <input className={`${inputClass} sm:col-span-2`} placeholder="Office address" value={form.officeAddress} onChange={(e) => setForm({ ...form, officeAddress: e.target.value })} />
          <select className={selectClass} value={form.housingIntent} onChange={(e) => setForm({ ...form, housingIntent: e.target.value })}>
            <option value="">Housing intent</option>
            <option value="rent">Rent</option>
            <option value="buy">Buy</option>
            <option value="undecided">Undecided</option>
          </select>
        </div>
      ) : null}

      {tab === "equity" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <input className={inputClass} placeholder="Equity (annualized $)" type="number" value={form.equityAnnualizedValue} onChange={(e) => setForm({ ...form, equityAnnualizedValue: e.target.value })} />
          <input className={inputClass} placeholder="Equity stage" value={form.equityStage} onChange={(e) => setForm({ ...form, equityStage: e.target.value })} />
          <input className={`${inputClass} sm:col-span-2`} placeholder="Vesting schedule" value={form.vestingSchedule} onChange={(e) => setForm({ ...form, vestingSchedule: e.target.value })} />
          <input className={`${inputClass} sm:col-span-2`} placeholder="Commission structure" value={form.commissionStructure} onChange={(e) => setForm({ ...form, commissionStructure: e.target.value })} />
          <input className={inputClass} placeholder="Annual raise expectation %" type="number" value={form.annualRaiseExpectationPct} onChange={(e) => setForm({ ...form, annualRaiseExpectationPct: e.target.value })} />
          <input className={inputClass} placeholder="Raise cadence" value={form.raiseCadence} onChange={(e) => setForm({ ...form, raiseCadence: e.target.value })} />
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={handleSave} disabled={isSaving || !form.companyName.trim()} className="rounded-full border border-brand-gold/30 bg-brand-gold/15 px-4 py-2 text-sm font-semibold text-brand-gold disabled:opacity-50">
          {isSaving ? "Saving..." : initialData ? "Update offer" : "Save offer"}
        </button>
        <button type="button" onClick={onCancel} className="rounded-full border border-white/10 px-4 py-2 text-sm text-brand-muted">
          Cancel
        </button>
      </div>
    </div>
  );
}
