# Supabase

Migrations and seed data for What's My Offer.

**Setup guide:** [`docs/implementation/DATABASE_SETUP.md`](../docs/implementation/DATABASE_SETUP.md)

```bash
supabase link --project-ref YOUR_PROJECT_REF
supabase db push          # remote
# or
supabase start && supabase db reset   # local + seed.sql
```
