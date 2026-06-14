-- Align decision_passes default amount with $15 launch pricing.
alter table public.decision_passes
  alter column amount_paid_cents set default 1500;

update public.decision_passes
set amount_paid_cents = 1500
where amount_paid_cents = 2900;
