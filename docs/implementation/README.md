# Implementation docs

All technical design and execution artifacts for building the full What's My Offer application live here.

**Vision:** [`docs/VISION.md`](../VISION.md) — read first.

**Operators (you):** [`../SETUP_GUIDE.md`](../SETUP_GUIDE.md) (API key signup §5) · [`../LAUNCH_CHECKLIST.md`](../LAUNCH_CHECKLIST.md) · [`../STATUS.md`](../STATUS.md)

**New agent?** Read in order:

1. [`../../AGENTS.md`](../../AGENTS.md) — router, enrichment map, verification gate
2. [`PRD.md`](PRD.md) + [`CONVENTIONS.md`](CONVENTIONS.md)
3. [`ENRICHMENT_DATA.md`](ENRICHMENT_DATA.md) — runtime providers + deferred sources
4. [`SKILLS.md`](SKILLS.md) — invoke matching skills before coding

**Latest product state (2026-06-14):** 29-source enrichment registry, API Ninjas premium cache-first layer, teaser paywall, map-first workspace. See [`../STATUS.md`](../STATUS.md) and [`../CURRENT_STATE.html`](../CURRENT_STATE.html).

**Execute (historical plan):** [`plans/2026-06-06-whats-my-offer-plan.md`](plans/2026-06-06-whats-my-offer-plan.md)

**Enrichment:** [`ENRICHMENT_DATA.md`](ENRICHMENT_DATA.md) · `lib/enrichment/source-registry.ts`

**Agent skills:** [`SKILLS.md`](SKILLS.md)

**Environment variables:** [`ENV_VARS.md`](ENV_VARS.md) — all enrichment keys required