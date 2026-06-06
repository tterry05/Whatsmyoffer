# What's My Offer — Technical Build & Agent Implementation Guide

This guide is a start-to-finish technical blueprint for building the "What's My Offer" desktop web application. It is structured into **13 parallelizable workstreams** designed to be assigned to separate coding agents/subagents.

---

## 🗺️ Execution Dependency Graph

The following diagram shows the order of development. Workstreams that are side-by-side or in parallel branches have **zero shared dependencies** and can be built simultaneously once their parent node is complete.

```mermaid
graph TD
    WS0["WS-0: Seed Data ETL Pipeline"] --> WS6
    WS1["WS-1: Scaffolding & Monorepo Setup"] --> WS2["WS-2: Database & Admin Config"]
    WS1 --> WS3["WS-3: Authentication System"]
    
    WS2 --> WS4["WS-4: Offer Input & Validation"]
    WS3 --> WS4
    
    WS2 --> WS5["WS-5: PDF Upload & Parser"]
    WS1 --> WS5
    
    WS2 --> WS6["WS-6: Data Enrichment Engine"]
    WS1 --> WS6
    
    WS4 --> WS7["WS-7: Core Math Calculation Engine"]
    
    WS7 --> WS8["WS-8: Priority Sliders & Store Reactivity"]
    
    WS8 --> WS9["WS-9: The Report UI (Teaser & Premium)"]
    WS5 --> WS9
    WS6 --> WS9
    
    WS9 --> WS10["WS-10: Guided Negotiation Module"]
    WS9 --> WS11["WS-11: Stripe Paywall Integration"]
    WS9 --> WS12["WS-12: Exports (PDF & AI Context Prompts)"]
    WS3 --> WS13["WS-13: Workspace Dashboard & Landing Page"]
    
    WS11 --> WS14["WS-14: Observability & Operational Infrastructure"]
    WS13 --> WS14
```

> [!IMPORTANT]
> **Parallelism note:** WS-10 (Negotiation), WS-11 (Stripe), WS-12 (Exports), and WS-13 (Dashboard/Landing) can all be built **simultaneously** once their respective parent workstreams complete. WS-13 only requires WS-3 (Auth), not the full report pipeline. WS-0 (Seed Data) can run in parallel with WS-1 scaffolding.

---

## 🛠️ Workstream Specifications

---

### WS-0: Seed Data ETL Pipeline

#### Scope & Objectives
Download, transform, and prepare all Tier 1 static datasets for seeding into Firestore. Without this data, the enrichment engine (WS-6) has nothing to query and the Adjusted Value calculation returns meaningless results.

#### Dependencies
- None (can run in parallel with WS-1)

#### Files to Create/Modify
- [NEW] `data/tax-tables/federal-2026.json`
- [NEW] `data/tax-tables/state-rates-2026.json`
- [NEW] `data/col/bls-cpi-regions.json`
- [NEW] `data/housing/zillow-zori.json`
- [NEW] `data/housing/redfin-median-rent.json`
- [NEW] `data/benefits/kff-premiums.json`
- [NEW] `data/benefits/bls-benefits.json`
- [NEW] `data/crime/fbi-crime-rates.json`
- [NEW] `data/healthcare/cms-hospital-quality.json`
- [NEW] `data/demographics/fema-risk-index.json`
- [NEW] `data/wages/bls-oews-by-metro-soc.json`
- [NEW] `data/soc-codes/soc-major-groups.json` (SOC code → human-readable category mapping)
- [NEW] `scripts/seed-firestore.ts` (script that reads JSON from `data/` and writes to Firestore)
- [NEW] `scripts/download-sources.sh` (script to download CSVs from Zillow, Redfin, BLS)

#### Data Format Specifications
Each JSON file must conform to the Firestore document schema defined in WS-2. For large datasets (BLS OEWS has 800+ occupations × 400+ metros), split into per-metro JSON objects matching the `enrichment_cache/{placeId}/occupations/{socCode}` subcollection structure.

**SOC Code Mapping Table** (`data/soc-codes/soc-major-groups.json`):
```json
[
  { "label": "Software & IT", "socCodes": ["15-1252", "15-1253", "15-1254", "15-1256"] },
  { "label": "Product Management", "socCodes": ["11-2021", "11-2022"] },
  { "label": "Data Science & Analytics", "socCodes": ["15-2051", "15-2041"] },
  { "label": "Finance & Accounting", "socCodes": ["13-2011", "13-2051", "13-2052"] },
  { "label": "Marketing", "socCodes": ["11-2021", "13-1161"] },
  { "label": "Sales", "socCodes": ["41-3031", "41-4012"] },
  { "label": "Human Resources", "socCodes": ["13-1071", "13-1075"] },
  { "label": "Engineering (Non-Software)", "socCodes": ["17-2141", "17-2112"] },
  { "label": "Design & UX", "socCodes": ["27-1024", "27-1029"] },
  { "label": "Operations & Supply Chain", "socCodes": ["11-3071", "13-1081"] },
  { "label": "Legal", "socCodes": ["23-1011", "23-2011"] },
  { "label": "Healthcare Administration", "socCodes": ["11-9111", "29-1141"] },
  { "label": "Consulting", "socCodes": ["13-1111", "13-1161"] },
  { "label": "Education & Training", "socCodes": ["25-1011", "13-1151"] },
  { "label": "Other", "socCodes": [] }
]
```

#### Federal Tax Bracket Format (`data/tax-tables/federal-2026.json`):
```json
{
  "year": 2026,
  "standardDeduction": { "single": 15700, "married": 31400 },
  "ficaRate": 0.0765,
  "ficaSocialSecurityCap": 176100,
  "brackets": {
    "single": [
      { "min": 0, "max": 11600, "rate": 0.10 },
      { "min": 11601, "max": 47150, "rate": 0.12 },
      { "min": 47151, "max": 100525, "rate": 0.22 },
      { "min": 100526, "max": 191950, "rate": 0.24 },
      { "min": 191951, "max": 243725, "rate": 0.32 },
      { "min": 243726, "max": 609350, "rate": 0.35 },
      { "min": 609351, "max": null, "rate": 0.37 }
    ]
  }
}
```

