# What's My Offer — Data Sources & Tech Stack Brainstorm

> [!NOTE]
> This document is a living brainstorm artifact. It catalogs **every external data source** identified for the enrichment layer, along with preliminary tech stack decisions based on our discussion so far.

---

## Decisions Made So Far

| Decision | Choice | Rationale |
|---|---|---|
| **Backend/BaaS** | Firebase (Firestore + Auth) | Moving away from Supabase; Firebase fits the model with real-time listeners, generous free tiers, and tight Google ecosystem integration |
| **AI / LLM** | Google Gemini (3.x Flash / Flash-Lite) | Cost-effective, strong free tier, stays in Google ecosystem with Firebase |
| **Agent Orchestration** | Trigger.dev v3 | Durable long-running TypeScript tasks, human-in-the-loop waitpoints, built-in queues and retries — ideal for offer parsing, enrichment pipelines, and negotiation workflows |
| **Data Strategy** | Static DB cache with 24hr refresh + on-demand API calls | Pre-seed and cache enrichment data in Firestore; refresh via Trigger.dev scheduled tasks every 24h; hit live APIs only for user-specific queries (commute, company lookup) |

---

## Questions Still Open

- **Frontend framework**: Next.js (App Router) vs. Vite + React?
- **Hosting/Deployment**: Vercel, Firebase App Hosting, or other?
- **Payments**: Stripe vs. other?
- **PDF parsing strategy for offer letters**: Client-side extraction vs. server-side via Gemini?

---

## 🗂️ COMPLETE External Data Source Catalog

### Legend
- 🟢 **FREE** — No cost, government/open data
- 🟡 **FREEMIUM** — Free tier available, paid for scale
- 🔴 **PAID** — Requires subscription or per-query payment
- 🔵 **SCRAPER API** — Third-party scraping service (Apify, Bright Data, etc.)

---

### 1. TAX DATA (Federal + State + Local)

| Source | What It Provides | Access Method | Cost | Refresh Strategy |
|---|---|---|---|---|
| 🟢 **IRS Tax Tables** | Federal income tax brackets, standard deductions, FICA rates | Static dataset (published annually) | **FREE** | Annual — seed into DB |
| 🟡 **API Ninjas — Income Tax Calculator** | Federal + state income tax, FICA calculation by salary/filing status | REST API | **Free tier available**, paid plans for higher volume | On-demand per user |
| 🟡 **APIVerve — Income Tax Calculator** | Marginal rates, effective rates, bracket-by-bracket breakdown | REST API | **Free tier (credit-based)** | On-demand per user |
| 🟢 **Tax Foundation** | State income tax rates, local tax rate compilations (all 50 states) | Static dataset (CSV/tables published annually) | **FREE** | Annual — seed into DB |
| 🟡 **Ziptax** | Sales tax + combined state/local rates by ZIP code | REST API | **~$0.01/request**, low-cost | 24hr cache |

> [!TIP]
> **Recommended v1 approach**: Seed a static table of federal brackets + all 50 state income tax rates from IRS/Tax Foundation (updated annually). Use API Ninjas or APIVerve on-demand for per-user take-home calculations. This avoids building a tax engine from scratch.

---

### 2. COST OF LIVING

| Source | What It Provides | Access Method | Cost | Refresh Strategy |
|---|---|---|---|---|
| 🟡 **Numbeo API** | 60+ item prices (groceries, rent, transport, utilities), COL index, rent index, restaurant price index by city | REST API (JSON) | **Commercial license required** — contact api@numbeo.com for quote | 24hr cache |
| 🟡 **APIVerve — Cost of Living** | COL indices by US region, salary equivalent calculations for relocation | REST API | **Free tier (credit-based)** | 24hr cache |
| 🟡 **Zyla API Hub — Cities COL** | 8,000+ cities, housing/groceries/transport/healthcare/purchasing power | REST API | **Free trial**, then subscription | 24hr cache |
| 🟢 **BLS — Consumer Price Index (CPI)** | Regional CPI data (4 regions, ~25 metro areas), category-level price indices | REST API (free with API key) | **FREE** | Monthly — seed into DB |
| 🟢 **C2ER (Council for Community & Economic Research)** | Cost of Living Index — the gold standard for US metro COL comparison | Purchased dataset (not API) | **~$300/year for data access** | Quarterly — seed into DB |

