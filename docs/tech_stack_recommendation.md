# What's My Offer — Final Tech Stack Recommendation

> [!NOTE]
> This is the finalized, approved tech stack for What's My Offer v1. All decisions were made through collaborative discussion and reflect the project's priorities: **speed to market, cost efficiency, and a rich data enrichment layer as the core differentiator.**

---

## The Stack at a Glance

| Layer | Technology | Why |
|---|---|---|
| **Frontend Framework** | Next.js 15+ (App Router) | SSR for marketing/SEO, Server Actions for secure API calls, React Server Components for performance |
| **Styling** | Tailwind CSS | Fast prototyping, utility-first, enormous ecosystem |
| **State Management** | Zustand | Lightweight, minimal boilerplate, perfect for real-time slider/report reactivity |
| **Hosting** | Vercel | Best-in-class Next.js deployment (they built it), preview deploys, edge functions, analytics |
| **Authentication** | Firebase Auth | Email/password + Google Sign-In, 50K free MAU, session management |
| **Database** | Firebase Firestore | Document model fits offer records naturally, real-time listeners for live report updates |
| **File Storage** | Firebase Cloud Storage | Offer letter PDF uploads, 5 GiB free |
| **AI / LLM** | Google Gemini (3.1 Flash + Flash-Lite) | Offer parsing, negotiation drafting, narrative generation. Cost-effective, stays in Google ecosystem |
| **Agent Orchestration** | Trigger.dev v3 | Durable background tasks, scheduled CRON jobs, human-in-the-loop workflows, built-in retries |
| **Payments** | Stripe | Paywall for premium report + negotiation tools |
| **Scraping Service** | Apify | Pre-built scrapers for Glassdoor reviews, Levels.fyi compensation, Layoffs.fyi |
| **PDF Processing** | Gemini 3.1 Flash (multimodal) | Native PDF understanding — upload directly, no pre-processing needed |

---

## System Architecture

```mermaid
graph TB
    subgraph Client["Browser (Next.js Client)"]
        UI["React UI + Zustand Store"]
        TW["Tailwind CSS"]
        FSL["Firestore Realtime Listeners"]
    end

    subgraph Vercel["Vercel (Hosting + Serverless)"]
        SSR["Next.js SSR / RSC"]
        SA["Server Actions"]
        API["API Routes"]
        MW["Middleware (Auth Guard)"]
    end

    subgraph Firebase["Firebase (Backend Services)"]
        AUTH["Firebase Auth"]
        FS["Firestore DB"]
        CS["Cloud Storage (PDFs)"]
    end

    subgraph Trigger["Trigger.dev (Background Jobs)"]
        PARSE["Offer Parsing Task"]
        ENRICH["Enrichment Pipeline"]
        CRON["24hr Data Refresh CRON"]
        NEGO["Negotiation Draft Task"]
    end

    subgraph AI["Google AI"]
        GEMINI["Gemini 3.1 Flash"]
        LITE["Gemini 3.1 Flash-Lite"]
    end

    subgraph External["External Data Sources"]
        FREE["Free APIs (BLS, Census, FBI, EPA, CMS)"]
        BULK["Bulk CSVs (Zillow, Redfin, KFF)"]
        SCRAPE["Apify Scrapers (Glassdoor, Levels.fyi)"]
        ONDEMAND["On-Demand APIs (Google Maps, Walk Score)"]
    end

    subgraph Payments["Payments"]
        STRIPE["Stripe"]
    end

    UI --> SA
    UI --> FSL
    FSL --> FS
    SA --> AUTH
    SA --> FS
    SA --> PARSE
    SA --> NEGO
    SA --> STRIPE
    API --> AUTH
    MW --> AUTH
    SSR --> FS

    PARSE --> GEMINI
    PARSE --> FS
    NEGO --> LITE
    NEGO --> FS
    ENRICH --> FREE
    ENRICH --> ONDEMAND
    ENRICH --> FS
    CRON --> BULK
    CRON --> SCRAPE
    CRON --> FREE
    CRON --> FS

    CS --> PARSE
```

---

## Data Flow Architecture

### How enrichment data moves through the system:

