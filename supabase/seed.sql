-- Local / staging seed data (runs on `supabase db reset` only).
-- Production teaser enrichment baseline is applied in 20260606181500_initial_schema.sql.

insert into public.company_entities (slug, display_name, glassdoor_employer_id, blind_company_id, levels_company_slug, resolution_source)
values
  ('acme-corp', 'Acme Corp', null, null, 'acme', 'seed'),
  ('google', 'Google', '9079', 'google', 'google', 'seed'),
  ('meta', 'Meta', '40772', 'meta', 'meta', 'seed'),
  ('stripe', 'Stripe', '671679', 'stripe', 'stripe', 'seed')
on conflict (slug) do nothing;

insert into public.enrichment_cache (cache_key, provider, category, source_version, confidence, payload, expires_at)
values
  ('col:Austin:TX:2026', 'seed', 'cost_of_living', '2026-seed', 0.70, '{"city":"Austin","state":"TX","colIndex":104,"housingIndex":118}'::jsonb, now() + interval '90 days'),
  ('col:San Francisco:CA:2026', 'seed', 'cost_of_living', '2026-seed', 0.70, '{"city":"San Francisco","state":"CA","colIndex":172,"housingIndex":245}'::jsonb, now() + interval '90 days'),
  ('salary:software-engineer:US:2026', 'seed', 'salary_benchmark', '2026-seed', 0.65, '{"role":"Software Engineer","medianBase":165000,"currency":"USD"}'::jsonb, now() + interval '90 days'),
  ('benefits:tech:US:2026', 'seed', 'benefits_benchmark', '2026-seed', 0.60, '{"employer401kMatchPct":6,"healthcarePremiumDeltaAnnual":2400}'::jsonb, now() + interval '90 days'),
  ('company_health:acme-corp:2026', 'seed', 'company_health', '2026-seed', 0.55, '{"sentiment":"unknown","glassdoorRating":null,"note":"Awaiting weekly scrape"}'::jsonb, now() + interval '7 days')
on conflict (cache_key, provider, category, source_version) do nothing;
