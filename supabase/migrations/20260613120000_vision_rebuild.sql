-- Vision rebuild (2026-06-13): single workspace per user, offer column expansion.
-- Pre-launch: no backward compatibility; safe to reshape with test data only.

-- Keep one workspace per user (oldest wins).
delete from public.workspaces w
using public.workspaces w2
where w.user_id = w2.user_id
  and w.created_at > w2.created_at;

create unique index if not exists workspaces_one_per_user_idx
  on public.workspaces (user_id);

comment on table public.workspaces is
  'One decision journey per user in v1. Recruiter multi-workspace mode is future scope.';

-- Extended offer columns (column-first storage; field_values deprecated for values).
alter table public.offers
  add column if not exists remote_policy text
    check (remote_policy is null or remote_policy in ('remote', 'hybrid', 'in_person')),
  add column if not exists weekly_hours numeric(5, 2),
  add column if not exists office_days_per_week smallint,
  add column if not exists expected_hours_per_week numeric(5, 2),
  add column if not exists pto_days smallint,
  add column if not exists pto_sick_days smallint,
  add column if not exists pto_holiday_days smallint,
  add column if not exists parental_leave_weeks smallint,
  add column if not exists on_call_expectation text,
  add column if not exists health_premium_annual numeric(12, 2),
  add column if not exists deductible_annual numeric(12, 2),
  add column if not exists oop_max_annual numeric(12, 2),
  add column if not exists employer_401k_match_pct numeric(6, 3),
  add column if not exists employer_401k_max_match_annual numeric(12, 2),
  add column if not exists hsa_employer_contrib_annual numeric(12, 2),
  add column if not exists dental_vision_notes text,
  add column if not exists life_disability_included boolean,
  add column if not exists tuition_reimbursement_annual numeric(12, 2),
  add column if not exists childcare_benefit_annual numeric(12, 2),
  add column if not exists commuter_benefit_annual numeric(12, 2),
  add column if not exists commute_minutes_round_trip integer,
  add column if not exists commute_annual_cost numeric(12, 2),
  add column if not exists commute_annual_time_value numeric(12, 2),
  add column if not exists planned_home_city text,
  add column if not exists planned_home_state text,
  add column if not exists home_address text,
  add column if not exists office_address text,
  add column if not exists car_cost_annual numeric(12, 2),
  add column if not exists housing_intent text
    check (housing_intent is null or housing_intent in ('rent', 'buy', 'undecided')),
  add column if not exists vesting_schedule text,
  add column if not exists equity_stage text,
  add column if not exists commission_structure text,
  add column if not exists annual_raise_expectation_pct numeric(6, 3),
  add column if not exists raise_cadence text,
  add column if not exists geo_lat numeric(10, 7),
  add column if not exists geo_lng numeric(10, 7),
  add column if not exists field_meta jsonb not null default '{}'::jsonb;

comment on column public.offers.field_meta is
  'Per-field review metadata (state, source, confidence) — not primary value storage.';
comment on column public.offers.field_values is
  'Deprecated legacy JSONB. New writes use typed columns + field_meta.';

-- Pricing defaults aligned with lib/billing/pricing.ts
alter table public.decision_passes
  alter column report_limit set default 10,
  alter column amount_paid_cents set default 1500;
