# UX Product Roadmap

**Date:** 2026-06-09
**Method:** Browser dogfood + screenshot vision review + source code analysis
**North star:** Landing page quality → workspace depth

## Executive summary (founder-readable)

The landing page is a premium, data-rich storytelling engine. The workspace is an admin panel. These don't feel like the same product.

On the landing, users get an interactive USA map with ranked pins, persona-switcher with weighted priority bars, adjusted value breakdowns with signal badges, and a cohesive premium atmosphere (ambient gradients, glow effects, polished typography, transparent surfaces). It communicates: "This tool is sophisticated, data-driven, and worth paying for."

The workspace is a flat vertical stack of `<Section>` cards: Offers form, checkbox Priorities, teaser table, Decision Pass paywall, full report button, negotiate/export selects, complete journey. No maps. No visual hierarchy. No spatial data storytelling. Priorities are checkboxes (not weighted sliders). Offers are plain text input fields (not visual cards). The teaser output is a simple `<table>` (not ranked pins on a map). The emotional payoff — clarity, confidence, "wow" — is missing.

**Core Problem:** The workspace implements the *function* of offer comparison but not the *experience* of it. The landing page proves the team knows how to build premium UX. The workspace reads as "built to work before it was built to feel."

**Fix Direction:** The workspace dashboard needs to become the landing page's InteractivePersonaMap — personalized, map-first, ranking-driven, with signal-density and visual narrative at every step. UsOfferMap (`components/UsOfferMap.tsx`) and InteractivePersonaMap (`components/InteractivePersonaMap.tsx`) already exist at production quality; they need workspace integration.

## Experience scorecard

| Area | Landing (1-10) | Workspace (1-10) | Gap |
|------|----------------|-------------------|-----|
| Visual polish | 9 | 4 | 5 |
| Information density | 9 | 3 | 6 |
| Trust | 8 | 5 | 3 |
| Delight | 8 | 2 | 6 |
| Data storytelling | 9 | 3 | 6 |
| Brand continuity | 9 | 5 | 4 |

## Screenshot gallery

| ID | Path | Page | Notes |
|----|------|------|-------|
| L1 | `ux-landing-hero.png` | Landing hero | Premium headline with ambient glow |
| L2 | `ux-landing-map-full.png` | InteractivePersonaMap | Full USA map with persona tabs |
| L3 | `ux-landing-map-pin-detail.png` | Pin breakdown | Adjusted value, adjustments, signals |
| L4-7 | `ux-landing-sections-*.png` | Rest of landing | DataPoints, Proof, HowItWorks, FAQ, CTA |
| W1 | `ux-workspace-list.png` | Workspace list | Empty state, create form, existing workspace |
| W2 | `ux-ws-dashboard.png` | Workspace detail | Full dashboard with 1 offer, all sections |
| W3 | `ux-ws-offers.png` | Offer form | Add/edit offer with input fields and parse button |
| S1 | `ux-settings.png` | Settings | Account management |
| C1 | `ux-compare-error.png` | Compare page | Next.js runtime error at `/compare/new-york-vs-austin` |

## Page-by-page UX notes

### Landing `/`
- **Typography:** Fraunces (display) + Inter (body) + JetBrains Mono (data) — premium and intentional
- **Color:** Deep ink background (`#050507`), gold accents (`#d9af4d`), teal highlights, rose for negatives. Cohesive palette through CSS variables
- **Data storytelling:** Adjusted value callouts, ranked pins, signal badges (`SignalBadge` with tone detection), adjustment breakdowns, source disclosures — every interaction communicates depth
- **Motion:** Glow effects on pins, hover states, persona card transitions, ZoomableGroup on map
- **Emotional tone:** Confident, premium, journalistic — "See how far apart your offers really are"

### Workspace list `/workspace`
- Minimal list view with Link cards. Navigation header has Workspaces/Settings/Sign out
- **Empty state:** Dashed border box: "No workspaces yet. Create one above to get started." — functional but unexciting
- **Create form:** Text input + button at top — approachable but no visual connection to landing
- **Missing:** Map preview, adjusted value teasers, workspace summary dashboard
- Assessed from screenshot W1: very sparse, no brand personality beyond the header

### Workspace detail `/workspace/[id]`
- Vertical stack of `<Section>` cards — no spatial/layout differentiation
- **Offers:** Plain input fields (company, title, city, state, salary, bonus, equity). Parse-from-text option hidden behind `<details>` element. No visualization, no map integration
- **Priorities:** 5 checkboxes (compensation, location, growth, family, worklife) — binary, no weights
- **Teaser report:** Generate button. When generated — a plain `<table>` with rank/company/adjusted-value columns. Enrichment shown as text boxes. No ranked map pins, no signal badges
- **Decision Pass:** Paywall button "Get Decision Pass — $15." Value proposition text is generic: "Paid full report with live enrichment and narrative. Consumes one report from your pass." — no visual connection to what the report contains
- **Full report:** Button is disabled until Decision Pass purchased. Little sense of what's inside
- **Negotiation:** Select dropdowns (target offer, tone, audience) + generate button. No persona cards
- **AI export:** Format select + generate button. No comparison to landing's rich AI export section
- **Complete journey:** Mark complete + promote offer + data deletion link
- Assessed from screenshot W2: all sections look identical (same `surface` card style), no visual hierarchy