> [!IMPORTANT]
> **Numbeo is the richest single source** for city-level COL data but requires a commercial license. For v1, combining BLS CPI data (free) + APIVerve (freemium) gives us solid coverage at minimal cost.

---

### 3. HOUSING / RENT COSTS

| Source | What It Provides | Access Method | Cost | Refresh Strategy |
|---|---|---|---|---|
| 🟡 **RentCast API** | Rental estimates, active listings, 140M+ property records, market trends | REST API | **50 free calls/mo**, then usage-based | On-demand + 24hr cache |
| 🟢 **Zillow Research Data** | City/ZIP/county-level rent indices, home value indices (ZHVI, ZORI) | CSV download (bulk) | **FREE** | Monthly — seed into DB |
| 🟢 **Redfin Data Center** | Housing market data, median rent/sale prices, inventory trends | CSV download (bulk) | **FREE** | Monthly — seed into DB |
| 🟢 **Realtor.com Research** | Median listing prices, inventory, days on market by metro | CSV download (bulk) | **FREE** | Monthly — seed into DB |
| 🔴 **ATTOM Data** | 350+ fields: property records, tax assessments, neighborhood demographics | REST API | **Starts ~$95/mo** | 24hr cache |

> [!TIP]
> **Recommended v1 approach**: Download Zillow ZORI (Zillow Observed Rent Index) and Redfin median rent CSVs monthly → seed into Firestore. Use RentCast's free tier for on-demand granular lookups.

---

### 4. QUALITY OF LIFE COMPOSITE

| Source | What It Provides | Access Method | Cost | Refresh Strategy |
|---|---|---|---|---|
| 🟡 **Numbeo API** | Quality of life index, healthcare index, pollution index, traffic index, crime index | REST API | **Commercial license** (see COL section) | 24hr cache |
| 🟢 **Teleport API** *(legacy, potentially unstable)* | Urban area scores: housing, COL, safety, air quality, commute, healthcare | REST API | **FREE** (but largely unmaintained) | Seed once, verify manually |
| 🟢 **EPA — AirNow API** | Real-time AQI, forecasts for PM2.5, ozone, etc. by lat/lng | REST API (free with signup) | **FREE** | 24hr cache |
| 🟢 **EPA — AQS API** | Historical validated air quality data by county/state | REST API (free with key) | **FREE** | Quarterly — seed into DB |
| 🟢 **OpenAQ** | Global aggregated air quality data (including EPA sources) | REST API | **FREE** | 24hr cache |
| 🟡 **OpenWeather — Air Pollution API** | Current/forecast/historical air pollution by lat/lng | REST API | **Free tier available** | 24hr cache |

---

### 5. WALKABILITY / TRANSIT / COMMUTE

| Source | What It Provides | Access Method | Cost | Refresh Strategy |
|---|---|---|---|---|
| 🟡 **Walk Score API** | Walk Score, Transit Score, Bike Score (0–100) per address | REST API | **Free: 5,000 calls/day**; Premium: $115/mo | 24hr cache |
| 🟡 **Google Maps — Distance Matrix API** | Drive/transit/walk commute times between origin-destination pairs | REST API | **10,000 free elements/mo**, then $5/1K | On-demand per user |
| 🟡 **Google Maps — Geocoding API** | Convert city/address to lat/lng coordinates | REST API | **Free tier available** | On-demand + permanent cache |
| 🟢 **EPA Smart Location Database** | Transit accessibility, jobs proximity, walkability metrics by census block | Bulk download | **FREE** | Annual — seed into DB |

> [!TIP]
> Walk Score's free tier (5,000/day) is extremely generous for our use case. Google Distance Matrix should be used sparingly and only on-demand when user specifies office + home addresses.

---

### 6. SCHOOL DISTRICT RATINGS