#### Acceptance Criteria
- Running `npx ts-node scripts/seed-firestore.ts` successfully writes all datasets to Firestore.
- SOC code mapping table covers at least 15 major occupation categories.
- Federal and all 50 state tax bracket tables are present and correctly formatted.
- Sample metro enrichment documents exist for at least 10 major metros (NYC, SF, Chicago, Austin, Seattle, Nashville, Denver, Boston, LA, Miami).

---

### WS-1: Scaffolding & Monorepo Configuration

#### Scope & Objectives
Establish a Turborepo monorepo structure containing a Next.js 15+ App Router application (`apps/web`) and a Trigger.dev v3 background task package (`packages/trigger`). Set up Tailwind CSS, shared TypeScript types, and basic Zustand boilerplate.

#### Dependencies
- None (Root Workstream)

#### Files to Create/Modify
- [NEW] `package.json` (root monorepo file)
- [NEW] `turbo.json` (Turborepo build orchestration config)
- [NEW] `apps/web/package.json`
- [NEW] `apps/web/next.config.ts`
- [NEW] `apps/web/tailwind.config.ts`
- [NEW] `apps/web/app/globals.css`
- [NEW] `packages/trigger/package.json`
- [NEW] `packages/trigger/trigger.config.ts`

#### Technical Specifications
Initialize the Next.js app inside `apps/web/` using non-interactive scripts:
```bash
npx -y create-next-app@latest apps/web --ts --tailwind --eslint --app --src-dir=false --import-alias="@/*" --use-npm
```
Initialize Trigger.dev v3 inside `packages/trigger/`:
```bash
npx -y trigger.dev@latest init -p packages/trigger
```

**Turborepo root `package.json`:**
```json
{
  "name": "whatsmyoffer-monorepo",
  "private": true,
  "workspaces": [
    "apps/*",
    "packages/*"
  ],
  "scripts": {
    "dev": "turbo run dev",
    "build": "turbo run build",
    "lint": "turbo run lint"
  },
  "devDependencies": {
    "turbo": "^2.0.0"
  }
}
```

#### Acceptance Criteria
- Running `npm run dev` at the root successfully starts Next.js on `localhost:3000` and Trigger.dev background watchers.
- Tailwind CSS styling is active (verified via a basic grid component render).
- TypeScript compiler runs with no errors across the workspace.
- A committed `.env.example` file exists with all required environment variable keys documented (no actual secrets).

---

### WS-2: Database & Admin Configuration

#### Scope & Objectives
Establish Firebase integration. Set up Client and Admin SDK initialization interfaces, define typescript schemas for all database entities, and configure Firestore security rules.

#### Dependencies
- **WS-1** (Scaffolding completed)

#### Files to Create/Modify
- [NEW] `apps/web/lib/firebase/client.ts` (Firebase Client init)
- [NEW] `apps/web/lib/firebase/admin.ts` (Firebase Admin SDK init)
- [NEW] `apps/web/types/db.ts` (Core Firestore Database Types)
- [NEW] `firestore.rules` (Security rules config)

#### Database Schema Specifications

