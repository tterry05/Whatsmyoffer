-- Manual feature flags (toggle via Supabase SQL editor / dashboard).
-- Example go-live: UPDATE public.feature_flags SET enabled = true WHERE name = 'go-live';

create table if not exists public.feature_flags (
  name text primary key,
  enabled boolean not null default false,
  updated_at timestamptz not null default now()
);

comment on table public.feature_flags is
  'Product feature toggles. Read-only for app clients; update manually via service role.';

insert into public.feature_flags (name, enabled)
values ('go-live', false)
on conflict (name) do nothing;

alter table public.feature_flags enable row level security;

create policy "Anyone can read feature flags"
  on public.feature_flags
  for select
  using (true);

grant select on public.feature_flags to anon, authenticated;