| Source | What It Provides | Access Method | Cost | Refresh Strategy |
|---|---|---|---|---|
| 🟡 **GreatSchools API** | Nearby schools, rating bands (below avg / avg / above avg) | REST API | **$52.50–$97.50/mo** (15K calls/mo) | 24hr cache |
| 🟡 **SchoolDigger API** | School/district rankings, test scores, boundaries | REST API | **Free trial**, then tiered plans | 24hr cache |
| 🟢 **NCES (National Center for Education Statistics)** | School and district demographic/financial data | Bulk download | **FREE** | Annual — seed into DB |

---

### 7. CRIME DATA

| Source | What It Provides | Access Method | Cost | Refresh Strategy |
|---|---|---|---|---|
| 🟢 **FBI Crime Data API** | UCR/NIBRS crime statistics by agency/state, violent + property crime rates | REST API (free with data.gov key) | **FREE** | Monthly — 24hr cache |
| 🟡 **Numbeo API** | Crime index by city (crowdsourced) | REST API | **Commercial license** | 24hr cache |
| 🟢 **City/County Open Data Portals** | Local crime incident data (varies by city) | Varies (CSV, API) | **FREE** | Quarterly — seed selectively |

---

### 8. SALARY BENCHMARKING & COMPENSATION DATA

| Source | What It Provides | Access Method | Cost | Refresh Strategy |
|---|---|---|---|---|
| 🟢 **BLS — OEWS (Occupational Employment & Wage Statistics)** | Median/mean/percentile wages by SOC occupation code, by metro area | REST API (free with key) | **FREE** | Annual — seed into DB |
| 🟢 **CareerOneStop API** (US DOL) | Salary ranges by occupation, location, experience level | REST API (free with key) | **FREE** | Annual — seed into DB |
| 🟢 **Stack Overflow Developer Survey** | Self-reported developer salaries by role, experience, tech stack, location | CSV download | **FREE** | Annual — seed into DB |
| 🔵 **Apify → Levels.fyi Scraper** | Verified tech compensation: base, stock, bonus by company/role/level | Scraper API (Apify) | **~$3.00 per 1,000 results** + Apify plan ($29+/mo) | Weekly — seed into DB |
| 🔵 **Apify → Glassdoor Salary Scraper** | Salary estimates, salary ranges by company/role/location | Scraper API (Apify) | **~$3.00 per 1,000 results** + Apify plan | Weekly — seed into DB |
| 🔴 **Salary.com (CompAnalyst API)** | Enterprise-grade, HR-reported compensation data | Enterprise API | **Custom pricing** (enterprise) | N/A for v1 |
| 🔴 **PayScale (Jobalyzer API)** | Broad market compensation data + predictive modeling | REST API | **Commercial pricing** | N/A for v1 |

> [!IMPORTANT]
> **This is the crown jewel of the enrichment layer.** BLS OEWS data is free and authoritative for baseline salary ranges. Apify scrapers for Levels.fyi and Glassdoor provide the "real-world" verified comp data that makes our benchmarking credible. Seed weekly into Firestore to avoid per-request costs.

---

### 9. BENEFITS BENCHMARKING

| Source | What It Provides | Access Method | Cost | Refresh Strategy |
|---|---|---|---|---|
| 🟢 **KFF Employer Health Benefits Survey** | Annual avg premiums, worker contributions, plan design trends by firm size | Report/dataset download | **FREE** | Annual — seed into DB |
| 🟢 **MEPS-IC (AHRQ)** | Granular insurance cost data by firm size, location, plan type | Bulk download | **FREE** | Annual — seed into DB |
| 🟡 **Bnchmrk API** | Verified employee benefit plans benchmarking data | REST API | **Contact for pricing** | 24hr cache |
| 🟢 **BLS — Employee Benefits Survey** | Employer costs for employee compensation, benefit incidence rates | REST API / download | **FREE** | Annual — seed into DB |

> [!TIP]
> **Recommended v1 approach**: Seed KFF + MEPS-IC + BLS benefits data annually into Firestore. This gives us "average employer health premium by firm size" and "average 401k match rate" to benchmark user inputs against. No paid API needed for v1.

---

### 10. COMPANY HEALTH & FINANCIAL DATA

