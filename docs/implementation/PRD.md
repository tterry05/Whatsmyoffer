# What's My Offer - Product Requirements Document

**Version:** 2.0  
**Status:** Master architecture aligned  
**Last updated:** 2026-06-06

---

## 1. Vision

What's My Offer gives mid-market US professionals a complete, honest picture of every job offer they are holding, including their current job, so they can negotiate from strength and accept with confidence. The product's ROI is measured in real dollars recovered through better decisions, better offer comparison, and clearer negotiation targets.

---

## 2. Target User

**The middle 75%:** professionals actively holding one or more job offers in a decision window. They are not entry-level, hourly, gig, or executive users. The realistic decision impact is often $10,000-$50,000+ per year in true value.

Primary traits:

- Individual contributor through senior manager.
- Roughly $60k-$300k total compensation.
- Current job plus 1-5 new offers.
- US-only v1.
- Desktop workspace user.

Out of scope for v1:

- International offers.
- Executive compensation with bespoke equity structures.
- Resume analysis.
- Career counseling unrelated to concrete offer decisions.
- Mobile workspace.
- Team or collaborative workflows.

---

## 3. Core Problem

Users compare salary numbers in isolation and miss the true purchasing-power effect of benefits, taxes, cost of living, commute, equity risk, work-life balance, and negotiation leverage. The product normalizes this into a decision-grade report that explains both the math and the tradeoffs.

---

## 4. Core User Flow

### Stage 1 - Account Creation

- User creates an account with Supabase Auth.
- Persistent account is required before workspace creation.
- Marketing waitlist data remains separate from authenticated product data.

### Stage 2 - Workspace Setup

- User has **one workspace** per account in v1 (one decision journey).
- User enters their current job as Offer 0.
- User may add up to 5 new offers, for 6 total offers including current job.
- Current job becomes the comparison baseline and negotiation leverage anchor.
- Future "recruiter mode" (multiple workspaces, monthly subscription) is out of scope for v1.

### Stage 3 - Offer Input

Users can add offer data manually or submit an offer letter for LLM-assisted parsing.

Offer-letter parsing requirements:

- Our app must not persist uploaded offer files or raw extracted text.
- The upload or pasted object is received by a backend API, passed ephemerally to the configured LLM/provider for parsing, and discarded by our app after the response.
- Provider-side temporary processing and standard provider retention are acceptable if disclosed in privacy copy.
- Structured parsed output must include per-field provenance and confidence.
- Low-confidence or missing fields are never silently coerced to `0`.

Unknown field requirements:

- Each field can be `known`, `unknown`, or `needs_review`.
- `0` is valid only when the user or offer document explicitly indicates zero.
- Unknown values remain visible in the UI and can become negotiation targets.

### Stage 4 - Teaser Report

Before payment, the user sees a **map-first preview** that builds trust without delivering full value (CheckMyVibe-style paywall):

- Show relative ranking and signal *categories* (tax, COL, benefits exist).
- Do **not** show exact Adjusted Value dollar amounts for all offers or full cross-offer gap analysis.
- Do **not** run full live enrichment or AI narrative synthesis.
- Uses cached/basic enrichment only (no Tier 3 live API spend).

The teaser is not counted against paid report-generation quota.

### Stage 5 - Decision Pass Paywall

Monetization is a one-time **$15 Decision Pass** (launch pricing; 50% off the $30 standard price).

Decision Pass rules:

- Grants 90 days of access.
- Includes a fixed quota of paid full-report generations per user pass.
- Default quota: **10** paid full-report generations per pass.
- When quota is exhausted before the pass expires, the user purchases a **new Decision Pass** — there is no separate top-up product.
- When the pass expires, the product prompts the user to export or delete their data.

The paywall appears after offer input and teaser ranking, before full insights, full live enrichment, negotiation mode, AI export, and paid full report generation.

### Stage 6 - Full Report Generation

Full report generation is user-initiated. It does not automatically run after every edit.

Full report generation requirements:

- User explicitly starts a paid full report generation.
- Full live enrichment runs after payment and generation confirmation.
- A failed generation does not consume quota.
- A completed paid full report consumes one generation from the active pass.
- AI export and negotiation drafts do not consume full-report quota.
- The report is persisted as a snapshot with its input version, enrichment version, model metadata, and output.
- If the user edits inputs after a report, the last report remains visible with a clear "inputs changed since this report" banner and a rerun CTA.

Per-offer report output:

- Adjusted Value: normalized annual purchasing-power value.
- Signal summary: plain-English qualitative callouts.
- Hidden value callouts: benefits, commute, tax, COL, and compensation insights.
- Risk flags: missing fields, weak benefits, equity risk, unclear raise cadence, location risks.
- Next steps: concrete action plan.

Cross-offer report output:

- Stack ranking.
- Priority-driven recommended fit.
- Head-to-head comparison.
- Narrative summary.
- Leaving-on-the-table analysis.
- Changed-input warning when stale.

### Stage 7 - Negotiation Mode

Negotiation mode unlocks after the Decision Pass.

It includes:

- Leverage analysis.
- Negotiation targets.
- Recruiter or hiring-manager email drafts.
- Tone controls.
- Competing-offer anonymity safeguards.
- Counteroffer logging.
- Recommendation after counter updates.

