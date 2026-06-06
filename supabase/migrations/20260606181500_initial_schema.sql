-- What's My Offer - Master Schema Blueprint
-- Version: 2.0
-- Target: Supabase Postgres 15+

create extension if not exists "pgcrypto";
create schema if not exists private;

--------------------------------------------------------------------------------
-- Shared functions
--------------------------------------------------------------------------------

create or replace function public.set_current_timestamp_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

--------------------------------------------------------------------------------
-- Tables
--------------------------------------------------------------------------------

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  stripe_customer_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.users is
  'Application profile row. Billing access is derived from decision_passes.';

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  name text not null,
  status text not null default 'draft',
  priorities jsonb not null default '{"schemaVersion":1,"items":[]}'::jsonb,
  input_version integer not null default 1,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workspaces_status_check check (status in ('draft', 'active', 'completed', 'archived'))
);

create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  offer_order integer not null default 0,
  is_current_job boolean not null default false,
  status text not null default 'draft',
  company_name text,
  title text,
  city text,
  state text,
  base_salary numeric(12, 2),
  target_bonus_pct numeric(6, 3),
  target_bonus_value numeric(12, 2),
  signing_bonus numeric(12, 2),
  equity_annualized_value numeric(12, 2),
  adjusted_value numeric(12, 2),
  adjusted_value_breakdown jsonb not null default '{}'::jsonb,
  field_values jsonb not null default '{"schemaVersion":1,"fields":{}}'::jsonb,
  parse_metadata jsonb not null default '{}'::jsonb,
  enrichment_summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint offers_status_check check (status in ('draft', 'needs_review', 'confirmed', 'negotiating', 'accepted', 'declined', 'expired')),
  constraint offers_offer_order_check check (offer_order between 0 and 5),
  constraint offers_state_check check (state is null or char_length(state) = 2),
  constraint offers_salary_nonnegative_check check (base_salary is null or base_salary >= 0),
  constraint offers_workspace_order_unique unique (workspace_id, offer_order)
);

comment on column public.offers.field_values is
  'Versioned JSONB map of PRD fields. Each field stores value, known/unknown/needs_review state, source, confidence, and reviewedAt.';
comment on column public.offers.parse_metadata is
  'Structured parse metadata only. Do not store raw offer letters or raw extracted text.';

alter table public.workspaces
  add column if not exists current_offer_id uuid references public.offers(id) on delete set null;

create table if not exists public.stripe_checkout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  stripe_checkout_session_id text unique,
  stripe_customer_id text,
  mode text not null default 'payment',
  purpose text not null,
  status text not null default 'pending',
  amount_cents integer not null,
  currency text not null default 'usd',
  metadata jsonb not null default '{}'::jsonb,
  expires_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint stripe_checkout_mode_check check (mode in ('payment')),
  constraint stripe_checkout_purpose_check check (purpose in ('decision_pass', 'rerun_topup')),
  constraint stripe_checkout_status_check check (status in ('pending', 'completed', 'expired', 'cancelled', 'failed')),
  constraint stripe_checkout_amount_check check (amount_cents > 0)
);

create table if not exists public.decision_passes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  checkout_session_id uuid references public.stripe_checkout_sessions(id) on delete set null,
  stripe_payment_intent_id text unique,
  status text not null default 'pending',
  starts_at timestamptz,
  expires_at timestamptz,
  report_limit integer not null default 5,
  report_runs_used integer not null default 0,
  amount_paid_cents integer not null default 2900,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint decision_pass_status_check check (status in ('pending', 'active', 'expired', 'refunded', 'cancelled')),
  constraint decision_pass_report_limit_check check (report_limit >= 0),
  constraint decision_pass_runs_used_check check (report_runs_used >= 0 and report_runs_used <= report_limit)
);

comment on table public.decision_passes is
  'Entitlement ledger for the $29 90-day Decision Pass.';

create table if not exists public.decision_pass_topups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  decision_pass_id uuid not null references public.decision_passes(id) on delete cascade,
  checkout_session_id uuid references public.stripe_checkout_sessions(id) on delete set null,
  additional_report_runs integer not null,
  amount_paid_cents integer not null,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint decision_pass_topups_count_check check (additional_report_runs > 0),
  constraint decision_pass_topups_amount_check check (amount_paid_cents > 0),
  constraint decision_pass_topups_status_check check (status in ('pending', 'active', 'refunded', 'cancelled'))
);