```typescript
// apps/web/types/db.ts

export interface UserDocument {
  uid: string;
  email: string;
  createdAt: string;
  isPremium: boolean;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
}

export interface OfferDocument {
  id: string;
  userId: string;
  label: string; // "Current Job" or "Offer 1: Google"
  isCurrentJob: boolean; // True for Offer 0 (baseline)
  status: 'active' | 'negotiating' | 'accepted' | 'declined' | 'expired';
  createdAt: string;
  updatedAt: string;
  expirationDate?: string; // ISO date — when this offer expires (countdown displayed in UI)
  
  // JOB CLASSIFICATION (for BLS/SOC wage queries)
  jobCategory: string; // Human-readable category, e.g. "Software & IT"
  socCode: string; // Standard Occupational Classification code, e.g. "15-1252"
  companyName: string; // For Glassdoor/Levels.fyi lookups
  companyStage: 'startup' | 'growth' | 'public' | 'enterprise'; // PRD: Company stage
  
  // RAW USER INPUT + PARSED VALUES
  compensation: {
    baseSalary: number;
    targetBonusPercent: number; // e.g. 15 for 15%
    signingBonus: number;
    rsuTotalValue: number;
    rsuVestingPeriodMonths: number;
    rsuVestingScheduleType: 'evenly' | 'backloaded';
    rsuVestingSchedulePercentages?: number[]; // e.g. [5, 15, 40, 40]
    equityPercent: number;
    equityCompanyStage: 'early' | 'growth' | 'public' | '';
    commissionValue: number;
    profitSharingValue: number;
    raiseCadenceMonths: number;
    annualRaiseExpectationPercent: number;
    user401kContributionPercent: number; // User pre-tax contribution rate
    userHsaContributionAnnual: number; // User pre-tax HSA contribution
  };
  
  benefits: {
    healthPremiumMonthly: number;
    healthDeductible: number;
    healthOutofPocketMax: number;
    dentalVisionQuality: 'none' | 'basic' | 'strong';
    hsaFsaContributionAnnual: number;
    four01kMatchPercent: number; // e.g. 50 (for 50% match)
    four01kMatchMaxLimitPercent: number; // e.g. 6 (up to 6% of salary)
    lifeDisabilityIncluded: boolean;
    lifeDisabilityNotes: string; // PRD: Yes/No + notes
    tuitionReimbursementAnnual: number;
    childcareStipendAnnual: number;
    commuterStipendMonthly: number;
  };

  structure: {
    workLocation: 'remote' | 'hybrid' | 'in-person';
    expectedHoursWeekly: number;
    onCallExpectations: boolean;
    onCallNotes: string; // PRD: Yes/No + notes
    ptoVacationDays: number;
    ptoSickDays: number;
    ptoPersonalDays: number;
    ptoHolidays: number;
    parentalLeaveWeeks: number;
    sabbaticalIncluded: boolean;
    sabbaticalNotes: string; // PRD: Yes/No + notes
    scheduleFlexibilityScore: number; // 1-5
  };

  location: {
    city: string;
    state: string;
    googlePlaceId: string; // Standardized Google Place ID to prevent key duplicates
    commuteMinutesOneWay: number;
    inOfficeDaysPerWeek: number; // For hybrid schedule scaling
    commuteAnnualDistanceMiles: number; // Distance driven annually for work
    commuteTollsTransitCostAnnual: number; // Tolls and public transit fees
  };

  growthAndIntangibles: {
    title: string;
    reportingStructure: string; // PRD: Reporting structure (text)
    careerGrowthScore: number; // 1-4 (Limited, Steady, Clear Path, Fast Track)
    teamSize: number;
    managerQualityScore: number; // 1-5
    industryStabilityScore: number; // 1-5
    brandPrestigeScore: number; // 1-5
    companyFinancialHealthScore: number; // 1-5 (PRD: Company financial health)
    workLifeBalanceScore: number; // 1-5
    cultureFitScore: number; // 1-5
    jobSecurityScore: number; // 1-5
    missionAlignmentScore: number; // 1-5
  };

  // SYSTEM AUTO-ENRICHED DATA CACHE
  enrichedData?: {
    effectiveTaxRate: number; // state + federal combined
    colIndex: number; // e.g. 120 (1.2x baseline)
    housingCostIndex: number;
    foodTransitIndex: number;
    qualityOfLifeScore: number;
    healthcareAccessScore: number;
    crimeRateScore: number;
    glassdoorRating: number;
    glassdoorCEOApprovalPercent: number;
    glassdoorRecommendPercent: number;
    marketSalaryMedian: number;
    marketSalaryPercentile25: number;
    marketSalaryPercentile75: number;
    layoffEventsCount: number;
    layoffAffectedHeadcount: number;
  };

  // PARSER INTEGRITY CHECK
  parserConfidence: {
    [key: string]: 'high' | 'low' | 'missing';
  };
}

// Main location metadata cache document
export interface EnrichmentCacheDocument {
  placeId: string; // Standardized Google Place ID
  cityName: string;
  stateCode: string;
  updatedAt: string;
  colIndex: number;
  housingCostIndex: number;
  foodTransitIndex: number;
  qualityOfLifeScore: number;
  healthcareAccessScore: number;
  crimeRateScore: number;
  stateTaxRates: {
    brackets: { rate: number; threshold: number }[];
  };
}

// Occupations split into subcollections under the metro document to prevent Firestore 1MB limits
// Path: /enrichment_cache/{placeId}/occupations/{socCode}
export interface OccupationSalaryCacheDocument {
  socCode: string; // SOC Occupation Code, e.g., "15-1252"
  title: string;
  marketSalaryMedian: number;
  marketSalaryPercentile25: number;
  marketSalaryPercentile75: number;
  updatedAt: string;
}
```

