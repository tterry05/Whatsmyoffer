# Status

**Updated:** 2026-06-05

| Area | State |
|------|-------|
| Build / lint | Passing |
| Deploy | Vercel-ready; set `NEXT_PUBLIC_SITE_URL` |
| Waitlist | Supabase via `/api/waitlist` (needs env + SQL table) |
| Pricing | $10/month subscription (marketing copy) |
| Full app | Not started — PRD defines scope |

## Open before production marketing

- Git remote + Vercel link
- Waitlist provider integration
- Custom domain DNS

## Key decisions (summary)

- Repo grows from marketing site into full app (single codebase)
- No scroll-snap layouts; minimal navbar
- Map uses manual projection, not `Marker`
- Adjusted Value formula is canonical across all surfaces
