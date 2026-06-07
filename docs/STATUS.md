# Status

**Updated:** 2026-06-06

| Area | State |
|------|-------|
| Build / lint | Passing (`npm run build`, `npm run lint`, `npx vitest run`) |
| Deploy | Vercel-ready once env vars and `NEXT_PUBLIC_SITE_URL` are configured |
| Auth entry | Landing CTAs → `/login?next=/workspace` |
| Pricing | `$15` one-time Decision Pass (launch), 90 days, 10 paid full reports per pass |
| Full app | Workspace UI, Trigger batch enrichment (10 categories + Apify actors), billing, parsing, reports, negotiation, AI export, deletion |
| Database | `supabase/` migrations pushed; setup guide at `docs/implementation/DATABASE_SETUP.md` |

## Implementation

**Start here for operators:** [`docs/SETUP_GUIDE.md`](../SETUP_GUIDE.md) (combined platform setup).

**Start here for implementers:** [`docs/implementation/README.md`](implementation/README.md) → [`PRD.md`](implementation/PRD.md) → [`plans/2026-06-06-whats-my-offer-plan.md`](implementation/plans/2026-06-06-whats-my-offer-plan.md)

| Doc | Path |
|-----|------|
| Agent guide | `docs/implementation/README.md` |
| Product | `docs/implementation/PRD.md` |
| Architecture | `docs/implementation/ARCHITECTURE.md` |
| Conventions | `docs/implementation/CONVENTIONS.md` |
| Technical design | `docs/implementation/TECHNICAL_DESIGN.md` |
| Enrichment data | `docs/implementation/ENRICHMENT_DATA.md` |
| Schema | `docs/implementation/schema/supabase-schema-migration.sql` |
| Trigger blueprint | `docs/implementation/TRIGGER_TASKS.ts` |
| Test strategy | `docs/implementation/TESTING_FRAMEWORK.md` |
| Execution plan | `docs/implementation/plans/2026-06-06-whats-my-offer-plan.md` |

## Key Decisions

- Repo grows from marketing site into full app.
- Server-mediated mutations are required for product data.
- Normal user CRUD uses user-scoped Supabase clients under RLS.
- Service role is reserved for privileged workflows.
- Offer letters and raw extracted text are not persisted by our app.
- Full reports are user-initiated paid snapshots with stale-report warnings after edits.