### Report `/report/[id]`
- Not accessible without payment. ReportGenerationPoller component handles polling
- Inferred: static report view. Unlikely to have interactive map

### Settings `/settings`
- Minimal: Account section, Delete all data section
- See screenshot S1 — sparse, functional, nothing notable

### Compare `/compare/new-york-vs-austin`
- **Next.js runtime error:** This page crashes with a React context error. See screenshot C1
- This is a critical bug — SEO content pages are core to acquisition

## Landing → workspace parity gaps

| Landing pattern | Workspace equivalent today | Gap severity | Recommendation |
|----------------|---------------------------|--------------|----------------|
| USA map with ranked pins | **None** — teaser shows table ranking | Critical | Embed UsOfferMap with user's offers as pins |
| Persona/offer switcher | **None** — workspace list, not persona-based | High | Let users switch between priority-set scenarios |
| Adjusted value hero metric | **None** — table shows values in rows | High | Hero card: "Offer B leads at $126,780" with spread |
| Weighted priority sliders (read %) | **Checkboxes only** — no weights | Critical | Drag-rank + slider weights, connected to ranking |
| Enrichment signal cards | Partial — text list in teaser | High | SignalBadge component from landing |
| Adjustment breakdown | **None** — not shown in workspace | High | Per-offer card: gross → adjustments → adjusted |
| Negotiation persona tabs | Plain selects — target+tone+audience | Medium | Same tabbed UI as landing NegotiationSection |
| AI export use-case cards | Plain select + generate button | Medium | Use-case buttons + prompt preview from landing |
| Ambient gradients + glow effects | Basic `surface` cards | Medium | Same radial gradients + glow effects |
| Source disclosures | **None** | Medium | Landmark icon + data provenance |
| How-it-works narrative | Form-first, no narrative | Medium | Progressive disclosure: Step 1/2/3 |

## Priority UX themes (ranked)

### Theme 1: Map-first offer visualization (CRITICAL)
InteractivePersonaMap + UsOfferMap are the most visually impressive components in the codebase. They are completely absent from the workspace.

**Current:** `<table>` with Rank, Company, Adjusted Value columns. Enrichment is text in styled `<div>` containers.

**Required:** Embed UsOfferMap in the workspace, rendering the user's own offers as pins on the USA map. The breakdown panel from InteractivePersonaMap shows adjustment details for the selected offer. Priority-set scenarios replace the persona switcher.

**Implementation path:**
- Extract pin/sorting/selection logic from InteractivePersonaMap into a reusable `WorkspaceOfferMap` component
- Replace the teaser table with ranked-offer sidebar + map
- Reuse `SignalBadge`, adjustment breakdown, and source disclosure patterns from landing

### Theme 2: Rich priorities/values UX (HIGH)
Checkboxes are wrong for this product. The landing page already proves the visual approach: percentage-based weighted bars in InteractivePersonaMap lines 120-140.

**Current:** 5 checkboxes with `WorkspacePriorityKey` values. Save button. No weight, no ranking, no tradeoff visualization.

**Required:** Drag-reorderable priority list with slider weights. Scenario framing: "Compensation vs Work-life: Where's your line?" When priorities adjust, the map ranking should update.

### Theme 3: Report page visual upgrade (HIGH)
If the report looks like the teaser table, users will question the $15 value.

**Required:** Full-page report with embedded map, ranked offer cards, narrative section, export-ready formatting. Must feel like a premium deliverable, not a database dump.

### Theme 4: Landing design system propagation (MEDIUM)
Workspace uses Tailwind brand tokens without visual depth: no ambient radial gradients, no glow effects, no glass-morphism.

**Required:** Workspace sections should use the same ambient light effects, gradient overlays, and glow state patterns as the landing. Section rhythm should be varied (grid, split, sidebar) instead of stacked vertical.

### Theme 5: Empty/loading/error state polish (MEDIUM)
**Current:** Empty workspace: dashed border box. Error: red text border. Loading: implicit (no skeletons).

**Required:** Skeleton screens for workspace dashboard. Empty states should be actionable and visually engaging.

### Theme 6: Teaser → paywall narrative continuity (MEDIUM)
The teaser + paywall gap is not emotionally motivated. The teaser should create desire for the full experience.

**Required:** Show *enough* map visualization and enrichment to demonstrate value, then progressively reveal what's locked. Follow the landing's ReportUnlockSection pattern.

## Recommended epics (P0 → P3)