create table if not exists public.report_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  decision_pass_id uuid references public.decision_passes(id) on delete set null,
  status text not null default 'queued',
  run_kind text not null default 'full_report',
  input_version integer not null,
  consumed_quota boolean not null default false,
  quota_consumed_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  failed_at timestamptz,
  failure_code text,
  failure_message text,
  provider_metadata jsonb not null default '{}'::jsonb,
  enrichment_snapshot jsonb not null default '{}'::jsonb,
  report_snapshot jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint report_runs_status_check check (status in ('queued', 'running', 'completed', 'failed', 'cancelled')),
  constraint report_runs_kind_check check (run_kind in ('teaser', 'full_report', 'negotiation', 'ai_export')),
  constraint report_runs_quota_check check ((run_kind = 'full_report') or consumed_quota = false),
  constraint report_runs_quota_consumed_at_check check (
    (consumed_quota = false and quota_consumed_at is null)
    or (consumed_quota = true and quota_consumed_at is not null)
  )
);

comment on column public.report_runs.quota_consumed_at is
  'Set once when quota is consumed. Idempotent retries must no-op when already set.';

-- Backend-only: Apify/Glassdoor/Blind URL resolution (service role only).
create table if not exists public.company_entities (
  slug text primary key,
  display_name text not null,
  glassdoor_employer_id text,
  blind_company_id text,
  levels_company_slug text,
  resolution_source text,
  resolved_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.company_entities is
  'Maps normalized company slugs to scraper-specific IDs. Populated by refresh-company-scrapes and on-demand resolution.';

-- Backend-only: Stripe webhook idempotency (service role only).
create table if not exists public.processed_stripe_events (
  stripe_event_id text primary key,
  event_type text not null,
  processed_at timestamptz not null default now()
);

-- Backend-only reference data. No authenticated/anon RLS policies — service role only
-- (Trigger.dev tasks + privileged server paths). Users read derived enrichment via
-- report_runs snapshots and server-computed teaser responses, never this table directly.
create table if not exists public.enrichment_cache (
  id uuid primary key default gen_random_uuid(),
  cache_key text not null,
  provider text not null,
  category text not null,
  source_version text,
  fetched_at timestamptz not null default now(),
  expires_at timestamptz,
  confidence numeric(5, 4),
  payload jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint enrichment_category_check check (category in (
    'tax',
    'cost_of_living',
    'salary_benchmark',
    'benefits_benchmark',
    'company_health',
    'news_macro',
    'local_economy',
    'quality_of_life',
    'healthcare_access',
    'schools_family'
  )),
  constraint enrichment_confidence_check check (confidence is null or confidence between 0 and 1),
  constraint enrichment_cache_unique unique (cache_key, provider, category, source_version)
);

create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  workspace_id uuid references public.workspaces(id) on delete set null,
  event_type text not null,
  actor_type text not null default 'user',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint audit_actor_type_check check (actor_type in ('user', 'system', 'stripe', 'trigger', 'admin'))
);

comment on table public.audit_events is
  'Minimal security/product events. Do not store offer payloads or raw provider content here.';

create table if not exists public.waitlist_signups (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  source text not null default 'landing',
  created_at timestamptz not null default now(),
  constraint waitlist_signups_email_unique unique (email)
);

