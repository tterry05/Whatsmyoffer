# What's My Offer — Product Requirements Document
**Version:** 1.0  
**Status:** Ready for Design & Development Discussion

---

## 1. Vision

A desktop web platform that gives mid-market professionals a complete, honest picture of every job offer they're holding — including their current job — so they can negotiate from strength and accept with confidence. The product's ROI to the user is measured in real dollars recovered through better decisions and smarter negotiation.

---

## 2. Target User

**The Middle 75%** — professionals actively holding one or more job offers in their decision window. Not entry-level, not executive. People where the difference between a naïve and an informed decision is realistically $10,000–$50,000+ per year in true value.

**Demographic signal:**
- Title range: individual contributor through senior manager
- Compensation range: roughly $60k–$300k total comp
- Situation: has received 1–5 offers and is in the active decision window
- May also have a current job they want to retain as a baseline or negotiate against

**Who this is NOT for:**
- People deciding whether to take a job vs. go back to school
- Executives negotiating multi-million dollar packages with bespoke equity structures
- Entry-level, hourly, or gig workers
- International users (v1 is US-only)

---

## 3. Core Problem

People don't know what their offers are actually worth. They compare salary numbers in isolation, miss the compounding value of benefits, ignore tax and cost-of-living impact, and leave real money on the table in negotiation. A $130k offer in San Francisco may be worth less in real purchasing power than a $105k offer in Nashville. A target bonus of 20% is $26k/year — invisible unless you look. This product makes the full picture undeniable.

---

## 4. Core User Flow

### Stage 1 — Account Creation & Situation Setup
- User creates an account (persistent, required)
- User enters their **current job as Offer 0** using the same field structure as any new offer
- This baseline is used for comparison and as negotiation leverage throughout the experience

---

### Stage 2 — Offer Input (Up to 5 New Offers, 6 Total Including Current Job)

For each offer, the user can:
- **Upload an offer letter** (PDF or pasted text) → system parses via LLM and pre-fills every field it can confidently extract
- User reviews all fields, corrects errors, and fills in anything the parser missed or couldn't infer
- Low-confidence parsed fields are visually flagged so the user knows to verify
- Fields the parser cannot fill (signal/scale fields) are explicitly left for the user — the system does not infer these

**All fields default to a known value (never silently empty).** If a field is genuinely absent from an offer (e.g. no 401k mentioned), the system prompts the user to either enter 0, enter "unknown," or flag it as a negotiation target. 0 is a valid and meaningful input.

---

### The Master Offer Field Set

#### Compensation (Quantitative)
| Field | Type |
|---|---|
| Base salary | Dollar |
| Target bonus (% of base + dollar equivalent) | % + Dollar |
| Signing bonus | Dollar (one-time) |
| RSU / stock grant (total value + vesting schedule) | Dollar + months |
| Equity (% ownership + company stage) | % + stage selector |
| Commission structure | Dollar or % |
| Profit sharing | Dollar or % |
| Raise cadence / performance review cycle | Months |
| Annual raise expectation | % |

#### Benefits (Quantitative)
| Field | Type |
|---|---|
| Health insurance employee premium cost | Dollar/month |
| Health insurance deductible | Dollar |
| Health insurance out-of-pocket maximum | Dollar |
| Dental & vision coverage quality | Scale (None / Basic / Strong) |
| HSA / FSA employer contribution | Dollar/year |
| 401k match | % up to % of salary |
| Life insurance / disability coverage | Yes/No + notes |
| Tuition reimbursement | Dollar/year cap |
| Childcare benefits / stipend | Dollar/year |
| Commuter benefits / stipend | Dollar/month |

#### Work Structure (Quantitative + Signal)
| Field | Type |
|---|---|
| Work location | Remote / Hybrid / In-Person |
| Expected weekly hours | Number |
| On-call or weekend expectations | Yes/No + notes |
| PTO — vacation days | Days/year |
| PTO — sick days | Days/year |
| PTO — personal days | Days/year |
| Paid holidays | Days/year |
| Parental leave | Weeks |
| Sabbatical policy | Yes/No + notes |
| Schedule flexibility / day-to-day autonomy | Scale (1–5) |

#### Location & Cost of Living (Auto-Enriched by System)
| Field | Type |
|---|---|
| City + State | Text input |
| → Effective state + local tax rate | Auto-pulled |
| → Cost of living index | Auto-pulled |
| → Housing cost index | Auto-pulled |
| → Food + transportation cost index | Auto-pulled |
| → Quality of life composite score | Auto-pulled |
| → Healthcare access score | Auto-pulled |
| Commute time (estimated) | Minutes each way |
| Commute cost (estimated annual) | Dollar |