```mermaid
flowchart LR
    subgraph Tier1["TIER 1: Free — Seeded into DB"]
        direction TB
        BLS["BLS OEWS Wages"]
        CENSUS["Census Demographics"]
        FBI["FBI Crime Data"]
        EPA["EPA Air Quality"]
        CMS["CMS Healthcare"]
        IRS["IRS Tax Tables"]
        WARN["WARNTracker Layoffs"]
        ZILLOW["Zillow/Redfin CSVs"]
        KFF["KFF Benefits Survey"]
        MEPS["MEPS-IC Benefits"]
        NCES["NCES School Data"]
    end

    subgraph Tier2["TIER 2: Paid Scraping — Weekly Seed"]
        direction TB
        GD["Glassdoor Reviews + Ratings"]
        LVL["Levels.fyi Compensation"]
        LAY["Layoffs.fyi Events"]
    end

    subgraph Tier3["TIER 3: On-Demand — Per User Request"]
        direction TB
        GMAPS["Google Maps Distance Matrix"]
        WALKSCORE["Walk Score API"]
        GEMINI2["Gemini (Offer Parsing)"]
        TAXCALC["Tax Calculator API"]
    end

    subgraph Trigger2["Trigger.dev CRON (24hr)"]
        REFRESH["Refresh Task"]
    end

    subgraph Trigger3["Trigger.dev Tasks"]
        USERFLOW["User-Triggered Tasks"]
    end

    subgraph DB["Firestore"]
        CACHE[("Enrichment Cache Collections")]
        OFFERS[("User Offer Documents")]
        REPORTS[("Report Snapshots")]
    end

    Tier1 --> REFRESH
    Tier2 --> REFRESH
    REFRESH --> CACHE

    Tier3 --> USERFLOW
    USERFLOW --> OFFERS
    CACHE --> REPORTS
    OFFERS --> REPORTS
```

---

## Detailed Data Source Plan

### TIER 1 — Free Sources (Seeded into Firestore)

These are downloaded/pulled via Trigger.dev CRON tasks and stored in dedicated Firestore collections. Updated on the schedule noted.

| Source | Data | Refresh Cycle | Format |
|---|---|---|---|
| **IRS Tax Tables** | Federal brackets, FICA rates, standard deductions | Annual | Static JSON |
| **Tax Foundation** | All 50 state income tax rates + local tax compilations | Annual | Static JSON |
| **BLS — OEWS** | Median/percentile wages by occupation (SOC) × metro area | Annual | API → JSON |
| **BLS — CPI** | Regional Consumer Price Index (cost of living proxy) | Monthly | API → JSON |
| **BLS — LAUS** | Metro unemployment rates | Monthly | API → JSON |
| **BLS — QCEW** | Industry concentration + avg wages by county | Quarterly | API → JSON |
| **BLS — Employee Benefits Survey** | Benefit incidence rates, employer costs | Annual | Download → JSON |
| **US Census Bureau** | Median income, demographics, commute patterns by metro | Annual | API → JSON |
| **KFF Employer Health Benefits Survey** | Avg premiums, 401k match rates, plan design by firm size | Annual | Download → JSON |
| **MEPS-IC (AHRQ)** | Granular insurance costs by firm size + geography | Annual | Download → JSON |
| **FBI Crime Data** | Violent + property crime rates by metro/state | Monthly | API → JSON |
| **EPA — AirNow** | AQI by metro (air quality) | Daily (cache 24hr) | API → JSON |
| **CMS Provider Data** | Hospital quality ratings by state/metro | Quarterly | Download → JSON |
| **CMS Marketplace** | Health plan availability by location | Annual | API → JSON |
| **Zillow Research (ZORI)** | Observed Rent Index by city/ZIP/metro | Monthly | CSV → JSON |
| **Redfin Data Center** | Median rent/sale prices, inventory by metro | Monthly | CSV → JSON |
| **WARNTracker** | WARN Act layoff filings (legally mandated) | Daily | Download → JSON |
| **NCES** | School district data, demographics | Annual | Download → JSON |
| **FEMA National Risk Index** | Natural disaster risk by county | Annual | Download → JSON |
| **CareerOneStop** | Occupation salary ranges by location | Annual | API → JSON |

### TIER 2 — Paid Scraping via Apify (Weekly Seed)

Run as weekly Trigger.dev CRON tasks. Results stored in Firestore collections.

| Source | Data | Why It's Worth Paying For | Est. Cost |
|---|---|---|---|
| **Glassdoor Reviews Scraper** | Overall rating (1–5), CEO approval %, recommend %, review count, pros/cons summaries | **This IS the human sentiment layer.** No free alternative exists. A user seeing "Glassdoor: 3.2/5, only 45% recommend" next to their offer is incredibly powerful. | ~$15–30/mo |
| **Levels.fyi Compensation Scraper** | Verified base + stock + bonus by company × role × level × location | The most trusted source for tech compensation. BLS data is too aggregated — this gives "Staff Engineer at Stripe makes $350K TC in SF." | ~$15–30/mo |
| **Layoffs.fyi Scraper** | Historical layoff events: company, date, headcount affected | Supplements WARNTracker with the startup/tech layer that WARN doesn't capture (companies < 100 employees). | ~$5–10/mo |

**Total scraping budget: ~$35–70/mo**