Negotiation generations should use the same server-mediated, provider-abstracted AI layer as report generation.

### Stage 8 - Journey Completion and Deletion

The user can mark a workspace complete when they accept, decline, or walk away.

Completion requirements:

- Accepted offer can be promoted to the user's new current job for future sessions if the user keeps their data.
- A prominent "Delete all my data" CTA is shown at completion and pass expiry.
- Hard deletion removes operational user data.
- Permanent account deletion deletes the Supabase Auth user and cascades application data.
- Backups age out according to standard infrastructure retention.
- No user-derived public negotiation outcome pages are created in v1.

---

## 5. Master Offer Field Set

**Storage policy (2026-06-13):** Prefer **typed Postgres columns** for offer and user-context fields. JSONB is for parse provenance, enrichment snapshots on report runs, and provider payloads — not a dump for core business fields. Target 50+ columns including fields users would not think to enter (commute assumptions, housing intent, car costs, etc.).

The product must support the full field set below. LLM parsing should extract or infer as many fields as possible; users confirm all `needs_review` fields before save.

### Compensation

- Base salary.
- Target bonus percent and value.
- Signing bonus.
- RSU or stock grant value and vesting schedule.
- Equity ownership and company stage.
- Commission structure.
- Profit sharing.
- Raise cadence.
- Annual raise expectation.

### Benefits

- Health premium, deductible, and out-of-pocket max.
- Dental and vision quality.
- HSA/FSA employer contribution.
- 401k match and cap.
- Life/disability coverage.
- Tuition reimbursement.
- Childcare benefits.
- Commuter benefits.

### Work Structure

- Remote, hybrid, or in-person.
- Expected weekly hours.
- On-call/weekend expectations.
- PTO vacation, sick, personal, and holidays.
- Parental leave.
- Sabbatical policy.
- Schedule flexibility.

### Location and Cost of Living

- City and state.
- Effective tax data.
- Cost of living index.
- Housing, food, and transportation indexes.
- Quality of life signals.
- Healthcare access.
- Commute time and cost.

### Role and Growth

- Title and level.
- Company stage.
- Career growth trajectory.
- Team size.
- Reporting structure.
- Manager quality.
- Industry stability.
- Brand/prestige.
- Company financial health.
- Public sentiment.

### Intangibles

- Work-life balance.
- Job security.
- Mission alignment.
- Culture fit.

---

## 6. External Enrichment

V1 targets **15–20+ external data sources** concatenated and synthesized with LLM inference for paid reports. This is the primary paid value — not the spreadsheet.

**Cost policy:** Free/open government data (cron-seeded into `enrichment_cache`) + pay-per-use/on-demand APIs only at paid report time. **No fixed monthly SaaS subscriptions** for enrichment. **Walk Score is permanently excluded.**

The enrichment layer includes (minimum categories):

- Tax.
- Cost of living.
- Salary benchmarking.
- Benefits benchmarking.
- Company health.
- Local economy.
- Quality of life.
- Healthcare access.
- Schools/family signals when relevant.
- News and macro signals.

Cost policy:

- Teaser uses cheap cached/basic enrichment.
- Full live enrichment runs only after payment and user-initiated report generation.
- Provider failure does not consume paid generation quota.
- Partial results can be stored for debugging internally, but failed report generations are not counted as completed user reports.

---

## 7. AI and Provider Policy

The app uses a provider-abstracted AI layer so models can change without rewriting product workflows.

Initial direction:

- Use the AI SDK/provider abstraction for TypeScript application code.
- Launch with Gemini as the default model family.
- Use a cost-efficient Flash Lite-class model for teaser copy, structured parsing, and other high-frequency tasks when quality is sufficient.
- Use a stronger Flash-class model for paid narratives, negotiation drafts, and complex synthesis when needed.
- Record model/provider metadata on paid report snapshots.

AI output must be treated as decision support, not professional advice.

---

## 8. Privacy, Security, and Data Use

Privacy commitments:

- User offer data is private.
- User data is not sold to employers, recruiters, or third parties.
- User data is not used to train app-owned public datasets in v1.
- No public SEO pages are generated from user negotiation outcomes in v1.
- Offer letters and raw extracted text are not persisted by our application.
- Provider processing and retention must be disclosed.

Security commitments:

- User-owned product mutations are server-mediated.
- Normal user CRUD should still use user-scoped Supabase server clients under RLS.
- Service role is reserved for privileged workflows.
- Minimal audit/security events are logged without offer payloads.
- Embedded warnings and disclaimers appear near tax math, negotiation output, and report summaries.

---

## 9. Platform

- **Desktop required** for authenticated workspace (responsive marketing pages OK).
- Next.js App Router.
- Supabase Auth and Postgres.
- Trigger.dev for durable background tasks.
- Stripe Checkout Sessions for one-time Decision Pass payment.
- Vercel hosting.

---

## 10. Open Implementation Items

- Enrichment providers **locked** — see [`ENRICHMENT_DATA.md`](ENRICHMENT_DATA.md) §11 (Apify for Glassdoor/Blind/Levels; backend-only `enrichment_cache`).
- Final Gemini model routing after cost and quality tests.
- UX copy for stale report warnings and new Decision Pass purchase when quota is exhausted.
- UX copy for stale report warnings.
- Privacy copy for provider-side AI processing.