| Source | What It Provides | Access Method | Cost | Refresh Strategy |
|---|---|---|---|---|
| 🟡 **Crunchbase API** | Funding rounds, investors, revenue ranges, employee headcount, growth signals, layoff predictions | REST API | **$49–$99/mo** (no free tier) | 24hr cache |
| 🟢 **SEC EDGAR API** | 10-K/10-Q filings, XBRL financial data for public companies | REST API (free, no key needed) | **FREE** (10 req/sec limit) | On-demand + 24hr cache |
| 🟡 **Financial Modeling Prep (FMP)** | Public company financials, employee counts, stock data | REST API | **Free tier: 250 calls/day** | 24hr cache |
| 🟡 **Coresignal** | Employee headcount trends, hiring velocity, workforce growth signals | REST API | **Custom pricing** | Weekly — seed into DB |
| 🔵 **Apify → Crunchbase Scraper** | Company profiles, funding, team size | Scraper API | **~$3.00 per 1,000 results** | Weekly — seed key companies |

---

### 11. COMPANY SENTIMENT & REVIEWS

| Source | What It Provides | Access Method | Cost | Refresh Strategy |
|---|---|---|---|---|
| 🔵 **Apify → Glassdoor Reviews Scraper** | Overall rating, pros/cons, CEO approval, recommend %, review text | Scraper API | **~$3.00 per 1,000 results** + Apify plan | Weekly — seed into DB |
| 🟡 **Finnhub** | Company news, news sentiment scores, SEC filing sentiment | REST API | **Free: 60 calls/min**; Paid: $49.99/mo | 24hr cache |
| 🟡 **Paperwork AI** | Company reputation scoring from news + social media + reviews | REST API | **Contact for pricing** | 24hr cache |
| 🔴 **Bright Data — Glassdoor Dataset** | Pre-built Glassdoor reviews/ratings dataset | Dataset purchase | **~$250 per 100K records** | Quarterly bulk purchase |

---

### 12. LAYOFF & STABILITY SIGNALS

| Source | What It Provides | Access Method | Cost | Refresh Strategy |
|---|---|---|---|---|
| 🟡 **Intellizence — Layoff Signals API** | Continuous layoff/downsizing/hiring freeze monitoring by company | REST API | **Custom pricing** | 24hr cache |
| 🟢 **WARNTracker** | US federal/state WARN Act layoff notices (mandatory filings) | Bulk download / API | **FREE** | Daily — seed into DB |
| 🟡 **Crunchbase — Layoff Predictions** | ML-based probability of layoff within 6 months | REST API (requires Pro plan) | **$99/mo** (bundled) | 24hr cache |
| 🟡 **Crustdata** | Job posting velocity tracking, expansion/contraction signals | REST API + Watcher webhooks | **Custom pricing** | Real-time via webhooks |
| 🔵 **Apify → Layoffs.fyi Scraper** | Historical layoff events by company, date, headcount | Scraper API | **~$3.00 per 1,000 results** | Weekly — seed into DB |

> [!WARNING]
> Layoff data is extremely high-value for "Risk Flags" in the report. WARNTracker is free and captures legally required filings. Combine with Crunchbase predictions and Finnhub news sentiment for a robust stability score.

---

### 13. LOCAL ECONOMY & JOB MARKET

| Source | What It Provides | Access Method | Cost | Refresh Strategy |
|---|---|---|---|---|
| 🟢 **BLS — Local Area Unemployment Statistics (LAUS)** | Unemployment rate by metro area, county, state | REST API (free) | **FREE** | Monthly — seed into DB |
| 🟢 **BLS — Quarterly Census of Employment & Wages (QCEW)** | Industry concentration, average wages, establishment counts by county | REST API / download | **FREE** | Quarterly — seed into DB |
| 🟢 **US Census Bureau API** | Median household income, poverty rates, demographics by metro/county | REST API (free with key) | **FREE** | Annual — seed into DB |
| 🟢 **Census Reporter** | User-friendly Census data visualization and downloads | REST API / website | **FREE** | Annual — seed into DB |
| 🟡 **Crustdata / TheirStack** | Tech hiring velocity by metro area, industry job posting trends | REST API | **Custom pricing** | Weekly — seed into DB |

---