--------------------------------------------------------------------------------
-- Auth sync triggers
--------------------------------------------------------------------------------

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.users (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public;
grant execute on function private.handle_new_user() to postgres;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure private.handle_new_user();

create or replace function private.handle_update_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.users
  set email = new.email,
      updated_at = now()
  where id = new.id;
  return new;
end;
$$;

revoke all on function private.handle_update_user() from public;
grant execute on function private.handle_update_user() to postgres;

drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated
  after update on auth.users
  for each row when (old.email is distinct from new.email)
  execute procedure private.handle_update_user();

--------------------------------------------------------------------------------
-- updated_at triggers
--------------------------------------------------------------------------------

create trigger set_users_updated_at before update on public.users
  for each row execute procedure public.set_current_timestamp_updated_at();
create trigger set_workspaces_updated_at before update on public.workspaces
  for each row execute procedure public.set_current_timestamp_updated_at();
create trigger set_offers_updated_at before update on public.offers
  for each row execute procedure public.set_current_timestamp_updated_at();
create trigger set_stripe_checkout_sessions_updated_at before update on public.stripe_checkout_sessions
  for each row execute procedure public.set_current_timestamp_updated_at();
create trigger set_decision_passes_updated_at before update on public.decision_passes
  for each row execute procedure public.set_current_timestamp_updated_at();
create trigger set_decision_pass_topups_updated_at before update on public.decision_pass_topups
  for each row execute procedure public.set_current_timestamp_updated_at();
create trigger set_report_runs_updated_at before update on public.report_runs
  for each row execute procedure public.set_current_timestamp_updated_at();
create trigger set_enrichment_cache_updated_at before update on public.enrichment_cache
  for each row execute procedure public.set_current_timestamp_updated_at();
create trigger set_company_entities_updated_at before update on public.company_entities
  for each row execute procedure public.set_current_timestamp_updated_at();

create or replace function private.enforce_workspace_offer_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  offer_count integer;
begin
  select count(*) into offer_count
  from public.offers
  where workspace_id = new.workspace_id;

  if offer_count >= 6 then
    raise exception 'workspace offer limit exceeded (max 6)';
  end if;

  return new;
end;
$$;

revoke all on function private.enforce_workspace_offer_limit() from public;
grant execute on function private.enforce_workspace_offer_limit() to postgres;

drop trigger if exists enforce_workspace_offer_limit on public.offers;
create trigger enforce_workspace_offer_limit
  before insert on public.offers
  for each row execute procedure private.enforce_workspace_offer_limit();

--------------------------------------------------------------------------------
-- Indexes
--------------------------------------------------------------------------------

create index if not exists workspaces_user_id_idx on public.workspaces (user_id);
create index if not exists workspaces_status_idx on public.workspaces (user_id, status);
create index if not exists offers_user_id_idx on public.offers (user_id);
create index if not exists offers_workspace_id_idx on public.offers (workspace_id);
create index if not exists offers_workspace_current_idx on public.offers (workspace_id, is_current_job);
create index if not exists offers_field_values_gin_idx on public.offers using gin (field_values);
create index if not exists stripe_checkout_user_id_idx on public.stripe_checkout_sessions (user_id);
create index if not exists stripe_checkout_status_idx on public.stripe_checkout_sessions (status);
create index if not exists decision_passes_user_status_idx on public.decision_passes (user_id, status, expires_at desc);
create index if not exists decision_pass_topups_pass_idx on public.decision_pass_topups (decision_pass_id);
create index if not exists report_runs_user_workspace_idx on public.report_runs (user_id, workspace_id, created_at desc);
create index if not exists report_runs_status_idx on public.report_runs (status);
create index if not exists enrichment_cache_lookup_idx on public.enrichment_cache (category, cache_key, provider);
create index if not exists enrichment_cache_payload_gin_idx on public.enrichment_cache using gin (payload);
create index if not exists audit_events_user_created_idx on public.audit_events (user_id, created_at desc);
create index if not exists waitlist_signups_email_idx on public.waitlist_signups (email);

--------------------------------------------------------------------------------
-- RLS
--------------------------------------------------------------------------------

alter table public.users enable row level security;
alter table public.workspaces enable row level security;
alter table public.offers enable row level security;
alter table public.stripe_checkout_sessions enable row level security;
alter table public.decision_passes enable row level security;
alter table public.decision_pass_topups enable row level security;
alter table public.report_runs enable row level security;
alter table public.enrichment_cache enable row level security;
alter table public.company_entities enable row level security;
alter table public.processed_stripe_events enable row level security;
alter table public.audit_events enable row level security;
alter table public.waitlist_signups enable row level security;

create policy "Users can select their own profile" on public.users
  for select using ((select auth.uid()) = id);
-- users: no direct update/delete — hard delete via service-role API only

create policy "Users can select their workspaces" on public.workspaces
  for select using ((select auth.uid()) = user_id);
create policy "Users can insert their workspaces" on public.workspaces
  for insert with check ((select auth.uid()) = user_id);
create policy "Users can update their workspaces" on public.workspaces
  for update using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users can delete their workspaces" on public.workspaces
  for delete using ((select auth.uid()) = user_id);

create policy "Users can select their offers" on public.offers
  for select using ((select auth.uid()) = user_id);
create policy "Users can insert their offers" on public.offers
  for insert with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.workspaces
      where workspaces.id = offers.workspace_id
      and workspaces.user_id = (select auth.uid())
    )
  );