> [!IMPORTANT]
> This is the **magic differentiator**. A spreadsheet can compare salaries. Only What's My Offer tells you "Company X has a 3.1 Glassdoor rating, laid off 200 people 4 months ago, and their offer is $18K below market for your level." That insight comes from these three scraped sources combined with free government data.

### TIER 3 — On-Demand (Per User Request)

Called in real-time when a user inputs an offer. Results cached in the user's offer document.

| Source | When Called | Cost |
|---|---|---|
| **Gemini 3.1 Flash** | User uploads offer letter PDF or pastes text | Free tier → ~$0.01–0.05 per parse |
| **Gemini 3.1 Flash-Lite** | Negotiation email generation, narrative summaries | Free tier → ~$0.005–0.02 per generation |
| **Google Maps Distance Matrix** | User enters home + office addresses | 10K free elements/mo, then $5/1K |
| **Walk Score API** | User enters city/address for an offer | 5,000 free calls/day |
| **API Ninjas Income Tax Calculator** | Per-user take-home calculation | Free tier |

---

## Cost Projection

| Phase | Users/Mo | Vercel | Firebase | Gemini | Apify | Google Maps | Trigger.dev | Stripe | **Total** |
|---|---|---|---|---|---|---|---|---|---|
| **Dev / Prototype** | 1–10 | $0 (Hobby) | $0 (Spark) | $0 (Free tier) | ~$35/mo | $0 | $0 (Free) | $0 | **~$35/mo** |
| **Launch** | 50–500 | $20/mo (Pro) | $0–$25 (Blaze, low volume) | ~$5–$20 | ~$50/mo | ~$10 | $0–$30 | 2.9% + 30¢ per txn | **~$105–$155/mo** |
| **Growth** | 500–5,000 | $20/mo | ~$50–$150 | ~$50–$200 | ~$100–$200 | ~$25–$50 | ~$30–$100 | 2.9% + 30¢ per txn | **~$275–$720/mo** |

> [!TIP]
> At the **Growth** phase, you'd likely add Crunchbase ($49–99/mo) for company funding/financial data and potentially Numbeo ($TBD) for richer COL data. These are natural "unlock" investments as revenue grows.

---

## Project Structure (Monorepo)

```
whatsmyoffer/
├── apps/
│   └── web/                          # Next.js App Router
│       ├── app/
│       │   ├── (marketing)/          # Landing, pricing — SSR, public
│       │   │   ├── page.tsx
│       │   │   └── pricing/
│       │   ├── (auth)/               # Login, signup
│       │   │   ├── login/
│       │   │   └── signup/
│       │   ├── (workspace)/          # Protected — the main app
│       │   │   ├── layout.tsx        # Auth guard wrapper
│       │   │   ├── dashboard/        # Offer overview, status tracking
│       │   │   ├── offers/
│       │   │   │   ├── [id]/         # Single offer detail/edit
│       │   │   │   └── new/          # Offer creation flow
│       │   │   ├── report/           # The Report (Stage 4)
│       │   │   ├── negotiate/        # Negotiation Mode (Stage 5)
│       │   │   └── settings/
│       │   ├── api/                  # API routes (webhooks, etc.)
│       │   │   ├── stripe/webhook/
│       │   │   └── trigger/          # Trigger.dev webhook endpoint
│       │   ├── actions/              # Server Actions
│       │   │   ├── offers.ts
│       │   │   ├── report.ts
│       │   │   ├── negotiate.ts
│       │   │   └── payment.ts
│       │   ├── layout.tsx
│       │   └── globals.css
│       ├── components/
│       │   ├── ui/                   # Shared UI primitives
│       │   ├── offers/               # Offer-specific components
│       │   ├── report/               # Report visualizations
│       │   ├── negotiate/            # Negotiation UI
│       │   └── sliders/              # Priority weighting sliders
│       ├── lib/
│       │   ├── firebase/
│       │   │   ├── client.ts         # Firebase client SDK init
│       │   │   ├── admin.ts          # firebase-admin (server only)
│       │   │   └── auth.ts           # Auth helpers
│       │   ├── stripe/
│       │   │   └── client.ts
│       │   ├── gemini/
│       │   │   └── client.ts         # Gemini API wrapper
│       │   └── utils/
│       │       ├── adjusted-value.ts # Core calculation engine
│       │       ├── tax-calculator.ts
│       │       └── formatters.ts
│       ├── stores/
│       │   ├── offer-store.ts        # Zustand — offer data
│       │   ├── slider-store.ts       # Zustand — priority weights
│       │   └── report-store.ts       # Zustand — derived report state
│       ├── types/
│       │   ├── offer.ts              # Master offer field type
│       │   ├── report.ts
│       │   └── enrichment.ts
│       ├── tailwind.config.ts
│       ├── next.config.ts
│       └── package.json
│
├── packages/
│   └── trigger/                      # Trigger.dev tasks
│       ├── src/
│       │   ├── tasks/
│       │   │   ├── parse-offer.ts    # PDF → Gemini → structured data
│       │   │   ├── enrich-offer.ts   # City → multi-API enrichment
│       │   │   ├── generate-negotiation.ts
│       │   │   └── refresh-data.ts   # 24hr CRON refresh
		│       ├── src/
		│       │   ├── lib/
		│       │   │   ├── apis/             # External API wrappers
		│       │   │   │   ├── bls.ts
		│       │   │   │   ├── census.ts
		│       │   │   │   ├── fbi-crime.ts
		│       │   │   │   ├── epa.ts
		│       │   │   │   ├── walk-score.ts
		│       │   │   │   ├── google-maps.ts
		│       │   │   │   ├── apify.ts
		│       │   │   │   └── tax.ts
		│       │   │   └── firebase-admin.ts
		│       │   └── trigger.config.ts
		│       └── package.json
		│
		├── data/                             # Static seed data
		│   ├── tax-tables/
		│   │   ├── federal-2026.json
		│   │   └── state-rates-2026.json
		│   ├── col/
		│   │   └── bls-cpi-regions.json
		│   ├── housing/
		│   │   ├── zillow-zori.json
		│   │   └── redfin-median-rent.json
		│   ├── benefits/
		│   │   ├── kff-premiums.json
		│   │   └── bls-benefits.json
		│   └── README.md
		│
		├── .env.local                        # Local env vars
		├── .env.example
		├── turbo.json                        # Turborepo config
		├── package.json
		└── README.md
```