#### Firestore Security Rules (`firestore.rules`)
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Helper to check user auth
    function isAuthenticated() {
      return request.auth != null;
    }
    
    // Helper to check ownership
    function isOwner(userId) {
      return request.auth.uid == userId;
    }

    match /users/{userId} {
      allow read, write: if isAuthenticated() && isOwner(userId);
      
      match /offers/{offerId} {
        allow read, write: if isAuthenticated() && isOwner(userId);
      }
    }

    match /enrichment_cache/{placeId} {
      allow read: if isAuthenticated();
      allow write: if false; // Only written via Firebase Admin SDK (Trigger.dev workers)
      
      match /occupations/{socCode} {
        allow read: if isAuthenticated();
        allow write: if false;
      }
    }
  }
}
```

#### Acceptance Criteria
- Client SDK successfully reads/writes to Firestore when authenticated.
- Admin SDK initializes on server actions without failing or requesting browser context.
- Security rules reject read/write requests from unauthenticated clients, or requests trying to read another user's document.

---

### WS-3: Authentication System

#### Scope & Objectives
Implement user onboarding, email/password registration, Google Sign-in provider, persistent sessions, route guarding middleware, and auth redirect pages.

#### Dependencies
- **WS-2** (Firebase SDK connection ready)

#### Files to Create/Modify
- [NEW] `apps/web/app/(auth)/login/page.tsx`
- [NEW] `apps/web/app/(auth)/signup/page.tsx`
- [NEW] `apps/web/middleware.ts` (Next.js route validation middleware)
- [NEW] `apps/web/lib/firebase/auth.ts` (Authentication client hooks)
- [NEW] `apps/web/app/(workspace)/layout.tsx` (Protected workspace container)

#### Implementation Specifications
- Build stateful React forms with Tailwind styling for Login and Signup.
- Middleware must intercept requests to `/dashboard`, `/offers`, `/report`, and `/negotiate`. If no Firebase Session Token cookie exists, redirect the browser to `/login`.
- If auth is successful, store standard user document metadata in `users/{userId}` database collection.

#### Acceptance Criteria
- User sign-ups successfully create credentials in Firebase Authentication and a corresponding user document in Firestore.
- Accessing `/dashboard` redirects an unauthenticated user to `/login`.
- Signing out clears all session cookies, Zustand store credentials, and redirects back to `/login`.

---

### WS-4: Offer Input & Validation System

#### Scope & Objectives
Create a comprehensive React form containing input fields for the entire "Master Offer Field Set" (Quantitative & Qualitative). Must support validation and update a global Zustand UI store.

#### Dependencies
- **WS-3** (Auth completed so offers can be saved to user session directories)

#### Files to Create/Modify
- [NEW] `apps/web/app/(workspace)/offers/new/page.tsx`
- [NEW] `apps/web/app/(workspace)/offers/[id]/page.tsx`
- [NEW] `apps/web/components/offers/offer-form.tsx`
- [NEW] `apps/web/stores/offer-store.ts` (Zustand)
- [NEW] `apps/web/actions/offers.ts` (Server Action to save documents)

#### Form Layout — Progressive Disclosure Model
The form must minimize friction. Users should reach their first Adjusted Value in under 2 minutes.

**Quick Entry Mode** (~8 required fields, shown by default):
1. Company Name
2. City / State (Google Places Autocomplete → auto-fills `googlePlaceId`)
3. Job Category (dropdown from SOC major groups → auto-fills `socCode`)
4. Base Salary
5. Target Bonus %
6. RSU / Stock Grant Total Value
7. Work Location (Remote / Hybrid / In-Person)
8. PTO Vacation Days

For any field the user doesn't fill, the system uses the BLS/KFF benchmark average for their SOC code and metro area, clearly marked as *"Estimated from market data"* with an edit icon.

**Detailed Entry Mode** (accordion sections, optional expansion):
1. **Compensation Details**: Signing bonus, equity %, commission, profit sharing, RSU vesting schedule, raise cadence, pre-tax 401k/HSA contributions.
2. **Benefits**: Health premiums, deductibles, HSA/FSA employer contribution, 401k match parameters, commuter stipends, tuition reimbursement, childcare benefits.
3. **Work Structure**: Expected weekly hours, sick/personal/holiday PTO, parental leave, sabbatical, on-call expectations, in-office days per week.
4. **Growth & Intangibles**: Career growth trajectory, team size, manager quality, industry stability, brand prestige, company financial health, reporting structure.
5. **Intangibles**: Work-life balance, job security, mission alignment, culture fit (all 1–5 scales).

Use clear numeric controls, dollar suffixes, and scale sliders (1-5) for qualitative inputs. If a field is empty, show a flag saying "Flag for Negotiation?" with a toggle.

**Offer Expiration**: An optional date picker for `expirationDate`. If set, a countdown timer badge appears on the dashboard card and report header.

#### Draft Persistence & Loading Steppers Spec
- **Local Auto-Saving**: Persist form drafts in the Zustand store using the `@zeit/zustand-persist` or generic Zustand storage middleware linked to `localStorage`. Alternatively, trigger a debounced Firestore sync (e.g., save draft every 5 seconds of form inactivity) to prevent data loss.
- **Asynchronous Task Stepper**: When a PDF is being parsed or enrichment is running in the background, render a clear UI status stepper matching current Trigger.dev execution states:
  - Step 1: Uploading Offer Document...
  - Step 2: Parsing Content with Gemini AI (multimodal structure check)...
  - Step 3: Fetching Cost of Living & Tax Tables...
  - Step 4: Loading Salaries & Glassdoor Sentiment...

#### Acceptance Criteria
- Form allows entry of every parameter in the schema, including custom RSU schedules and pre-tax percentages.
- Tab/refreshing the browser does not wipe the form state (draft auto-save succeeds).
- Saving updates Firestore correctly under `users/{userId}/offers/{offerId}`.
- Setting "isCurrentJob" constraint locks the label to "Current Job" and marks it as Offer 0.
- Fields left empty are written to DB as explicitly `0` or `"unknown"` rather than being omitted.

---

### WS-5: PDF Parsing & Multimodal Upload Pipeline

#### Scope & Objectives
Allow users to upload an offer letter (PDF) or paste raw text. The file is uploaded to Firebase Storage, which triggers a Trigger.dev task that sends the document to Gemini 3.1 Flash. Gemini parses the fields into structured JSON matching the database schema and calculates a parsing confidence score.

#### Dependencies
- **WS-2** (Firestore and Storage SDK ready)
- **WS-4** (Form schema and structure finalized)

#### Files to Create/Modify
- [NEW] `apps/web/components/offers/pdf-uploader.tsx`
- [NEW] `packages/trigger/src/tasks/parse-offer.ts` (Trigger.dev Background Job)
- [NEW] `apps/web/actions/offers.ts` (Add pre-signed upload URL generation)

#### Parsing Prompt Configuration

```typescript
// System instruction for Gemini 3.1 Flash parser:
const PARSER_SYSTEM_PROMPT = `
You are an expert compensation analyst. Your task is to extract job offer details from the provided offer letter document (PDF image/text) and output them strictly as a structured JSON object.

Extract values exactly as stated. Do not estimate or make assumptions unless explicitly prompted.
For numeric parameters, do not include symbols ($, %, commas). Provide raw numbers.
If a parameter is not mentioned or cannot be inferred, write "unknown" for text or null for numbers.

JSON schema template output:
{
  "compensation": {
    "baseSalary": number | null,
    "targetBonusPercent": number | null,
    "signingBonus": number | null,
    "rsuTotalValue": number | null,
    "rsuVestingPeriodMonths": number | null,
    "equityPercent": number | null,
    "equityCompanyStage": "early" | "growth" | "public" | "enterprise" | null,
    "commissionValue": number | null,
    "profitSharingValue": number | null,
    "raiseCadenceMonths": number | null
  },
  "benefits": {
    "healthPremiumMonthly": number | null,
    "healthDeductible": number | null,
    "healthOutofPocketMax": number | null,
    "dentalVisionQuality": "none" | "basic" | "strong" | null,
    "hsaFsaContributionAnnual": number | null,
    "four01kMatchPercent": number | null,
    "four01kMatchMaxLimitPercent": number | null,
    "ptoVacationDays": number | null
  },
  "structure": {
    "workLocation": "remote" | "hybrid" | "in-person" | null,
    "expectedHoursWeekly": number | null
  },
  "location": {
    "city": string | null,
    "state": string | null
  },
  "confidenceScore": {
    "baseSalary": "high" | "low" | "missing",
    "targetBonusPercent": "high" | "low" | "missing",
    "signingBonus": "high" | "low" | "missing",
    "rsuTotalValue": "high" | "low" | "missing",
    "four01kMatchPercent": "high" | "low" | "missing"
  }
}
`;
```

#### Task Code Structure (`packages/trigger/src/tasks/parse-offer.ts`)
```typescript
import { task } from "@trigger.dev/sdk/v3";
import { GoogleGenAI } from "@google/genai";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

