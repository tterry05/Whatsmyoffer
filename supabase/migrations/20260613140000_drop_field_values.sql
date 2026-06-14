-- V1: column-first storage only; field_meta holds review metadata.
drop index if exists public.offers_field_values_gin_idx;
alter table public.offers drop column if exists field_values;
