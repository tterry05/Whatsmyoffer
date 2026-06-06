# Superseded Frontend Architecture Draft

This draft has been superseded by:

- `docs/implementation/ARCHITECTURE.md`
- `docs/implementation/CONVENTIONS.md`
- `docs/implementation/TECHNICAL_DESIGN.md`
- `docs/implementation/specs/2026-06-06-whats-my-offer-design.md`

## Current Frontend Direction

- Next.js 16 App Router.
- Server Components by default.
- Client islands for forms, maps, sliders, and interactive report controls.
- Server Actions/API routes mediate product mutations.
- Browser components do not write directly to product tables.
- User-scoped Supabase server clients handle normal CRUD under RLS.
- Service role is reserved for privileged backend workflows.

## Current Product Flow

1. User signs in with Supabase Auth.
2. User creates a workspace.
3. User enters current job and up to five competing offers.
4. User generates a free teaser using cheap cached/basic enrichment.
5. User unlocks the `$29` Decision Pass.
6. User explicitly starts a paid full report generation.
7. Completed full report is persisted as a snapshot.
8. Later input edits show a stale-report banner and rerun CTA.

## Important Revisions From Earlier Draft

- Access is derived from an entitlement ledger, not a mutable user-profile access flag.
- Full reports are not automatically recomputed after every edit.
- Paid report quota is consumed only after successful report snapshot persistence.
- Offer parsing is ephemeral in our app infrastructure.
- No user-derived public outcome SEO pages ship in v1.
