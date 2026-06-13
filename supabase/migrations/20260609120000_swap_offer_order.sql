-- Atomic swap of offer_order between two offers (used by reorderOfferAction)
create or replace function public.swap_offer_order(
  p_offer_a uuid,
  p_order_a integer,
  p_offer_b uuid,
  p_order_b integer
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.offers set offer_order = p_order_b where id = p_offer_a;
  update public.offers set offer_order = p_order_a where id = p_offer_b;
end;
$$;

grant execute on function public.swap_offer_order(uuid, integer, uuid, integer) to authenticated;