#### Role & Growth (Signal — User Rated)
| Field | Type |
|---|---|
| Title / level | Text |
| Company stage | Startup / Growth / Public / Enterprise |
| Career growth trajectory | Scale: Limited → Steady → Clear Path → Fast Track |
| Team size | Number |
| Reporting structure | Text |
| Manager quality signal | Scale (1–5) |
| Industry stability | Scale (1–5) |
| Brand / prestige value | Scale (1–5) |
| Company financial health | Scale (1–5) |
| Glassdoor / public sentiment | Score (auto-pulled where available) |

#### Intangibles (Signal — User Rated)
| Field | Type |
|---|---|
| Work-life balance | Scale (1–5) |
| Job security | Scale (1–5) |
| Mission alignment | Scale (1–5) |
| Culture fit | Scale (1–5) |

---

### Stage 3 — Priority Weighting (Pre-Report)

Before the report runs, the user sets **weighted sliders** across their personal priorities. Sliders allocate relative importance — moving one affects others. The system provides **live reactive feedback** as sliders change: offer rankings update in real time, and the system calls out which offers benefit most from the current weighting (e.g. "At this WLB weight, Offer 3 jumps to #1"). The feedback must make the slider interaction feel consequential and meaningful.

**Priority dimensions (Dynamically customized per user context):**
Instead of a fixed, generic set of categories, the system supports custom priority definitions representing the specific criteria the user values most (e.g., Zoe K. weights *Brand Prestige* and *Mentorship Quality*, while Marcus T. weights *Family school systems* and *High-coverage healthcare*). 

---

### Stage 4 — The Report

The report displays all offers simultaneously — no sequential reveals, everything at once. It updates live whenever the user edits a field, adds an offer, or logs a negotiation outcome.

#### Per-Offer Output
- **Adjusted Value** — a single normalized dollar figure representing real annual purchasing power after taxes, cost of living adjustment, and benefits monetization (e.g. "This offer's Adjusted Value is $155,000/year")
- **Signal Summary** — plain-English callouts for qualitative dimensions (e.g. "Strong WLB," "High growth ceiling," "Stability risk: early-stage startup with no disclosed runway")
- **Hidden Value Callouts** — system-surfaced insights (e.g. "401k match adds $6,200/year that doesn't show in base salary," "This city erodes $18,400 of apparent salary advantage vs. Offer 2")
- **Risk Flags** — auto-generated warnings (e.g. "No raise cadence defined — flag for negotiation," "Equity has no disclosed liquidity path," "Health deductible is 2.3x the market average for this role level")
- **Next Steps & Action Plan** — specific, actionable guidance for each offer (e.g. "RECOMMENDED FIT: Negotiate base to $185k using NYC/Remote numbers," "Hold: Use as leverage," "Decline: CA tax + SF rent erase all headline value")

#### Cross-Offer Output
- **Stack Ranking** — offers ordered by Adjusted Value as weighted by user priorities
- **Priority-Driven Recommended Fit** — The recommended "best fit" offer (highlighted on the stack and map) is priority-driven rather than purely selecting the highest adjusted value. If a lower-paying offer matches the user's non-financial priorities (like family relocation stability or in-person mentorship) much better than the highest adjusted value offer, it will be flagged as the recommended fit, accompanied by a strategic plan to negotiate its base using the higher-value offers as leverage.
- **Head-to-Head Comparison** — side-by-side across every field category with visual callouts for significant gaps
- **Narrative Summary** — plain-English explanation of why the top-ranked offer wins and what the key decision drivers are
- **What You'd Be Leaving on the Table** — for each non-top offer, the dollar and signal delta vs. the top ranked offer

---

### Stage 5 — Negotiation Mode

User selects an offer to negotiate. The system enters a guided negotiation flow:

1. **Leverage Analysis** — identifies what competing offers have that this one doesn't, quantified wherever possible
2. **Negotiation Targets** — specific fields that are below market or below a competing offer (e.g. base, 401k, PTO, remote policy, signing bonus)
3. **Outreach Generation** — system generates exact, ready-to-send communication:
   - Recruiter-ready email draft (user controls tone: professional / assertive / warm)
   - User controls target audience: recruiter, hiring manager, HR
   - References competing offer value as leverage without revealing specifics unless user explicitly opts in
   - Bullet-point fact sheet for verbal conversations
4. **Counter Handling** — when the company responds, user logs what changed. System re-evaluates the updated offer and produces a clear recommendation: accept / push further / walk
5. **Loop continues** until user marks the offer as accepted, declined, or dead