export const parseOfferTask = task({
  id: "parse-offer",
  run: async (payload: { fileUrl: string; userId: string; offerId: string }) => {
    // 1. Download file from Firebase Storage
    // 2. Instantiate Gemini client: const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    // 3. Request Gemini 3.1 Flash multimodal completion with file bytes and PARSER_SYSTEM_PROMPT
    // 4. Validate output matches JSON Schema
    // 5. Update Firestore offer document: users/{userId}/offers/{offerId} with parsed values + confidence scores
    // 6. SECURITY CLEANUP: Delete the raw PDF file from Firebase Storage immediately after extraction is written to Firestore. Do not retain unredacted legal offer documents in storage.
  }
});
```

#### Acceptance Criteria
- Dropping a PDF into the uploader triggers the Server Action, successfully uploads it to Storage, and dispatches the task.
- Gemini extracts fields accurately (tested using mock offer letter documents with distinct compensation values).
- Low-confidence fields generate a visible warning flag next to their input forms on the client UI.
- Once the extraction succeeds, the target PDF file is successfully deleted from Cloud Storage (verified via Firebase storage API call).

---

### WS-6: Data Enrichment Engine

#### Scope & Objectives
Build a Trigger.dev task that integrates external APIs. When an offer is created/updated, run this pipeline to query BLS, Census, crime databases, Apify databases, and maps. Cache matches in the `enrichment_cache` collection.

#### Dependencies
- **WS-2** (Firestore setup)

#### Files to Create/Modify
- [NEW] `packages/trigger/src/tasks/enrich-offer.ts`
- [NEW] `packages/trigger/src/lib/apis/bls.ts`
- [NEW] `packages/trigger/src/lib/apis/census.ts`
- [NEW] `packages/trigger/src/lib/apis/apify.ts`
- [NEW] `packages/trigger/src/lib/apis/gmaps.ts`

#### Enrichment Pipeline Specifications
1. **Trigger Event**: Firestore write hook or direct Server Action call sends `{ userId, offerId, placeId, companyName, occupationCode }`.
2. **Cache Check**: Inspect Firestore `enrichment_cache/{placeId}`. If the main metadata document exists and is less than 24 hours old, verify if `/enrichment_cache/{placeId}/occupations/{socCode}` exists. If so, populate `offer.enrichedData` and exit.
3. **External Fetching (Parallel tasks)**:
   - **Taxes**: Query API Ninjas or APIVerve with income details to compute federal, state, and local deductions.
   - **Cost of Living**: Fetch local rent metrics from Zillow/Redfin CSV stores, and local cost indexes from APIVerve.
   - **Lifestyle**: Query Walk Score API using coordinates retrieved via Google Geocoding for the standard `placeId`.
   - **Wages**: Query BLS API for Occupation code `SOC` values matching the regional Metropolitan Statistical Area (MSA).
   - **Sentiment**: Trigger Apify actor queries for Glassdoor reviews and Levels.fyi listings matching `companyName`. If Apify encounters a blocking page or captcha error, trigger fallback logic to return baseline BLS averages with a client warning badge rather than crashing the pipeline.
   - **Layoffs**: Query WARNTracker and Apify Layoffs data.
4. **Aggregate & Write**:
   - Write general metrics (COL, taxes, walk scores) to `enrichment_cache/{placeId}`.
   - Write occupation-specific wage limits to `/enrichment_cache/{placeId}/occupations/{socCode}` to keep document size under the 1MB limit.
   - Stamp the aggregated data into `offer.enrichedData`.

#### Acceptance Criteria
- Complete execution of the enrichment pipeline takes under 15 seconds.
- Standardized Place ID lookup prevents duplicate cache entries for variants like "San Francisco, CA" and "SF".
- Data successfully updates the target offer document in Firestore.
- Apify scraping failures degrade gracefully, showing BLS defaults and a caution flag on the client dashboard.

---

### WS-7: Core Math Calculation Engine

#### Scope & Objectives
Write the core deterministic mathematical models that take the raw and enriched offer fields and compute the **Adjusted Value** of each offer.

#### Dependencies
- **WS-4** (Input forms ready)
- **WS-6** (Enriched database models ready)

#### Files to Create/Modify
- [NEW] `apps/web/lib/utils/adjusted-value.ts`
- [NEW] `apps/web/lib/utils/tax-calculator.ts`
- [NEW] `apps/web/types/report.ts`

#### Core Mathematical Formulas for Adjusted Value

```typescript
// apps/web/lib/utils/adjusted-value.ts

interface AdjustedValueInput {
  baseSalary: number;
  targetBonusPercent: number;
  signingBonus: number;
  rsuTotalValue: number;
  rsuVestingPeriodMonths: number;
  rsuVestingScheduleType: 'evenly' | 'backloaded';
  rsuVestingSchedulePercentages?: number[]; // e.g., [5, 15, 40, 40]
  commissionValue: number;
  profitSharingValue: number;
  
  // Benefits & Pre-tax parameters
  healthPremiumMonthly: number;
  healthDeductible: number;
  hsaFsaContributionAnnual: number; // Employer contribution
  four01kMatchPercent: number;
  four01kMatchMaxLimitPercent: number;
  commuterStipendMonthly: number;
  
  // Pre-tax user deductions (from forms)
  user401kContributionPercent: number; // e.g. 10 for 10%
  userHsaContributionAnnual: number; // User pre-tax contribution amount
  
  // Work Structure
  ptoVacationDays: number;
  ptoSickDays: number;
  ptoPersonalDays: number;
  ptoHolidays: number;
  expectedHoursWeekly: number;
  inOfficeDaysPerWeek: number; // For hybrid schedule scaling (0 to 5)
  
  // Location
  commuteMinutesOneWay: number;
  commuteAnnualDistanceMiles: number; // Total annual miles driven for work
  commuteTollsTransitCostAnnual: number; // Annual toll/train cost
  
  // Enriched cache values
  effectiveTaxRate: number; // Combined state + federal (decimal)
  colIndex: number; // e.g. 115 (1.15x national average)
}

