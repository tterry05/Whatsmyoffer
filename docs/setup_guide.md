# What's My Offer — Human Setup & Configuration Guide

This guide outlines all external accounts, credentials, API registrations, and platform configurations that **you (the human developer) must set up manually**. Coding agents and subagents cannot configure these for you due to security restrictions, billing requirements, and the need for human authentication.

---

## 📋 Pre-Requisites Checklist

Before beginning development, you will need:
- [ ] A GitHub account (for repository hosting and Vercel integration)
- [ ] A credit card (for triggering free tiers and pay-as-you-go limits on Stripe, Google Cloud, Apify, etc. You should not incur meaningful costs in development, but billing verification is required).

---

## 1. Firebase Suite Setup (Database, Auth, Storage)

We use Firebase for Authentication, Firestore (real-time NoSQL database), and Cloud Storage (PDF uploads).

### Step 1: Create a Firebase Project
1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Click **Add Project** and name it `whatsmyoffer` (or similar).
3. Choose whether to enable Google Analytics (recommended for tracking product metrics, but optional).
4. Click **Create Project**.

### Step 2: Set up Authentication
1. In the Firebase left sidebar, click **Build** -> **Authentication**.
2. Click **Get Started**.
3. Under the **Sign-in method** tab, enable the following providers:
   - **Email/Password**: Enable "Email/Password" (turn on, keep "Passwordless sign-in" off).
   - **Google**: Enable, choose your support email, and click Save.
4. Go to **Settings** -> **Authorized domains** and verify `localhost` is listed. Add your production Vercel domain later once generated.

### Step 3: Set up Firestore Database
1. In the left sidebar, click **Build** -> **Firestore Database**.
2. Click **Create database**.
3. Select your Database ID (use `(default)`).
4. Select a location closest to your users (e.g., `us-east1` or `us-central1`).
5. Choose **Start in test mode** for initial development (rules are wide open for 30 days). We will write secure security rules during development, but test mode allows subagents to run immediate integration tests.
6. Click **Create**.

### Step 4: Set up Cloud Storage
1. In the left sidebar, click **Build** -> **Storage**.
2. Click **Get Started**.
3. Choose **Start in test mode** and select your region (match your Firestore region).
4. Click **Create**.

### Step 5: Get Client-Side App Configuration
1. Go to **Project Settings** (the gear icon next to "Project Overview").
2. Under the **General** tab, scroll down to "Your apps".
3. Click the **Web icon (`</>`)** to register a web app.
4. Name it `whatsmyoffer-web` and click **Register app**.
5. Copy the configuration object. It will look like this:
   ```javascript
   const firebaseConfig = {
     apiKey: "AIzaSy...",
     authDomain: "whatsmyoffer-xxxx.firebaseapp.com",
     projectId: "whatsmyoffer-xxxx",
     storageBucket: "whatsmyoffer-xxxx.appspot.com",
     messagingSenderId: "123456789...",
     appId: "1:123456789...:web:abcd..."
   };
   ```
6. You will put these values in your `.env.local` file (see the master `.env` section below).

### Step 6: Generate Admin SDK Service Account Key
1. Under **Project Settings**, go to the **Service accounts** tab.
2. Select **Firebase Admin SDK** and click **Generate new private key**.
3. Download the JSON file. **WARNING**: Keep this file highly secure. Never commit it to git.
4. Open the JSON file and extract the following parameters to format into env variables:
   - `project_id`
   - `client_email`
   - `private_key` (Replace literal `\n` characters with actual newlines when adding to Vercel, or format appropriately as a single-line string).

---

## 2. Google AI Studio (Gemini API)

Used for multimodal offer letter parsing (Gemini 3.1 Flash) and negotiation outreach/narrative drafting (Gemini 3.1 Flash-Lite).

