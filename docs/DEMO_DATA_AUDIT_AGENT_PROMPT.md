# Agent prompt — Demo data credibility audit

Copy everything below the line into a new coding agent session.

---

You are auditing **all demo financial data** in the What's My Offer repository at `prototypes/landing` (this folder is the git root). Your job is to make every number **internally consistent** and **credible against public research** — not to build new features.

## Read first

1. `docs/DEMO_DATA_AUDIT.md` — methodology, file list, known red flags
2. `docs/CONVENTIONS.md` — adjusted value formula
3. `lib/map-data.ts` — source of truth for pin breakdowns
4. `lib/data.ts` — persona stacks, pins, marketing copy

## The core problem to solve

The UI shows breakdown rows like:

> **Los Angeles** — $118k adjusted on $172k headline  
> Gross $172,000 · Tax impact **−$28,000** · Cost of living −$24,000 · Benefits +$11,000 · Flex −$13,000

Users interpret **Tax impact −$28,000** as their tax bill. For a **single filer, $172k W-2 in Los Angeles, CA (2026)**, public calculators show total payroll taxes around **$51k–$63k** and net near **$109k–$119k** before any COL/benefits modeling.

- https://www.taxformcalculator.com/state-tax/california/172000.html  
- https://employers.io/tax-calculator-usa/california/annually-172000  

Internal math reconciles (`172 − 28 − 24 + 11 − 13 = 118`). **Semantic credibility fails** unless we redefine what "Tax impact" means or retune the numbers.

You must fix this class of problem **everywhere**, not only LA.

## Formula (code today)

```
adjusted = grossPackage + taxImpact + costOfLiving + benefitsValue + flexCommute
```

## Scope — audit every pin (19 total)

| Persona | Pins |
|---------|------|
| marcus | Current job Chicago, Offer A NYC, Offer B Remote, Offer C Seattle |
| priya | Current job Austin, Offer A Remote, Offer B San Francisco |
| jordan | Current job NYC, Offer A Chicago, Offer B Boston, Offer C Remote, Offer D DC |
| sofia | Current job Nashville, Offer A Chicago, Offer B Los Angeles |
| derek | Current job Seattle, Offer A SF, Offer B Denver, Offer C Remote (OTE / 85% attainment) |

## Also audit cross-surface copy

- `lib/negotiation-emails.ts` — Marcus $142k NYC vs $178,200 remote ($36,200 gap)
- `lib/ai-exports.ts` — same numbers in all 5 AI scenarios
- `components/ProblemSection.tsx`, `CTASection.tsx`, `ReportUnlockSection.tsx`, `DataPointsSection.tsx`
- `lib/data.ts` → `faqItems` (Tax Foundation / C2ER / BLS claims)

## Required research (do not skip)

For **each pin**, use web search and at least one independent calculator or official source to sanity-check:

1. **Tax impact row** — federal + state + FICA for stated gross and metro (single filer default). Flag errors like **"WA state tax"** on Seattle offers (Washington has no state income tax).
2. **COL row** — directional check vs lower-cost baseline cited in copy (Chicago, Austin, Nashville, national median, etc.).
3. **Benefits row** — 401k match %, health premium claims in `sourceNotes`
4. **Flex/commute row** — commute minutes and stipend claims

Cite URLs and dates in your report. Prefer 2025–2026 tax year sources to match product copy.

## Decision — pick one approach and apply consistently

**Option A — Retune numbers:** Make tax/COL/benefits rows approximate defensible real-world estimates; recalc all adjusted values and cascade updates to `data.ts`, emails, AI prompts, and marketing copy.

**Option B — Relabel methodology:** Keep comparative deltas but rename UI/copy (e.g. "Tax & payroll drag (modeled)" with tooltip/disclaimer) so users are not misled into thinking −$28k is total tax on $172k.

Choose the approach that best balances demo drama with honesty. If you choose B, update component labels in `InteractivePersonaMap.tsx` and summaries in `map-data.ts`.

## Per-pin checklist

- [ ] `gross + sum(adjustments) === stack value` in `data.ts`
- [ ] Map pin label matches stack adjusted value
- [ ] `summary`, `sourceNotes`, and `recommendation` match breakdown magnitudes
- [ ] Spreads between offers in copy equal stack deltas
- [ ] Derek OTE: gross = target × attainment % before adjustments

## Known red flags (verify/fix)

- Sofia LA: −$28k tax on $172k
- Marcus Seattle: "WA state tax" in sourceNotes
- Priya SF: −$33k tax + −$46k COL → $108k adjusted on $195k gross
- Jordan NYC current: −$27k tax on $138k
- Any pin where tax magnitude is < federal-only on that gross

## Deliverables

1. Create `docs/DEMO_DATA_AUDIT_REPORT.md` with a table: Persona | Pin | Status | Issue | Fix applied | Source URL
2. Fix all data files and dependent copy in code
3. Update `docs/CONVENTIONS.md` with a clear definition of Tax impact vs take-home vs Adjusted Value
4. Optional: add `scripts/verify-demo-math.mjs` that fails CI if any pin breaks reconciliation

## Constraints

- Do not change map implementation (`UsOfferMap`, projection logic) unless needed for display labels
- Keep persona narratives dramatic but honest — no fabricated citations
- Minimize diff scope; no unrelated refactors
- Run `npm run build` and `npm run lint` before finishing

## Success criteria

A skeptical user with a paycheck calculator can open any persona pin, read the breakdown, and not find an obvious factual error in tax geography, order-of-magnitude tax, or arithmetic mismatch with the displayed adjusted value.
