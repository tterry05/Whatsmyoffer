-- Decision Pass includes 10 full report runs per purchase; no separate top-up product.

drop table if exists public.decision_pass_topups;

drop function if exists public.increment_report_limit(uuid, integer);

alter table public.decision_passes
  alter column report_limit set default 10;

update public.decision_passes
set report_limit = 10
where report_limit < 10;

alter table public.stripe_checkout_sessions
  drop constraint if exists stripe_checkout_purpose_check;

alter table public.stripe_checkout_sessions
  add constraint stripe_checkout_purpose_check check (purpose in ('decision_pass'));

comment on table public.decision_passes is
  'Entitlement ledger for the 90-day Decision Pass (10 full report runs per purchase).';