1. Go to [Google AI Studio](https://aistudio.google.com/).
2. Log in with your Google Account.
3. Click **Get API Key** in the top left.
4. Click **Create API Key** and select your Firebase/GCP project or create a new key in a new project.
5. Copy the generated API Key. It starts with `AIzaSy...`.
6. Enable billing in the Google Cloud Console for this project if you plan to move past free tier limits. The free tier offers 15 RPM (Requests Per Minute) and 1M TPW (Tokens Per Minute) for Gemini 3.1 Flash, which is plenty for development.

---

## 3. Trigger.dev v3 (Background Tasks)

Used for long-running offer parsing, multi-source enrichment pipelines, and scheduled 24h data refreshes.

1. Go to the [Trigger.dev Dashboard](https://trigger.dev/).
2. Sign up / Log in (GitHub OAuth supported).
3. Create an organization and click **Create Project**.
4. In your project dashboard, navigate to **API Keys** in the sidebar.
5. Copy your **Secret Key** (starts with `tr_dev_` or `tr_prod_`).
6. You will need to install the Trigger.dev CLI locally to run background tasks during development. Wait for the agent to initialize the scaffolding, then run:
   ```bash
   npx trigger.dev@latest login
   ```
   Follow the login steps to link your local environment to your project.

---

## 4. Stripe (Payment Integration)

Used to paywall the detailed report and negotiation module.

1. Go to the [Stripe Dashboard](https://dashboard.stripe.com/).
2. Log in or sign up. Make sure the toggle in the top-right corner is set to **Test mode**.
3. Go to **Developers** -> **API keys**.
4. Copy the following keys:
   - **Publishable key** (starts with `pk_test_...`)
   - **Secret key** (starts with `sk_test_...`)
5. Go to **Product catalog** -> **Add product**:
   - **Product Name**: `What's My Offer - Full Report`
   - **Description**: `Unlocks the full valuation report, priority scoring, detailed risk signals, hidden value callouts, and the complete negotiation suite.`
   - **Pricing**: One-time payment (e.g., `$29.00 USD`).
   - Click **Save Product**.
   - Copy the generated **Price ID** (starts with `price_...`).
6. To set up Stripe Webhooks locally during development:
   - Download the [Stripe CLI](https://stripe.com/docs/stripe-cli).
   - Log in: `stripe login`
   - Forward webhooks to your local server:
     ```bash
     stripe listen --forward-to localhost:3000/api/stripe/webhook
     ```
   - Copy the **Webhook signing secret** printed to the console (starts with `whsec_...`). This is required for verifying webhook signatures in Next.js server routing.

---

## 5. Apify (Web Scraping Service)

Used for scraping Levels.fyi (compensation benchmarks) and Glassdoor (reviews and sentiment).

1. Go to [Apify Console](https://console.apify.com/).
2. Create an account.
3. Go to **Settings** -> **Integrations** (or API) and copy your **Personal API token** (starts with `apify_api_...`).
4. In the Apify Store, find and search for these actors (subscribe to free/trial versions):
   - **Levels.fyi Scraper** (e.g., `vdrmota/levels-fyi-scraper` or similar active community actor).
   - **Glassdoor Reviews Scraper** (e.g., `glenn/glassdoor-reviews-scraper` or similar).
   - **Layoffs.fyi Scraper** (e.g., any generic Google Sheets / table scraper or dedicated Layoffs actor).
5. Note the actor IDs. (The build guide contains the configuration parameters to feed these actors).

---

## 6. External Data Source API Keys

To enrich the user's report with localized demographic, lifestyle, safety, and economic signals, register for the following free/freemium API keys:

### 🟢 Google Maps Platform (Commute & Distance Matrix)
1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Select your Firebase project.
3. Navigate to **API & Services** -> **Library**.
4. Search for and **Enable** the following:
   - **Distance Matrix API** (for calculating commute times and distances)
   - **Geocoding API** (for converting user-entered cities into coordinate sets)
5. Go to **Credentials**, click **Create Credentials** -> **API Key**.
6. Restrict the API key to the "Distance Matrix API" and "Geocoding API" for security.
7. Copy the key. Enable billing for this project (Google offers a free `$200` monthly credit which is more than enough for development).

### 🟡 Walk Score API (Lifestyle / Transit Scores)
1. Go to the [Walk Score API Request Page](https://www.walkscore.com/professional/api.php).
2. Register for a free API Key.
3. You will receive an email containing your key. The free tier permits up to 5,000 calls per day.

### 🟡 API Ninjas (Income Tax Calculation)
1. Go to [API Ninjas](https://api-ninjas.com/).
2. Sign up for a free account.
3. Navigate to your dashboard and copy your **API Key**. The free tier provides 50,000 calls per month. We use their **Income Tax API** for computing state + local tax estimates on the fly.

### 🟢 Bureau of Labor Statistics (BLS) API (Macro Wage & Economic Trends)
1. Go to the [BLS API Registration Page](https://data.bls.gov/registrationEngine/).
2. Sign up to request an API registration key.
3. This key lifts the default anonymous limits (allowing 500 requests/day, up to 50 series per request, up to 20 years of data). We query their **Occupational Employment & Wage Statistics (OEWS)** and **Consumer Price Index (CPI)** series.

### 🟢 US Census Bureau API (Metro Commutes & Demographics)
1. Go to the [US Census API Key Request Page](https://api.census.gov/data/key_signup.html).
2. Enter your organization name and email.
3. You will receive an API Key via email. This allows querying the ACS (American Community Survey) for city-level commute data and median incomes.

### 🟢 FBI Crime Data API (Crime Index / Safety Signals)
1. Go to the [Data.gov Signup Page](https://api.data.gov/signup/).
2. Register for a free general Data.gov API key.
3. This key works for the FBI's Crime Data Explorer (CDE) API.

### 🟢 EPA AirNow API (Air Quality Indices)
1. Go to the [EPA AirNow Gateway Portal](https://page.co.gov/airnow-gateway-signup) or [AirNow API Sign-In](https://docs.airnowapi.org/).
2. Register for an account.
3. Copy your API key under the Web Services tab. This provides daily and historical localized AQI measurements.

---

## 7. Master Environment Variables Template

Create two separate environment configuration files in your monorepo workspace.

### File 1: Next.js Client & Server Environment Variables
Save this file as `c:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/prototypes/.env.local`. 

```env
# ==============================================================================
# WHAT'S MY OFFER - NEXT.JS ENVIRONMENT VARIABLES (.env.local)
# ==============================================================================

# NEXT.JS DEPLOYMENT ENVIRONMENT
NEXT_PUBLIC_APP_URL=http://localhost:3000

# ------------------------------------------------------------------------------
# 1. FIREBASE CLIENT CONFIGURATION (Exposed to Browser)
# ------------------------------------------------------------------------------
NEXT_PUBLIC_FIREBASE_API_KEY="AIzaSyA..."
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="whatsmyoffer-xxxx.firebaseapp.com"
NEXT_PUBLIC_FIREBASE_PROJECT_ID="whatsmyoffer-xxxx"
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET="whatsmyoffer-xxxx.appspot.com"
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="123456789"
NEXT_PUBLIC_FIREBASE_APP_ID="1:123456789:web:abcd..."

# ------------------------------------------------------------------------------
# 2. FIREBASE ADMIN CONFIGURATION (Server Side / Server Actions Only)
# ------------------------------------------------------------------------------
FIREBASE_CLIENT_EMAIL="firebase-adminsdk-xxxxx@whatsmyoffer-xxxx.iam.gserviceaccount.com"
# Note: Wrap private key in quotes. Ensure literal newlines (\n) are preserved.
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQC6...\n-----END PRIVATE KEY-----\n"

# ------------------------------------------------------------------------------
# 3. GOOGLE GEMINI API CONFIGURATION
# ------------------------------------------------------------------------------
GEMINI_API_KEY="AIzaSyB..."

# ------------------------------------------------------------------------------
# 4. TRIGGER.DEV CONFIGURATION
# ------------------------------------------------------------------------------
TRIGGER_SECRET_KEY="tr_dev_xxxxxx"

# ------------------------------------------------------------------------------
# 5. STRIPE PAYMENT GATEWAY CONFIGURATION
# ------------------------------------------------------------------------------
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_xxxxx"
STRIPE_SECRET_KEY="sk_test_xxxxx"
STRIPE_WEBHOOK_SECRET="whsec_xxxxx"
STRIPE_PRICE_ID_PREMIUM_REPORT="price_xxxxx"

# ------------------------------------------------------------------------------
# 6. ON-DEMAND THIRD-PARTY APIS (Server Actions Only)
# ------------------------------------------------------------------------------
GOOGLE_MAPS_API_KEY="AIzaSyC..."
WALK_SCORE_API_KEY="xxxxxx"
API_NINJAS_API_KEY="xxxxxx"
```

### File 2: Trigger.dev Background Tasks Environment Variables
Save this file as `c:/Users/tommy/OneDrive/Desktop/Whatsmyoffer/prototypes/packages/trigger/.env`.

```env
# ==============================================================================
# WHAT'S MY OFFER - TRIGGER.DEV CONFIGURATION (.env)
# ==============================================================================

# FIREBASE SDK CONNECTION
FIREBASE_PROJECT_ID="whatsmyoffer-xxxx"
FIREBASE_CLIENT_EMAIL="firebase-adminsdk-xxxxx@whatsmyoffer-xxxx.iam.gserviceaccount.com"
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQC6...\n-----END PRIVATE KEY-----\n"

# GOOGLE AI CLIENT
GEMINI_API_KEY="AIzaSyB..."

# APIS FOR PIPELINE ENRICHMENT
APIFY_API_TOKEN="apify_api_xxxxx"
BLS_API_KEY="xxxxx"
CENSUS_API_KEY="xxxxx"
FBI_CRIME_API_KEY="xxxxx"
EPA_AIRNOW_API_KEY="xxxxx"

# ON-DEMAND ENRICHMENT APIS (CALLED FROM BACKGROUND WORKERS)
GOOGLE_MAPS_API_KEY="AIzaSyC..."
WALK_SCORE_API_KEY="xxxxxx"
API_NINJAS_API_KEY="xxxxxx"
```

---

## 8. Verifying Your Setup

Once the coding agents scaffold the project structure, verify that the environment works by executing:

1. **Verify Stripe CLI Connection**:
   ```bash
   stripe trigger payment_intent.succeeded
   ```
   *Should show a successful mock webhook transaction forwarded to localhost.*

2. **Verify Trigger.dev Connection**:
   From `packages/trigger/`:
   ```bash
   npx trigger.dev@latest dev
   ```
   *Should successfully connect to the Trigger.dev orchestrator and report that background tasks are listening.*

3. **Verify Firebase Connection**:
   Start the dev server using `npm run dev` in `apps/web/`. Navigate to `http://localhost:3000/login` and attempt to sign up. If you are redirected to the dashboard and see a record written to the Firestore browser console, Firebase Auth and Firestore are working correctly.
