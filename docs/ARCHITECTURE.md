# Architecture

## Trajectory

This repo starts as the public marketing site and becomes the full What's My Offer application described in `../docs/PRD.md`. New product features should extend the codebase — not live in a separate repo.

| Phase | Scope |
|-------|--------|
| **Now** | Marketing homepage, demo personas, static negotiation/AI previews, waitlist, legal pages |
| **Next** | Auth, persistent workspace, offer input (manual + letter parse), master field set |
| **Then** | Priority sliders, live report, negotiation mode, offer status dashboard |

## Rendering (current)

- **Server Components** by default for pages and static sections
- **Client islands** only where needed: map (`react-simple-maps`), forms, interactive report UI
- **Map:** `UsOfferMap` loaded with `next/dynamic({ ssr: false })` — never SSR the map

## Data model (evolving)

**Today (demo):**

```
Persona (lib/data.ts)
  pins, stack, signals, summary

PinProfile (lib/map-data.ts)
  grossPackage + adjustments[] → adjusted value
```

**Target (PRD):** User-owned offers (current job + up to 5), enrichment layer (tax, COL, benchmarks), weighted priorities, live report, negotiation state machine. Demo personas become seed/fixture data or are replaced by user data behind auth.

## Key routes (current)

| Route | Role |
|-------|------|
| `/` | Marketing home |
| `/privacy`, `/terms` | Legal |
| `/api/waitlist` | Email capture → Supabase `waitlist_signups` (server-only) |

Future app routes (illustrative): `/login`, `/workspace`, `/offers/[id]`, `/report`, `/negotiate/[id]`.

## Design system

Tokens in `app/globals.css`: `brand-ink`, `brand-gold`, `brand-teal`, `brand-rose`, `brand-text`, `surface`.

Fonts: Fraunces (display), Inter (body), JetBrains Mono (mono).

## SEO

Metadata via `lib/site.ts` + `lib/seo.ts`. FAQ single source: `lib/data.ts` → `faqItems`. See `docs/CONVENTIONS.md`.

## Dependencies

- `react-simple-maps`, `us-atlas`, `topojson-client` — US map
- `lucide-react` — icons

Install with `npm install --legacy-peer-deps`.