export function calculateAdjustedValue(input: AdjustedValueInput): {
  grossAnnualComp: number;
  netAnnualComp: number;
  benefitsMonetized: number;
  commuteCostDeducted: number;
  year1AdjustedValue: number; // Includes signing bonus
  steadyStateAdjustedValue: number; // Excludes one-time payments
} {
  // 1. Calculate Year 1 RSU Vesting Value
  let annualizedRSU = 0;
  if (input.rsuTotalValue > 0 && input.rsuVestingPeriodMonths > 0) {
    if (input.rsuVestingScheduleType === 'backloaded' && input.rsuVestingSchedulePercentages) {
      // Annualize based on first year percentage specific vesting
      const year1Percent = input.rsuVestingSchedulePercentages[0] || 25;
      annualizedRSU = input.rsuTotalValue * (year1Percent / 100);
    } else {
      // Even vesting: e.g. total value spread evenly over vesting months
      annualizedRSU = input.rsuTotalValue * (12 / input.rsuVestingPeriodMonths);
    }
  }

  // 2. Calculate Gross Annual Direct Compensation
  const annualizedBonus = input.baseSalary * (input.targetBonusPercent / 100);
  const annualizedSigningBonus = input.signingBonus;

  const grossAnnualComp = 
    input.baseSalary + 
    annualizedBonus + 
    annualizedSigningBonus + 
    annualizedRSU + 
    input.commissionValue + 
    input.profitSharingValue;

  // 3. Process Pre-Tax Deductions (HSA and 401k) to avoid over-taxing user
  // User's pre-tax 401k contribution (cap at $23,000 standard limit for 2026)
  const user401kContribution = Math.min(
    input.baseSalary * (input.user401kContributionPercent / 100), 
    23000
  );
  // User's pre-tax HSA contribution (cap at $4,150 single limit for 2026)
  const userHsaContribution = Math.min(input.userHsaContributionAnnual, 4150);
  
  const totalPreTaxDeductions = user401kContribution + userHsaContribution;

  // Taxable income is Gross Comp minus pre-tax deductions
  const taxableAnnualComp = Math.max(grossAnnualComp - totalPreTaxDeductions, 0);

  // 4. Apply Income Tax Rate to Taxable Income, then add back pre-tax deductions to get Net Comp
  const netAnnualComp = (taxableAnnualComp * (1 - input.effectiveTaxRate)) + totalPreTaxDeductions;

  // 5. Monetize 401k Match
  // Standard 401k match: employer matches X% of contributions, up to Y% of salary.
  // Example: "100% match up to 6% of salary" = employer gives dollar-for-dollar on first 6% contributed.
  // The cap applies to the ELIGIBLE salary portion, not as a final ceiling.
  const eligibleContribution = Math.min(
    user401kContribution,
    input.baseSalary * (input.four01kMatchMaxLimitPercent / 100)
  );
  const monetized401k = eligibleContribution * (input.four01kMatchPercent / 100);

  // 6. Monetize Health Insurance Benefits
  // Deduct user's health premiums
  const healthPremiumAnnual = input.healthPremiumMonthly * 12;
  const monetizedHSA = input.hsaFsaContributionAnnual; // Employer contributions
  // Deductible penalty: Subtract a portion of the deductible as expected out-of-pocket cost
  const healthDeductiblePenalty = input.healthDeductible * 0.5;

  // 7. Monetize Paid Time Off (PTO)
  // Baseline is 25 total days off (BLS mid-career average: ~12 vacation + 7 sick + 8 holidays = 27;
  // we use 25 as a conservative midpoint for the $60k-$300k target demographic).
  // Value of one day = Base Salary / 260 working days.
  const totalUserPTODays = input.ptoVacationDays + input.ptoSickDays + input.ptoPersonalDays + input.ptoHolidays;
  const standardPTODays = 25;
  const dailyRate = input.baseSalary / 260;
  const ptoAdjustment = (totalUserPTODays - standardPTODays) * dailyRate;

  // 8. Monetize Commuter Stipend
  const commuterStipendAnnual = input.commuterStipendMonthly * 12;

  const benefitsMonetized = 
    monetized401k - 
    healthPremiumAnnual + 
    monetizedHSA - 
    healthDeductiblePenalty + 
    ptoAdjustment + 
    commuterStipendAnnual;

  // 9. Calculate Commute Costs & Time Penalty (scaled for hybrid in-office days)
  const commuteDaysPerYear = 52 * input.inOfficeDaysPerWeek;
  
  // Calculate commute cost using IRS standard mileage rate (67 cents/mile in 2026) + toll/transit fees
  const calculatedCommuteCost = (input.commuteAnnualDistanceMiles * 0.67) + input.commuteTollsTransitCostAnnual;

  // Commute time penalty: valued at 50% of the hourly wage equivalent (friction factor)
  const hourlyWageEquivalent = input.baseSalary / 2080;
  const totalCommuteHours = (input.commuteMinutesOneWay * 2 * commuteDaysPerYear) / 60;
  const commuteTimePenalty = totalCommuteHours * hourlyWageEquivalent * 0.5;
  
  const commuteCostDeducted = calculatedCommuteCost + commuteTimePenalty;

  // 10. Calculate Real Value Before Cost of Living Scaling
  const nominalRealValue = netAnnualComp + benefitsMonetized - commuteCostDeducted;

  // 11. Cost of Living Normalization
  // colIndex: 100 is baseline. An index of 125 divides purchasing power by 1.25.
  const colFactor = input.colIndex > 0 ? (input.colIndex / 100) : 1.0;
  const year1AdjustedValue = Math.round(nominalRealValue / colFactor);
  
  // 12. Steady-State Value (excludes one-time payments: signing bonus)
  // This is the value the user should expect in Year 2+ for ongoing comparison.
  const steadyStateNominal = nominalRealValue - (input.signingBonus * (1 - input.effectiveTaxRate));
  const steadyStateAdjustedValue = Math.round(steadyStateNominal / colFactor);

  return {
    grossAnnualComp,
    netAnnualComp,
    benefitsMonetized,
    commuteCostDeducted,
    year1AdjustedValue,
    steadyStateAdjustedValue
  };
}
```

#### Acceptance Criteria
- Code passes matching tests:
  - Input: Base `$100,000`, Tax Rate `25%` (0.25), COL Index `100`, no deductions. Expected Adjusted Value = `$75,000`.
  - Input: Base `$100,000`, Tax Rate `25%`, COL Index `125`. Expected Adjusted Value = `$60,000`.
- All inputs are bounded (e.g. division by zero is handled if COL Index is `0`).

---

### WS-8: Priority Weighting Sliders & Store Reactivity

#### Scope & Objectives
Implement the user priority-weighting slider screen. Sliders distribute 100 percentage points across 7 dimensions using derived Zustand states. Provide real-time UI card sorting and ranking updates on the screen.

#### Dependencies
- **WS-7** (Core Math Engine)

#### Files to Create/Modify
- [NEW] `apps/web/components/sliders/priority-sliders.tsx`
- [NEW] `apps/web/stores/slider-store.ts` (Zustand)
- [NEW] `apps/web/stores/report-store.ts` (Zustand derived sorting)

#### Slider Normalization & Locking Specifications
When a user moves slider $i$ by $d$, the remaining sliders that are **not locked** must adjust proportionally so the sum of all sliders always equals 100.
Let $L$ be the set of locked slider indices, and $i$ be the index of the slider being adjusted.
For any slider $j \notin L \cup \{i\}$, adjust its weight as:
$$w_j = w_j - d \times \frac{w_j}{\sum_{k \notin L \cup \{i\}} w_k}$$

If all other sliders are locked (i.e., $|L| = 6$), the adjustment must be blocked to prevent breaking the 100% total rule. The UI should display a padlock toggle next to each slider. When toggled, the corresponding dimension is marked as `isLocked: true` in the Zustand store and excluded from normalization shifts.

**Qualitative Scoring Integration:**
To rank offers based on sliders, compute a composite weighted score $S_{offer}$ for each:
$$S_{offer} = \sum_{d \in Dimensions} W_d \times N(d)_{offer}$$
Where:
- $W_d$ is the slider weight (percentage divided by 100).
- $N(d)_{offer}$ is the normalized value (scaled 0.0 to 1.0) of that dimension for the offer:
  - **Total Comp**: `AdjustedValue / MaxAdjustedValueAcrossAllOffers`
  - **Benefits Quality**: Average score of individual benefits components scaled to `[0,1]`.
  - **Work-Life Balance**: Normalized value of PTO, work hours, and expected flexibility ratings.
  - **Career Growth, Lifestyle, Stability, Mission**: User ratings (1-5 scales) divided by 5.

#### Acceptance Criteria
- Adjusting any slider updates state, causing other sliders to shift while keeping the sum at 100%.
- Moving sliders updates the stack rank of offers on screen in real time with smooth CSS transitions.
- A micro-feedback callout reads: *"At this weighting, [Offer Name] becomes your top option."*

---

### WS-9: The Master Report UI (Teaser & Premium Views)

#### Scope & Objectives
Create the final dashboard workspace displaying all offers side-by-side. Supports a "Teaser" view for free users (paywall locked) and a complete "Premium" view showing detailed breakdowns.

#### Dependencies
- **WS-8** (Priority calculations)
- **WS-5** (PDF values parsed)
- **WS-6** (Enriched data parameters cached)

#### Files to Create/Modify
- [NEW] `apps/web/app/(workspace)/report/page.tsx`
- [NEW] `apps/web/components/report/comparison-table.tsx`
- [NEW] `apps/web/components/report/teaser-view.tsx`
- [NEW] `apps/web/components/report/insights-callouts.tsx`

#### UI Layout & Panels
- **Stack Ranking List**: Vertical list of offer cards showing `Label`, `Adjusted Value`, and `Rank (#1, #2, etc.)`.
- **Narrative Summary Card** (Paywalled): Plain-text analysis generated via Gemini 3.1 Flash detailing key drivers behind the top-ranked offer.
- **Side-by-Side Comparison Matrix**: A multi-row table contrasting Compensation, Benefits, Location indices, and qualitative scores.
- **Risk Flags & Hidden Value** (Paywalled): Visual warning boxes (e.g. *"Health deductible is 2.3x the average market rate"* or *"401k match contributes $6,200 in hidden value"*).

#### Acceptance Criteria
#### Server-Side Paywall Enforcement (Teaser View)
- **Data Redaction/Security**: Do NOT send full raw offer details to the client browser if `user.isPremium` is false. Next.js Server Actions or API routes must sanitize the response payload before returning it:
  - Keep aggregate rankings and total Adjusted Values visible to prove the math works.
  - Replace risk flags, text-based narrative summaries, detailed benefit comparison values, and qualitative comments with standardized text placeholders (e.g. `"[LOCKED_PREMIUM]"`).
  - Client UI can render dummy placeholder blocks with glassmorphism CSS blur filters over lock icons to signify premium slots, but the raw data must be physically absent from DOM nodes to prevent DevTools bypass.

#### Acceptance Criteria
- If `user.isPremium` is false:
  - Stack Ranking and comparison headings are visible.
  - Specific values inside comparison rows, insights, narrative summary, and risk flags are missing from the network payload and displayed as locked.
  - Removing CSS filters or class tags in browser inspect mode reveals only dummy placeholders, confirming server-side redaction.
  - Clicking any locked feature opens the Stripe payment checkout modal.
- If `user.isPremium` is true, all details render clearly with a complete network payload.

---

### WS-10: Guided Negotiation Module

#### Scope & Objectives
Build the step-by-step negotiation workspace where users pick an offer, analyze leverage gaps, and use Gemini 3.1 Flash-Lite to draft recruiter communication scripts.

#### Dependencies
- **WS-9** (The Report details completed)

#### Files to Create/Modify
- [NEW] `apps/web/app/(workspace)/negotiate/page.tsx`
- [NEW] `apps/web/components/negotiate/email-generator.tsx`
- [NEW] `apps/web/components/negotiate/counter-log.tsx`
- [NEW] `apps/web/actions/negotiate.ts`

#### Negotiation Generation Prompt Configuration
```typescript
// System instruction for Gemini 3.1 Flash-Lite:
const NEGOTIATION_PROMPT = `
You are a career advocate and expert salary negotiator. Generate a professional and persuasive email/message draft for a user to send to a recruiter or hiring manager requesting an adjustments to their job offer.

Inputs:
- Offer Details: Base salary, bonuses, PTO, equity.
- Competing Offer Leverage: Gaps in comparison to a higher offer (e.g. "Offer B offers $10k more in base salary" or "Offer C is hybrid rather than fully in-office").
- Tone Selection: "professional" | "assertive" | "warm"
- Recipient: "recruiter" | "hiring_manager"

Instructions:
- Write in first person as the candidate.
- Be polite, enthusiastic about the opportunity, but clear about the request.
- State specific target adjustment values (e.g. base salary increase, sign-on bonus, or additional PTO days) derived from your leverage inputs.
- Do not mention the name of the competing company. Reference it only as "a competing offer".
`;
```

#### Acceptance Criteria
- Selecting an offer displays a clear list of target fields where the offer lags behind other options or market averages.
- Clicking "Generate Outreach" calls a Server Action to fetch the Gemini 3.1 Flash-Lite response and displays it in a copy-pasteable textbox.
- User can toggle between different tones (assertive, professional, warm), which regenerates the script.
- User can input counter-offer responses (e.g., base salary bumped to `$125k`), which updates the underlying offer document and redirects to the recalculated Report screen.

---

### WS-11: Stripe Paywall Integration

#### Scope & Objectives
Integrate Stripe payments to handle premium upgrades. Lock access to the report analysis, negotiation prompts, and export options behind a one-time paywall.

#### Dependencies
- **WS-9** (Teaser vs Premium gating is active)

#### Files to Create/Modify
- [NEW] `apps/web/app/api/stripe/webhook/route.ts` (Stripe Webhook Listener)
- [NEW] `apps/web/actions/payment.ts` (Stripe Checkout Session creator)
- [NEW] `apps/web/components/ui/checkout-modal.tsx`

#### Implementation Steps
1. **Create Checkout Session**: A Server Action instantiates a Stripe checkout session pointing to `price_id_premium_report` with `client_reference_id` set to the user's `uid`.
2. **Handle Webhook Events**:
   - The `/api/stripe/webhook` route listens for `checkout.session.completed` events.
   - Verify signatures using `stripe.webhooks.constructEvent` and the secret key.
   - Extract `client_reference_id`, query the Firebase Admin SDK, and update `users/{userId}` setting `isPremium` to `true`.
3. **Handle Client UI Update**:
   - When the user returns from Stripe, verify `isPremium` status. Trigger a Toast message confirming the upgrade and reload user context.

#### Acceptance Criteria
- Attempting to access premium features triggers the Checkout Modal.
- Initiating purchase redirects successfully to the Stripe Hosted Checkout page.
- Completed transactions trigger the Next.js API webhook endpoint, updating the user document in Firestore to `isPremium: true`.
- Testing checkout in Stripe Test Mode unlocks the premium workspace dashboard instantly.

---

### WS-12: Exports (PDF & AI Context Prompts)

#### Scope & Objectives
Build data exports: (1) Server-side PDF export containing the complete evaluation report, and (2) Copy-pasteable text prompts containing offer details for use in external LLMs.

#### Dependencies
- **WS-9** (Master Report details complete)
- **WS-11** (Premium checks active — exports are premium-only)

#### Files to Create/Modify
- [NEW] `apps/web/app/api/export/pdf/route.ts` (PDF Generation Route)
- [NEW] `apps/web/components/report/ai-prompt-exporter.tsx`

#### implementation Specifications
- **PDF Generation**: Use a lightweight server-side package (like `jspdf` or `react-pdf`) to construct a clean, 2-page print layout containing:
  - The Stack Ranking table.
  - The Head-to-Head Comparison matrix.
  - Adjusted Value calculations and Risk Flags.
- **AI Prompt Exporter**: Provide tabs matching different prompt intents. Selecting a tab copies a system prompt to the user's clipboard:
  - *"Draft a counter-offer for Offer 1 using Offer 2 as leverage."*
  - *"Compare the retirement match programs in these offers."*
  - *"Analyze the career growth potential vs commute friction."*
  - *Include raw JSON of the user's offers at the bottom of the prompt.*

#### Acceptance Criteria
- Clicking "Download PDF" generates and downloads a clean, printable document containing the report.
- Clicking "Copy AI Context" copies a formatted prompt to the clipboard that includes all offer data.
- Both endpoints reject requests if `isPremium` is false.

---

### WS-13: Workspace Dashboard & Landing Page

#### Scope & Objectives
Build the marketing home screen (landing page), pricing tiers landing page, and the primary logged-in User Dashboard displaying active offers and negotiation progress.

#### Dependencies
- **WS-3** (Auth redirects and session checking active)
- **WS-9** (Report view finalized)

#### Files to Create/Modify
- [NEW] `apps/web/app/(marketing)/page.tsx` (Landing Page)
- [NEW] `apps/web/app/(workspace)/dashboard/page.tsx` (User Dashboard)
- [MODIFY] `apps/web/app/layout.tsx` (Global layout styling)

#### Interface Layout & Routing
- **Landing Page**: Marketing copy highlighting the value proposition ("Stop guessing what your offers are worth"). Include an interactive comparison widget (input salary, select city, see a visual preview of adjusted value).
- **Dashboard**:
  - Grid showing active offer cards (e.g. "Google L5 - Active - $185k Adjusted").
  - Progression bars tracking negotiation milestones.
  - Large button to **Add New Offer** or **Upload PDF**.

#### Acceptance Criteria
- Unauthenticated users land on the marketing page.
- Authenticated users are automatically redirected from the home route to `/dashboard`.
- The dashboard successfully lists all offers matching the user's Firestore records and links to their detail views.