### 14. HEALTHCARE ACCESS & QUALITY

| Source | What It Provides | Access Method | Cost | Refresh Strategy |
|---|---|---|---|---|
| 🟢 **CMS Provider Data Catalog** | Hospital quality star ratings, HCAHPS patient experience scores | REST API / download | **FREE** | Quarterly — seed into DB |
| 🟢 **CMS Marketplace API** | Health insurance plan information, coverage details by location | REST API | **FREE** | Annual — seed into DB |
| 🟡 **API Ninjas — Hospitals API** | Hospital locations, types by city/state/ZIP | REST API | **Free tier available** | Seed once |
| 🟢 **Commonwealth Fund Scorecards** | State-level healthcare access, affordability, outcomes rankings | Report/download | **FREE** | Annual — seed into DB |
| 🟢 **Leapfrog Hospital Safety Grades** | Hospital safety grades (A–F) | Website / data access | **FREE** (check licensing) | Semi-annual — seed into DB |

---

### 15. DEMOGRAPHICS & GENERAL LOCATION DATA

| Source | What It Provides | Access Method | Cost | Refresh Strategy |
|---|---|---|---|---|
| 🟢 **US Census Bureau API** | Population, age distribution, education, commute patterns by geography | REST API (free) | **FREE** | Annual — seed into DB |
| 🟢 **FEMA National Risk Index** | Natural disaster risk scores by county (earthquake, flood, wildfire, etc.) | Download / API | **FREE** | Annual — seed into DB |
| 🟡 **OpenWeather API** | Current weather, climate averages by location | REST API | **Free tier available** | Seed climate averages |

---

### 16. PDF / DOCUMENT PARSING (Offer Letters)

| Source | What It Provides | Access Method | Cost | Refresh Strategy |
|---|---|---|---|---|
| 🟡 **Google Gemini (via Vertex AI or AI Studio)** | Extract structured data from uploaded PDFs / pasted text with confidence scoring | REST API | **Free tier → pay-per-token** | On-demand |
| 🟡 **Google Cloud Document AI** | Dedicated document extraction with high-accuracy field detection | REST API | **Free tier: 1,000 pages/mo**, then $1.50 per 1,000 pages | On-demand |

---

## 📊 Data Source Summary by Category

| Category | Free Sources | Paid/Freemium Sources | Total |
|---|---|---|---|
| Tax Data | 2 | 3 | **5** |
| Cost of Living | 1 | 3 (+1 annual purchase) | **5** |
| Housing / Rent | 3 | 2 | **5** |
| Quality of Life | 3 (+1 legacy) | 2 | **6** |
| Walkability / Commute | 1 | 3 | **4** |
| School Districts | 1 | 2 | **3** |
| Crime Data | 2 | 1 | **3** |
| Salary Benchmarking | 3 | 4 | **7** |
| Benefits Benchmarking | 3 | 1 | **4** |
| Company Health | 1 | 4 | **5** |
| Company Sentiment | 0 | 4 | **4** |
| Layoff / Stability | 1 | 4 | **5** |
| Local Economy | 4 | 1 | **5** |
| Healthcare | 4 | 1 | **5** |
| Demographics | 2 | 1 | **3** |
| Document Parsing | 0 | 2 | **2** |
| **TOTALS** | **31** | **38** | **69** |

---

## 💰 Estimated Monthly API Costs (v1 — Low Scale)

| Category | Source(s) | Est. Monthly Cost |
|---|---|---|
| Tax Calculation | API Ninjas / APIVerve (freemium) | **$0** (within free tier) |
| COL Data | APIVerve + BLS CPI | **$0** |
| Housing Data | Zillow/Redfin CSV + RentCast free | **$0** |
| Walk/Transit Scores | Walk Score free tier | **$0** |
| Commute Times | Google Distance Matrix | **~$0–$25** (on-demand) |
| Salary Benchmarking | BLS OEWS (free) + Apify scrapers | **~$30–$60** |
| Company Data | SEC EDGAR (free) + FMP free tier | **$0** |
| Company Sentiment | Apify Glassdoor scraper + Finnhub free | **~$30–$60** |
| Layoff Data | WARNTracker (free) + Apify | **~$10–$30** |
| Crime Data | FBI API (free) | **$0** |
| Healthcare | CMS (free) | **$0** |
| LLM (Offer Parsing + Negotiation) | Google Gemini Flash-Lite | **~$5–$50** (depends on volume) |
| Agent Orchestration | Trigger.dev (free/hobby tier) | **$0** (at low scale) |
| **ESTIMATED TOTAL** | | **~$75–$225/mo at launch** |