---

## Key Technical Decisions & Tradeoffs

### 1. Vercel + Firebase (Split Infrastructure)
We chose to split hosting (Vercel) from backend services (Firebase) rather than going all-in on either platform. This gives us the best Next.js hosting available while leveraging Firebase's strengths in auth, real-time DB, and file storage. The tradeoff is managing two dashboards and two billing accounts — trivial at our scale.

### 2. Firestore Over SQL for Enrichment Data
Firestore's document model maps naturally to offer records, but storing large enrichment datasets (BLS wages across 800+ occupations × 400+ metros = 320K+ records) in Firestore can get expensive at query time. **Mitigation**: Store enrichment data in denormalized, pre-aggregated collections keyed by metro area. Each metro document contains all relevant data (wages, COL, crime, healthcare) in one read.

### 3. Zustand Over React Context for Slider Reactivity
The priority slider interaction requires updating 7+ dimensions simultaneously and recomputing derived rankings in real-time. Zustand's selector-based subscriptions prevent unnecessary re-renders — only the components that depend on changed state re-render. React Context would cause the entire report subtree to re-render on every slider move.

### 4. Gemini for PDF Parsing (Not a Dedicated Document AI)
Gemini 3.1 Flash has native PDF understanding and can extract structured data with confidence scoring in a single multimodal call. Google Cloud Document AI would give slightly higher extraction accuracy for structured forms but adds another service and cost layer. For offer letters — which are semi-structured text documents, not forms — Gemini's reasoning capability is actually better suited to handle the variety of formats.

### 5. Trigger.dev Over Vercel Functions for Background Work
Vercel serverless functions have a 60-second timeout (Pro plan). Offer parsing + enrichment can take longer, especially when calling multiple external APIs sequentially. Trigger.dev's durable execution model with checkpoint-resume means our tasks can run for minutes without timeout risk, with built-in retries and observability.

### 6. Apify for Scraping (Not DIY)
Building and maintaining scrapers for Glassdoor and Levels.fyi is a losing game — these sites actively fight scrapers with bot detection, CAPTCHAs, and frequent DOM changes. Apify's pre-built actors handle proxy rotation, fingerprinting, and maintenance. We consume clean JSON output and let someone else deal with the arms race.

---

## Summary

```
Next.js 15+ (App Router) → Vercel
     ↕ Server Actions
Firebase Auth + Firestore + Cloud Storage
     ↕ Event-driven
Trigger.dev v3 (parsing, enrichment, CRON, negotiation)
     ↕ LLM calls
Google Gemini 3.1 Flash / Flash-Lite
     ↕ External data
31 Free Sources + 3 Apify Scrapers + 4 On-Demand APIs
     ↕ Payments
Stripe (paywall for premium report + negotiation)
     ↕ UI
Tailwind CSS + Zustand
```

**Estimated v1 development cost: ~$35/mo (dev phase) → ~$105–155/mo (launch)**

> [!IMPORTANT]
> This stack is optimized for **one thing above all else: getting to market fast with a defensible data moat.** The 69 identified data sources — especially the combination of free government data + scraped human sentiment — create an enrichment layer that no spreadsheet or simple calculator can replicate. That's the product.
