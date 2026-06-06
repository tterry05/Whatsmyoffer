-- Temporary waitlist table (early access landing).
-- Run in Supabase SQL Editor. Service role from Next.js API inserts rows; no public client access.

create table if not exists public.waitlist_signups (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  source text not null default 'landing',
  created_at timestamptz not null default now(),
  constraint waitlist_signups_email_unique unique (email)
);

create index if not exists waitlist_signups_created_at_idx
  on public.waitlist_signups (created_at desc);

alter table public.waitlist_signups enable row level security;

-- No policies for anon/authenticated: browser clients cannot read or write.
-- Next.js API uses SUPABASE_SERVICE_ROLE_KEY (server-only), which bypasses RLS.

comment on table public.waitlist_signups is 'Temporary early-access waitlist; drop after product launch migration.';