> [!CAUTION]
> This estimate assumes low user volume (< 500 users/mo). Costs scale primarily with: (1) Gemini LLM token usage for parsing/negotiation, (2) Google Maps Distance Matrix calls, and (3) Apify scraper volume. Plan to add Crunchbase ($49–99/mo) when revenue justifies it.

---

## 🔧 Firebase Fit Analysis

### Why Firebase Works for This App

| Feature | Benefit for What's My Offer |
|---|---|
| **Firestore** | Document-based model is perfect for offer records (each offer = 1 document with nested fields). Real-time listeners power the live-updating priority sliders and report. |
| **Firebase Auth** | Email/password + Google Sign-In, 50K free MAU. Handles session management. |
| **Cloud Storage** | Store uploaded offer letter PDFs. 5 GiB free. |
| **Firebase App Hosting** | Native Next.js support — deploy directly. |
| **Cloud Functions** | Trigger enrichment workflows on document create/update events → invoke Trigger.dev. |
| **Security Rules** | Fine-grained per-user data isolation (each user sees only their offers). |

### Potential Firebase Concerns

| Concern | Mitigation |
|---|---|
| **Firestore read costs at scale** | Aggressive client-side caching, paginated queries, avoid over-fetching. The report page should snapshot data rather than live-listen every field. |
| **Complex queries** | Firestore's query model is limited vs. SQL. For the "cross-offer comparison" and "stack ranking," compute these in-memory on the server (Next.js Server Action) rather than querying Firestore with complex filters. |
| **Vendor lock-in** | Acceptable for v1 velocity. Can migrate later if needed. |
| **Enrichment data storage** | Store pre-seeded enrichment datasets as Firestore collections or use Firestore's offline cache. For large datasets (BLS, Census), consider a lightweight Cloud SQL instance or BigQuery down the line. |

---

## 🔗 Trigger.dev Architecture Fit

| Workflow | Trigger.dev Task | Why It Fits |
|---|---|---|
| **Offer letter parsing** | Long-running task: upload PDF → call Gemini → extract fields → return structured data with confidence scores | Durable execution, no timeout risk, real-time streaming to frontend |
| **Enrichment pipeline** | Multi-step task: take city → call 5+ APIs in parallel → aggregate → store in Firestore | Built-in retries, parallel execution, structured observability |
| **24hr data refresh** | Scheduled CRON task: pull BLS/Zillow/WARNTracker data → update Firestore collections | Native cron scheduling, checkpoint-resume |
| **Negotiation outreach generation** | Human-in-the-loop: generate email draft → wait for user edits → regenerate | Waitpoints for human approval |
| **Counter-offer re-evaluation** | Triggered task: user logs new terms → re-run Adjusted Value calculation → update report | Event-driven, instant re-triggering |

---

## Gemini Model Selection

| Use Case | Recommended Model | Rationale |
|---|---|---|
| **Offer letter PDF parsing** | Gemini 3.1 Flash | Needs multimodal (PDF vision), moderate reasoning. Flash balances cost + quality. |
| **Negotiation email generation** | Gemini 3.1 Flash-Lite | Text-only, lower complexity. Flash-Lite minimizes cost. |
| **Narrative report summary** | Gemini 3.1 Flash | Needs good writing quality for user-facing prose. |
| **Field confidence scoring** | Gemini 3.1 Flash-Lite | Structured output, simple classification. |

> [!NOTE]
> Gemini 2.0 Flash and Flash-Lite were **discontinued June 1, 2026**. Use **Gemini 3.1 Flash** and **Gemini 3.1 Flash-Lite** as the current equivalents. Free tier is available for prototyping; paid tier charges per 1M tokens with context caching discounts up to 90%.
