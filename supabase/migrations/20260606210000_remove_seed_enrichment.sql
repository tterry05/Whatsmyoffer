-- Remove placeholder seed enrichment and company rows from earlier migrations / seed.sql.
delete from public.enrichment_cache where provider = 'seed';
delete from public.company_entities where resolution_source = 'seed';
