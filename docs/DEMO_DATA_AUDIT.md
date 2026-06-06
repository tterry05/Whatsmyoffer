# Demo Data Audit — Instructions

Audit every financial number, tax claim, and cross-surface reference in the What's My Offer marketing demo. Goal: **credible, internally consistent, and defensible with public sources** — not spreadsheet-perfect tax advice.

## Why this matters

The UI shows rows like **Tax impact −$28,000** on a **$172,000** gross package (Sofia → Los Angeles). Users read that as total taxes. Public 2026 calculators for a single filer in California on $172k W-2 suggest roughly:

| Component | Approx. range |
|-----------|----------------|
| Federal income tax | ~$28k–$31k |
| California state income tax | ~$10k–$12k |
| Social Security + Medicare (FICA) | ~$13k |
| **Total payroll taxes** | **~$51k–$63k** |
| **Estimated net (before COL/benefits)** | **~$109k–$119k** |

Sources used for this benchmark (agent should re-verify):

- [California $172k tax example (2026)](https://www.taxformcalculator.com/state-tax/california/172000.html)
- [Employers.io CA $172k annual](https://employers.io/tax-calculator-usa/california/annually-172000)

The demo currently shows LA adjusted **$118k** via `172k − 28k tax − 24k COL + 11k benefits − 13k flex`. Internal arithmetic reconciles; **semantic credibility does not** if "Tax impact" means W-2 taxes.

---

## What "Adjusted Value" means in code today

```
adjusted = grossPackage + taxImpact + costOfLiving + benefitsValue + flexCommute
```

All four adjustments are **signed deltas in dollars/year** that move a headline package toward a comparable "real value" number. They are **not** labeled consistently with what users expect:

| UI label | User assumption | Current risk |
|----------|-----------------|--------------|
| Tax impact | Total income + payroll taxes | Often shows only a fraction of real tax burden |
| Cost of living | Rent/housing delta vs baseline | May double-count with tax if both reflect same metro penalty |
| Benefits value | Employer perks monetized | Generally OK if sourced to BLS-style benchmarks |
| Flex / commute | Time + transit + remote stipend | Subjective but should stay plausible |

**Decision required:** Either (A) retune numbers to align with public tax/COL calculators and a documented methodology, or (B) rename/relabel rows and copy so "Tax impact" is explicitly a **modeled purchasing-power delta vs a reference geography** — not withholding.

Document the chosen definition in `docs/CONVENTIONS.md` after the audit.

---

## Files in scope (must all agree)

| Priority | File | What to verify |
|----------|------|----------------|
| 1 | `lib/map-data.ts` | Source of truth: `grossPackage`, four adjustments, `summary`, `sourceNotes` for every pin |
| 1 | `lib/data.ts` | `personas[]`: `stack`, `pins`, `summary`, `recommendation`, `headlineSignal`, gaps between offers |
| 2 | `lib/negotiation-emails.ts` | Marcus NYC $142k vs remote $178,200 ($36,200 gap) |
| 2 | `lib/ai-exports.ts` | Same Marcus numbers in all five prompt scenarios |
| 3 | `components/InteractivePersonaMap.tsx` | Breakdown panel reads `mapPinProfiles`; pin labels match stack |
| 3 | `components/ProblemSection.tsx` | NYC $180k vs remote $145k + $20k claim |
| 3 | `components/CTASection.tsx` | "$34k avg spread" |
| 3 | `components/ReportUnlockSection.tsx` | "$10k–$50k" value claim |
| 3 | `components/DataPointsSection.tsx` | $26k bonus, $15k–$22k benefits, $30k metro swing insights |
| 4 | `lib/data.ts` → `faqItems` | Tax Foundation / C2ER / BLS attribution |
| 4 | `public/llms.txt` | No stale numbers |

---

## Personas & pins (19 profiles)

| Persona | ID | Pins to audit |
|---------|-----|----------------|
| Marcus T. | `marcus` | Current job (Chicago), Offer A (NYC), Offer B (Remote), Offer C (Seattle) |
| Priya K. | `priya` | Current job (Austin), Offer A (Remote), Offer B (San Francisco) |
| Jordan R. | `jordan` | Current job (NYC), Offer A (Chicago), Offer B (Boston), Offer C (Remote), Offer D (DC) |
| Sofia M. | `sofia` | Current job (Nashville), Offer A (Chicago), Offer B (Los Angeles) |
| Derek W. | `derek` | Current job (Seattle), Offer A (SF OTE), Offer B (Denver OTE), Offer C (Remote OTE) |

---

## Audit checklist (per pin)

1. **Internal math:** `grossPackage + sum(adjustments) ===` matching `persona.stack` value (parse currency).
2. **Cross-surface:** Same label (e.g. "Offer B") same adjusted value in map pin, stack, summary copy.
3. **Tax row plausibility:** Research gross + metro + filing status (assume single filer unless noted). Flag mislabeled state tax (e.g. **Washington has no state income tax** — Marcus Seattle `sourceNotes` cite "WA state tax").
4. **COL row plausibility:** Compare to C2ER COLI or reputable rent/COL indices for metro pairs cited in copy.
5. **Benefits row:** 401k match math (e.g. 3% vs 6% on base), health premium deltas — spot-check arithmetic in notes.
6. **Narrative claims:** Percentages (e.g. SF −45% headline erosion), spreads ($53k Chicago vs NYC), OTE realization (85% attainment) — must follow from the numbers above.
7. **Copy vs math:** `sourceNotes` must match adjustment magnitudes; summaries must not cite different tax figures than the breakdown panel.

---

## Known red flags (start here)

| Location | Issue |
|----------|-------|
| `sofia` → Offer B (LA) | Tax impact −$28k on $172k gross — far below public total tax estimates (~$51k–$63k) |
| `marcus` → Offer C (Seattle) | `sourceNotes` reference "WA state tax" — WA has no state income tax |
| `priya` → Offer B (SF) | Tax −$33k on $195k; COL −$46k — verify combined story vs $108k adjusted |
| `jordan` → Current job (NYC) | Tax −$27k on $138k — likely low for NY+NYC stack |
| Derek OTE personas | 85% attainment multiplier must flow from gross → adjustments → stack |
| FAQ / DataPoints | Claims "Tax Foundation 2026" tables — verify product actually uses or soften copy |

---

## Research sources (use multiple)

**Tax / paycheck**

- [Tax Foundation](https://taxfoundation.org/) — state/federal rates (match year cited in copy: 2026)
- [IRS Publication 15-T](https://www.irs.gov/publications/p15t) — federal withholding
- State calculators: CA EDD, NY, IL, MA, DC revenue sites
- Third-party sanity checks: smartasset, paycheckcity, taxformcalculator (document URL + date accessed)

**Cost of living**

- [C2ER COLI](https://www.coli.org/) — if citing COLI, note index methodology
- BLS CPI / regional price parities where applicable
- Rent benchmarks: Zillow, Apartment List (directional only)

**Benefits**

- BLS National Compensation Survey / ECEC for 401k match and health premium norms

---

## Deliverables

1. **`docs/DEMO_DATA_AUDIT_REPORT.md`** — findings table per pin (pass / fix / relabel), with cited URLs
2. **Code fixes** — update `map-data.ts` + `data.ts` + dependent copy in one PR-sized diff
3. **`docs/CONVENTIONS.md`** — add subsection defining Tax impact vs take-home vs adjusted value
4. **Optional:** `scripts/verify-demo-math.mjs` — asserts internal reconciliation for all 19 pins

---

## Verification before done

```bash
npm run build
npm run lint
```

Manually cycle all five personas in the map UI; confirm breakdown panel matches pins and no console errors.

---

## Agent handoff

Copy the entire contents of [`DEMO_DATA_AUDIT_AGENT_PROMPT.md`](./DEMO_DATA_AUDIT_AGENT_PROMPT.md) into a new agent session.