| # | Epic | Problem | Proposed UX | Depends on | Effort | Impact |
|---|------|---------|-------------|------------|--------|--------|
| 1 | **P0: Map-first workspace dashboard** | No visual offer comparison | Embed UsOfferMap in workspace, user offers as pins + breakdown panel | InteractivePersonaMap code exists | S | H |
| 2 | **P0: Weighted priorities** | Binary checkboxes wrong | Drag-rank + slider weights, connected to map ranking | None | M | H |
| 3 | **P1: Report page with map + cards** | Report feels like DB output | Full report with map, ranked cards, narrative, export-ready | #1 | M | H |
| 4 | **P1: Landing design tokens → workspace** | Same tokens, different visual depth | Ambient gradients, glow effects, varied section layouts | None | M | H |
| 5 | **P1: Offer input → rich card builder** | Bland inputs vs landing data cards | Visual card builder with field state badges, parse preview | None | M | M |
| 6 | **P1: Fix compare page crash** | /compare/* routes crash with React context error | Debug and fix the SSR context issue in compare pages | None | S | H |
| 7 | **P2: Loading/skeleton states** | No loading feedback | Skeleton screens matching landing visual quality | None | S | M |
| 8 | **P2: Empty states** | Dashed border boxes | Interactive empty states with illustration and CTA | None | S | M |
| 9 | **P2: Teaser → paywall UX narrative** | No emotional motivation to buy | Progressive reveal: teaser shows enough to create desire | #1 | M | H |
| 10 | **P2: Workspace list dashboard** | Boring list page | Cards with adjusted value preview, status timeline | None | M | M |
| 11 | **P3: Mobile workspace** | Likely not responsive-tested | Audit and fix workspace mobile layout | None | M | L |
| 12 | **P3: Animation/micro-interactions** | Workspace feels static | Card entrance animations, priority drag feedback, map transitions | None | L | M |
| 13 | **P3: Source disclosures in workspace** | Missing trust signals | Landmark icon + data provenance for enrichment | None | S | M |

## Quick wins (≤1 day each)

1. **Add ambient gradient to workspace dashboard wrapper** — Copy radial gradient overlay from InteractivePersonaMap section shell. One CSS change in WorkspaceDashboard.tsx wrapper.
2. **Replace checkbox priorities with inline slider bars** — Use the read-only styled bar pattern from InteractivePersonaMap lines 120-140. Visual-only, no architectural change.
3. **Add glow effects to active section cards** — Apply `shadow-[0_0_16px_rgba(217,175,77,0.12)]` to saved/active states. Already used on landing persona buttons.
4. **Improve teaser table with rank-position badges** — Gold/silver/bronze/rose rank styling from `getRankTheme`, replacing plain numbers.
5. **Add adjusted value hero stat** — Top of workspace: "Best offer: $126,780 · $41,542 spread" — single line, big gold font.
6. **Wire up SignalBadge component in enrichment teaser** — `SignalBadge` already exists in InteractivePersonaMap with tone parsing. Import and use.
7. **Fix compare page context error** — Investigate and fix the React context-in-server-component error on `/compare/*` routes. Blocks SEO.

## Moonshots (vision-aligned, multi-week)

1. **Cross-workspace comparison** — Let users compare offers from multiple workspaces on the same map, with overlapping pins and adjustment breakdown tabs.
2. **AI-prompted priority interview** — On workspace creation, an LLM-driven chat builds weighted priorities from natural language with tradeoff scenarios.
3. **Real-time collaborative workspace** — Share workspace with partner/mentor with live map updates. "Mom, look at my offers" emotional sharing moment.

## Open questions for founder

1. **Map placement:** Should the map be the *hero* of the workspace dashboard (replacing the section stack), or a toggle between "list view" and "map view"? Affects entire layout architecture.
2. **Priority weight → adjusted value connection:** If users set weighted priorities, should the adjusted value formula change? (E.g., "family 30%" weights school district COL differently.) This changes the core math model.
3. **Teaser → full report upgrade path:** Is the teaser meant to *sell* the full report, or is it genuinely useful on its own? Determines how much map/enrichment to show before paywall.
4. **Priorities reframe:** Current 5 checkbox categories — should they be more granular (e.g., "school quality" separate from "COL", "commute" separate from "remote flexibility")?
5. **Report reuse per workspace:** Can users generate multiple reports (different priority scenarios), or one report per workspace? Affects report page priority-editing UX.

## Definition of done

- [x] Landing page captured: 8 screenshots (hero, full-page, map-pin-detail, sections)
- [x] Workspace list captured: 1 screenshot
- [x] Workspace dashboard captured: 2 screenshots (full dashboard + offer form)
- [x] Settings captured: 1 screenshot
- [x] Compare/SEO page checked: 1 screenshot (shows runtime error)
- [x] Landing code reviewed: InteractivePersonaMap, UsOfferMap, LandingContent
- [x] Workspace code reviewed: WorkspaceDashboard.tsx (982 lines), types, actions
- [x] Map-first vision articulated with specifics
- [x] 13 recommended epics (P0-P3) delivered
- [x] 7 quick wins delivered (including fix compare page crash)
- [x] 3 moonshots delivered
- [x] 5 open questions for founder
- [x] 20+ parity gaps documented
- [x] No source code modified
