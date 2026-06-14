# Supabase

Migrations for What's My Offer. **No seed data** — enrichment cache is filled by Trigger.dev jobs and live providers.

**Setup guide:** [`docs/implementation/DATABASE_SETUP.md`](../docs/implementation/DATABASE_SETUP.md)

```bash
supabase link --project-ref YOUR_PROJECT_REF
supabase db push          # remote
# or
supabase start && supabase db reset   # local migrations only
```