create policy "Users can update their offers" on public.offers
  for update using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.workspaces
      where workspaces.id = offers.workspace_id
      and workspaces.user_id = (select auth.uid())
    )
  );
create policy "Users can delete their offers" on public.offers
  for delete using ((select auth.uid()) = user_id);

create policy "Users can select their checkout sessions" on public.stripe_checkout_sessions
  for select using ((select auth.uid()) = user_id);
create policy "Users can insert their checkout sessions" on public.stripe_checkout_sessions
  for insert with check ((select auth.uid()) = user_id);
create policy "Users can select their report runs" on public.report_runs
  for select using ((select auth.uid()) = user_id);
create policy "Users can insert their report runs" on public.report_runs
  for insert with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.workspaces
      where workspaces.id = report_runs.workspace_id
      and workspaces.user_id = (select auth.uid())
    )
  );
create policy "Users can select their decision passes" on public.decision_passes
  for select using ((select auth.uid()) = user_id);
create policy "Users can select their decision pass topups" on public.decision_pass_topups
  for select using ((select auth.uid()) = user_id);
-- enrichment_cache, company_entities, processed_stripe_events: no user policies (service role only)
create policy "Users can select their audit events" on public.audit_events
  for select using ((select auth.uid()) = user_id);

-- waitlist_signups intentionally has no anon/authenticated policies.

--------------------------------------------------------------------------------
-- Grants
--------------------------------------------------------------------------------

grant select on public.users to authenticated;
grant select, insert, update, delete on public.workspaces to authenticated;
grant select, insert, update, delete on public.offers to authenticated;
grant select, insert on public.stripe_checkout_sessions to authenticated;
grant select on public.decision_passes to authenticated;
grant select on public.decision_pass_topups to authenticated;
grant select, insert on public.report_runs to authenticated;
-- enrichment_cache: intentionally no grants to authenticated/anon
grant select on public.audit_events to authenticated;

--------------------------------------------------------------------------------
-- Seed baseline enrichment cache
--------------------------------------------------------------------------------

insert into public.enrichment_cache (cache_key, provider, category, source_version, confidence, payload)
values
  ('tax:WA:2026', 'seed', 'tax', '2026-seed', 0.70, '{"state":"WA","stateIncomeTaxRate":0}'::jsonb),
  ('tax:TX:2026', 'seed', 'tax', '2026-seed', 0.70, '{"state":"TX","stateIncomeTaxRate":0}'::jsonb),
  ('tax:TN:2026', 'seed', 'tax', '2026-seed', 0.70, '{"state":"TN","stateIncomeTaxRate":0}'::jsonb),
  ('tax:FL:2026', 'seed', 'tax', '2026-seed', 0.70, '{"state":"FL","stateIncomeTaxRate":0}'::jsonb),
  ('col:Seattle:WA:2026', 'seed', 'cost_of_living', '2026-seed', 0.70, '{"city":"Seattle","state":"WA","colIndex":122,"housingIndex":154}'::jsonb),
  ('col:New York:NY:2026', 'seed', 'cost_of_living', '2026-seed', 0.70, '{"city":"New York","state":"NY","colIndex":185,"housingIndex":284}'::jsonb)
on conflict (cache_key, provider, category, source_version) do nothing;

--------------------------------------------------------------------------------
-- RPC Functions
--------------------------------------------------------------------------------

create or replace function public.increment_report_limit(pass_id uuid, increment_by integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.decision_passes
  set report_limit = report_limit + increment_by
  where id = pass_id;
end;
$$;

revoke all on function public.increment_report_limit(uuid, integer) from public;
grant execute on function public.increment_report_limit(uuid, integer) to postgres;
grant execute on function public.increment_report_limit(uuid, integer) to service_role;