---

### Stage 6 — Journey Completion

- All active negotiations tracked in a persistent dashboard
- Offers can be marked: Active / Negotiating / Accepted / Declined / Expired
- Accepted offer automatically becomes the new "current job" (Offer 0) for future sessions
- Full history retained for the user's reference while the account is active
- **Data deletion is always available:**
  - **Anytime:** Settings → delete individual offers, negotiation drafts, or entire account
  - **On completion:** When the user marks their decision finished (accepted or walked away), surface an obvious **"Delete all my data"** CTA on the completion screen — one step, no hunting
  - Deleted data is removed from operational systems; user is informed backups age out on standard retention schedule

---

## 5. External Enrichment Layer

The platform continuously pulls from external data sources to contextualize offers in real-world terms. This concatenation of sources is the core intelligence advantage over a spreadsheet.

| Category | Sources / Signal |
|---|---|
| Tax | Federal + state + local effective rates, take-home calculators |
| Cost of living | City-level housing, rent, food, transportation indices |
| Quality of life | City rankings, walkability, healthcare, school district ratings |
| Salary benchmarking | Role + level + market ranges (BLS, Glassdoor, Levels.fyi-style) |
| Benefits benchmarking | Above/below market for role and industry |
| Company health | Funding stage, Glassdoor ratings, layoff history, news signals |
| Local economy | Metro job market health, industry concentration by city |
| News & macro | Hiring freezes, industry headwinds, company-specific signals |

The enrichment layer feeds both the Adjusted Value calculation and the narrative report. It is not shown raw to the user — it surfaces as insights and callouts embedded in the report.

---

## 6. Data Storage & Privacy

- **Persistent storage is required** for the workspace — offer inputs, calculations, negotiation state, and report history are stored securely per account so reports can be re-run, compared, and resumed across sessions
- Data is **private to the user** — not sold, not shared with employers/recruiters, not used to train third-party AI models
- **Deletion controls:**
  - Delete individual offers or drafts at any time from settings
  - Delete entire account and all associated data at any time from settings
  - On journey completion, show a prominent **delete all my data** action so users can wipe everything when they're done
- Marketing site waitlist emails are stored separately in a temporary table until product launch

---

## 7. Export & Sharing

The report is private by default. Users can share it with whoever they choose via:

- **PDF Export** — full report formatted for sharing with a partner, mentor, or financial advisor
- **AI Context Export** — a pre-built system prompt containing all offer data and report context, designed to be pasted into any external AI chatbot (ChatGPT, Gemini, etc.) for continued conversation. Multiple system prompt flavors:
  - "Talk to your AI about negotiating"
  - "Understand what this report means"
  - "Help me decide between Offer 2 and Offer 3"
  - "What should I ask for in a counter-offer?"

---

## 8. Monetization

**Recommended paywall placement:** The user completes offer input and sees a **teaser version of the report** — stack ranking with Adjusted Values visible, but all signal callouts, hidden value insights, risk flags, narrative summary, and the entire negotiation module are gated. The teaser shows enough to prove the product works and creates a felt gap ("I can see Offer 2 is worth $12k more, but I don't know why or what to do about it"). Paywall triggers at the moment the user wants to act on the information.

**Why this placement:** It avoids spending enrichment and LLM cost on users who will never convert, while showing enough trust signal to justify the purchase. The user who sees a ranking but can't access the reasoning is precisely motivated to pay.

**Pricing:** **$10/month subscription** for full report + negotiation + AI export access. One month is sufficient for most offer decision windows; users cancel when done. No lifetime unlock.

---

## 9. Platform

- **Desktop web app** — primary workspace, optimized for desktop
- **Mobile** — responsive marketing and landing pages only; no mobile workspace in v1
- **User accounts** — required; offer and report data stored securely per account (Supabase)
- **Backend** — Supabase for Postgres, auth, and BaaS; server-side API routes for sensitive writes (no service role in browser)
- No resume upload or analysis

---

## 10. Explicit Out of Scope — v1

- Resume upload or analysis
- Career counseling, school vs. work decisions, life pivot guidance
- Executive / C-suite compensation structures
- Entry-level, hourly, or gig worker offers
- International offers (US-only)
- Mobile workspace
- Team or collaborative features
- Browser extension or offer letter auto-detection

---

## 11. Open Items for Development Planning

- Stripe subscription wiring for $10/month tier
- Lead magnet for email capture (if any)
- Specific data source APIs and licensing for enrichment layer
- Adjusted Value formula definition and weighting methodology
- LLM parsing confidence threshold for field auto-fill flagging