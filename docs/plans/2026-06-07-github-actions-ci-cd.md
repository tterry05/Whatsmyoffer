# GitHub Actions CI/CD — External Implementation Prompt

> **For you (human):** Copy everything below the `---` line into a **fresh** implementation-model session.  
> **Saved by Cursor (planning model):** `docs/plans/2026-06-07-github-actions-ci-cd.md`  
> **Implementation model:** DeepSeek (or Gemini via `/gemini-plan`)  
> **Phase:** Single phase (6 tasks)

---

# IMPLEMENTATION PROMPT — START COPY HERE

You are implementing **GitHub Actions CI/CD** (lint → test → build → deploy) in the **What's My Offer** codebase.

## Model & session rules

- **Implementation model:** DeepSeek (or `gemini-3.5-flash` if using Gemini CLI)
- **Work from:** repository root (`Whatsmyoffer/`)
- **Execute ONE task at a time.** Finish verification for the current task before starting the next.
- **After each task:** Report status (`DONE` | `DONE_WITH_CONCERNS` | `BLOCKED`) with files changed and command output.
- **Do NOT skip steps.** Do NOT batch tasks. Do NOT refactor unrelated code.
- **If blocked:** Stop and describe what you need. Do not guess.

## Tools

| Action | Tool (Gemini: see `implementation-model-tools.md`) |
|--------|---------------------------------------------------|
| Read files | `read_file` |
| Edit files | `replace` / search_replace |
| Run commands | `run_shell_command` / terminal |
| Skills | `activate_skill` if available; else inline rules |

## Skills to activate at session start

1. `verification-before-completion` — run commands before claiming pass
2. `trigger-setup` — Trigger.dev deploy env (`TRIGGER_SECRET_KEY`, `trigger deploy`)

## Goal

Add GitHub Actions so every **pull request** and **push** runs **lint, tests, typecheck, and build**. **Production deploy** (Vercel + Trigger.dev) runs **only on push to `master`**, and **only if** the quality job passes. Deploy must never run when lint, test, or build fails.

## Architecture (locked — do not redesign)

- **One workflow file:** `.github/workflows/ci-cd.yml`
- **Job `quality`:** checkout → Node 20 → `npm ci` → `npm run lint` → `npm test` → `npx tsc --noEmit` → `npm run build` (with CI dummy env vars)
- **Job `deploy-vercel`:** `needs: quality`, runs only on `push` to `master`, uses Vercel CLI with GitHub secrets
- **Job `deploy-trigger`:** `needs: quality`, runs only on `push` to `master`, runs `npx trigger deploy` with prod `TRIGGER_SECRET_KEY`
- **No Playwright E2E** in CI (post-MVP; unit + integration vitest only)
- **Do not** change application business logic unless a test proves CI cannot pass without a minimal fix

## Tech stack

- Next.js 16, React 19, Vitest 4, ESLint 9, TypeScript 6
- Hosting: Vercel (Next.js)
- Background jobs: Trigger.dev v4 (`trigger.config.ts`, `npm run trigger:deploy`)
- Repo: `https://github.com/tterry05/Whatsmyoffer.git`
- Default production branch: **`master`** (also run CI on `product-development` pushes/PRs)

## Embedded repo context

### npm install requirement

The project requires **`legacy-peer-deps`** (react-simple-maps vs React 19). Local docs use:

```bash
npm install --legacy-peer-deps
```

CI must use the same via `.npmrc` so `npm ci` works deterministically.

### package.json scripts (use exactly these)

```json
"lint": "eslint",
"test": "vitest run",
"build": "next build",
"trigger:deploy": "npx trigger deploy"
```

### Test layout

- Config: `vitest.config.ts` — includes `tests/unit/**/*.test.{ts,tsx}` and `tests/integration/**/*.test.{ts,tsx}`
- Setup: `tests/unit/setup.ts` calls `loadEnvConfig(process.cwd())` from `@next/env`
- `lib/env.ts` returns `test-${name}` placeholders when `VITEST=true` or `NODE_ENV=test`

### Build-time env behavior (`lib/env.ts`)

At module load (server, non-test):

```typescript
if (typeof window === "undefined" && !isTestRuntime()) {
  void env.NEXT_PUBLIC_SITE_URL;
  if (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL) {
    void env.SUPABASE_URL;
  }
}
```

For **`npm run build`** in CI, set dummy env vars on the `quality` job so Next.js and server bundles do not hit missing-key errors if any route imports `env` getters during build.

### CI dummy environment (quality + build steps)

Set these on the workflow `quality` job (not secrets — placeholders only):

```yaml
NEXT_PUBLIC_SITE_URL: https://ci.whatsmyoffer.local
NEXT_PUBLIC_SUPABASE_URL: https://ci-placeholder.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY: ci-anon-key-not-real
SUPABASE_URL: https://ci-placeholder.supabase.co
SUPABASE_SERVICE_ROLE_KEY: ci-service-role-not-real
STRIPE_SECRET_KEY: sk_test_ci_placeholder
STRIPE_WEBHOOK_SECRET: whsec_ci_placeholder
STRIPE_DECISION_PASS_PRICE_ID: price_ci_placeholder
TRIGGER_SECRET_KEY: tr_dev_ci_placeholder
TRIGGER_PROJECT_REF: proj_ci_placeholder
GOOGLE_GENERATIVE_AI_API_KEY: ci-gemini-placeholder
APIFY_TOKEN: ci-apify-placeholder
API_NINJAS_KEY: ci-ninjas-placeholder
```

Also set `CI: true`.

### Deploy secrets (GitHub repository secrets — human adds in GitHub UI)

Document in `docs/setup_guide.md`; workflow references:

| Secret | Used by |
|--------|---------|
| `VERCEL_TOKEN` | Vercel CLI deploy |
| `VERCEL_ORG_ID` | Vercel project scope |
| `VERCEL_PROJECT_ID` | Vercel project |
| `TRIGGER_SECRET_KEY` | `npx trigger deploy` (**production** key `tr_prod_...`) |

Optional: `TRIGGER_PROJECT_REF` as secret if not hardcoding in workflow env (already in `trigger.config.ts` via env at deploy time).

### Existing Trigger config

```typescript
// trigger.config.ts
export default defineConfig({
  project: process.env.TRIGGER_PROJECT_REF!,
  dirs: ["./trigger"],
  runtime: "node",
  maxDuration: 900,
  // ...
});
```

Deploy job must export `TRIGGER_PROJECT_REF` and `TRIGGER_SECRET_KEY` from secrets.

### Vercel deploy approach

Use **Vercel CLI** in GitHub Actions (not a third-party action unless you pin a well-known one):

```bash
npm i -g vercel@latest
vercel pull --yes --environment=production --token=$VERCEL_TOKEN
vercel build --prod --token=$VERCEL_TOKEN
vercel deploy --prebuilt --prod --token=$VERCEL_TOKEN
```

Requires `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` in env for `vercel pull`.

**Important:** After CI/CD is live, add a note in docs that the human should disable redundant Vercel auto-deploy from Git **or** configure Vercel "Ignored Build Step" so only Actions deploys production — document both options; recommend **GitHub Actions as single deploy path** for production gating.

### DO NOT MODIFY

- `app/(marketing)/` — frozen marketing surface
- `components/` demo map files (`UsOfferMap.tsx`, etc.)
- `lib/data.ts`, `lib/map-data.ts`
- `.env`, `.env.local`, any real secrets
- Application feature code unrelated to CI

### Key files that already exist

| File | Role |
|------|------|
| `package.json` | Scripts: lint, test, build, trigger:deploy |
| `vitest.config.ts` | Test paths and jsdom setup |
| `eslint.config.mjs` | ESLint flat config, ignores `.agents/**` |
| `trigger.config.ts` | Trigger.dev project ref from env |
| `docs/setup_guide.md` | Platform setup — add CI/CD secrets section |
| `docs/implementation/ENV_VARS.md` | Env reference |

## File map for this feature

| Action | Path |
|--------|------|
| Create | `.npmrc` |
| Create | `.github/workflows/ci-cd.yml` |
| Create | `docs/implementation/CI_CD.md` |
| Modify | `docs/setup_guide.md` (new § GitHub Actions secrets + branch protection) |
| Modify | `AGENTS.md` (one bullet under Command Quick-Reference pointing to CI_CD.md) |

## Verification commands (project standard)

```bash
npm ci
npm run lint
npm test
npx tsc --noEmit
npm run build
```

Run locally with the CI dummy env vars exported (PowerShell example):

```powershell
$env:CI="true"
$env:NEXT_PUBLIC_SITE_URL="https://ci.whatsmyoffer.local"
$env:NEXT_PUBLIC_SUPABASE_URL="https://ci-placeholder.supabase.co"
$env:NEXT_PUBLIC_SUPABASE_ANON_KEY="ci-anon-key-not-real"
$env:SUPABASE_URL="https://ci-placeholder.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY="ci-service-role-not-real"
$env:STRIPE_SECRET_KEY="sk_test_ci_placeholder"
$env:STRIPE_WEBHOOK_SECRET="whsec_ci_placeholder"
$env:TRIGGER_SECRET_KEY="tr_dev_ci_placeholder"
$env:TRIGGER_PROJECT_REF="proj_ci_placeholder"
$env:GOOGLE_GENERATIVE_AI_API_KEY="ci-gemini-placeholder"
$env:APIFY_TOKEN="ci-apify-placeholder"
$env:API_NINJAS_KEY="ci-ninjas-placeholder"
npm run build
```

---

## Task 1: Add `.npmrc` for deterministic CI installs

**Files:**
- Create: `.npmrc`

**Context:** `npm ci` fails on peer dependency conflicts without `legacy-peer-deps`. This matches `AGENTS.md` and `README.md`.

- [ ] **Step 1: Create `.npmrc`**

Create file `.npmrc` with exactly:

```
legacy-peer-deps=true
```

- [ ] **Step 2: Verify `npm ci` succeeds**

```bash
npm ci
```

Expected: exit code 0, `node_modules` installed without `--force`.

- [ ] **Step 3: Commit**

```bash
git add .npmrc
git commit -m "chore(ci): enable legacy-peer-deps for npm ci"
```

**STOP.** Report Task 1 status before continuing to Task 2.

---

## Task 2: Create CI quality job (lint, test, typecheck, build)

**Files:**
- Create: `.github/workflows/ci-cd.yml` (quality job only — deploy jobs added in Tasks 3–4)

**Context:** This job gates all deploys. Use `concurrency` to cancel stale runs on the same ref.

- [ ] **Step 1: Create workflow skeleton with `quality` job**

Create `.github/workflows/ci-cd.yml`:

```yaml
name: CI/CD

on:
  push:
    branches: [master, product-development]
  pull_request:
    branches: [master, product-development]

concurrency:
  group: ci-cd-${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

env:
  CI: true
  NEXT_PUBLIC_SITE_URL: https://ci.whatsmyoffer.local
  NEXT_PUBLIC_SUPABASE_URL: https://ci-placeholder.supabase.co
  NEXT_PUBLIC_SUPABASE_ANON_KEY: ci-anon-key-not-real
  SUPABASE_URL: https://ci-placeholder.supabase.co
  SUPABASE_SERVICE_ROLE_KEY: ci-service-role-not-real
  STRIPE_SECRET_KEY: sk_test_ci_placeholder
  STRIPE_WEBHOOK_SECRET: whsec_ci_placeholder
  STRIPE_DECISION_PASS_PRICE_ID: price_ci_placeholder
  TRIGGER_SECRET_KEY: tr_dev_ci_placeholder
  TRIGGER_PROJECT_REF: proj_ci_placeholder
  GOOGLE_GENERATIVE_AI_API_KEY: ci-gemini-placeholder
  APIFY_TOKEN: ci-apify-placeholder
  API_NINJAS_KEY: ci-ninjas-placeholder

jobs:
  quality:
    name: Lint, test, typecheck, build
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: "20"
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Lint
        run: npm run lint

      - name: Unit & integration tests
        run: npm test

      - name: Typecheck
        run: npx tsc --noEmit

      - name: Production build
        run: npm run build
```

- [ ] **Step 2: Run the same steps locally**

Run locally (bash or PowerShell with env vars from "Verification commands" section):

```bash
npm ci && npm run lint && npm test && npx tsc --noEmit && npm run build
```

Expected: all commands exit 0. If `tsc --noEmit` fails because no `tsconfig` includes tests, check root `tsconfig.json` — fix only if the failure is pre-existing and blocks CI (minimal fix, report DONE_WITH_CONCERNS).

- [ ] **Step 3: Validate YAML**

Confirm file is valid YAML (no tabs, correct indentation). If `actionlint` is available:

```bash
actionlint .github/workflows/ci-cd.yml
```

If not available, skip and note in report.

- [ ] **Step 4: Commit**

```bash
git add .github/workflows/ci-cd.yml
git commit -m "ci: add quality gate workflow (lint, test, typecheck, build)"
```

**STOP.** Report Task 2 status before continuing to Task 3.

---

## Task 3: Add Vercel production deploy job (gated)

**Files:**
- Modify: `.github/workflows/ci-cd.yml` (append `deploy-vercel` job)

**Context:** Deploy runs only after `quality` succeeds on `master` push.

- [ ] **Step 1: Append `deploy-vercel` job to workflow**

Add this job to `.github/workflows/ci-cd.yml` (below `quality`):

```yaml
  deploy-vercel:
    name: Deploy to Vercel (production)
    needs: quality
    if: github.event_name == 'push' && github.ref == 'refs/heads/master'
    runs-on: ubuntu-latest
    timeout-minutes: 15
    env:
      VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
      VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: "20"
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Install Vercel CLI
        run: npm install --global vercel@latest

      - name: Pull Vercel environment
        run: vercel pull --yes --environment=production --token=${{ secrets.VERCEL_TOKEN }}

      - name: Build for Vercel
        run: vercel build --prod --token=${{ secrets.VERCEL_TOKEN }}

      - name: Deploy prebuilt output
        run: vercel deploy --prebuilt --prod --token=${{ secrets.VERCEL_TOKEN }}
```

- [ ] **Step 2: Verify job conditions in file**

Confirm:

- `needs: quality` is present
- `if:` restricts to `push` + `refs/heads/master` only
- PR events never run this job (even if quality passes)

- [ ] **Step 3: Commit**

```bash
git add .github/workflows/ci-cd.yml
git commit -m "ci: deploy Vercel production after quality gate on master"
```

**STOP.** Report Task 3 status. Note: full deploy cannot be tested without GitHub secrets — report DONE if YAML is correct.

---

## Task 4: Add Trigger.dev production deploy job (gated)

**Files:**
- Modify: `.github/workflows/ci-cd.yml` (append `deploy-trigger` job)

**Context:** Matches `docs/setup_guide.md` post-deploy step `npm run trigger:deploy`, but automated after quality gate.

- [ ] **Step 1: Append `deploy-trigger` job**

Add below `deploy-vercel`:

```yaml
  deploy-trigger:
    name: Deploy Trigger.dev (production)
    needs: quality
    if: github.event_name == 'push' && github.ref == 'refs/heads/master'
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: "20"
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Deploy Trigger.dev tasks
        env:
          TRIGGER_SECRET_KEY: ${{ secrets.TRIGGER_SECRET_KEY }}
          TRIGGER_PROJECT_REF: ${{ secrets.TRIGGER_PROJECT_REF }}
        run: npx trigger deploy
```

- [ ] **Step 2: Confirm deploy jobs are parallel after quality**

Both `deploy-vercel` and `deploy-trigger` should `needs: quality` but not depend on each other (parallel deploy is OK).

- [ ] **Step 3: Commit**

```bash
git add .github/workflows/ci-cd.yml
git commit -m "ci: deploy Trigger.dev after quality gate on master"
```

**STOP.** Report Task 4 status before continuing to Task 5.

---

## Task 5: Document CI/CD and GitHub secrets

**Files:**
- Create: `docs/implementation/CI_CD.md`
- Modify: `docs/setup_guide.md`

**Context:** Human must add secrets before first deploy succeeds.

- [ ] **Step 1: Create `docs/implementation/CI_CD.md`**

Create with this content (adjust only if workflow paths changed):

```markdown
# CI/CD — GitHub Actions

**Workflow:** `.github/workflows/ci-cd.yml`

## Pipeline

| Trigger | Jobs |
|---------|------|
| PR or push to `master` / `product-development` | `quality` (lint, test, typecheck, build) |
| Push to `master` only (after quality passes) | `deploy-vercel`, `deploy-trigger` |

Deploy jobs **never run** if `quality` fails.

## Required GitHub secrets

Repository → **Settings** → **Secrets and variables** → **Actions**:

| Secret | How to obtain |
|--------|----------------|
| `VERCEL_TOKEN` | [Vercel account tokens](https://vercel.com/account/tokens) |
| `VERCEL_ORG_ID` | Vercel project → Settings → General, or `vercel link` → `.vercel/project.json` |
| `VERCEL_PROJECT_ID` | Same as above |
| `TRIGGER_SECRET_KEY` | Trigger.dev dashboard → Production API key (`tr_prod_...`) |
| `TRIGGER_PROJECT_REF` | Trigger.dev project ref (`proj_...`) |

## Branch protection (recommended)

On `master`:

1. Require status check **Lint, test, typecheck, build** (the `quality` job name).
2. Require PR reviews before merge (optional).
3. Disable direct pushes if you want PR-only flow.

## Vercel auto-deploy

To avoid double deploys, either:

- Turn off Vercel Git auto-deploy for Production and let GitHub Actions deploy, **or**
- Keep Vercel previews on PRs but set Production deploy to Actions-only.

## Local parity

```bash
npm ci
npm run lint
npm test
npx tsc --noEmit
npm run build
```

See dummy CI env vars in the workflow file `env:` block.
```

- [ ] **Step 2: Add section to `docs/setup_guide.md`**

After the `## 8. Vercel (deployment)` section (before `## Optional providers`), insert:

```markdown
## 8b. GitHub Actions CI/CD

After the repo is on GitHub, configure Actions secrets and branch protection. Full reference: [`docs/implementation/CI_CD.md`](implementation/CI_CD.md).

**Minimum secrets before first `master` deploy:**

- `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`
- `TRIGGER_SECRET_KEY` (production), `TRIGGER_PROJECT_REF`

Push to `master` runs lint → test → build; deploy runs only if all pass.
```

- [ ] **Step 3: Commit**

```bash
git add docs/implementation/CI_CD.md docs/setup_guide.md
git commit -m "docs: add GitHub Actions CI/CD setup guide"
```

**STOP.** Report Task 5 status before continuing to Task 6.

---

## Task 6: Update AGENTS.md and final verification

**Files:**
- Modify: `AGENTS.md`

- [ ] **Step 1: Add CI/CD bullet to AGENTS.md**

Under `## 5. Command Quick-Reference`, after the Gemini section and before RTK, add:

```markdown
### CI/CD (GitHub Actions)
- Workflow: `.github/workflows/ci-cd.yml`
- Docs: [`docs/implementation/CI_CD.md`](docs/implementation/CI_CD.md)
- Local parity: `npm ci && npm run lint && npm test && npx tsc --noEmit && npm run build`
```

- [ ] **Step 2: Run full local quality suite**

With CI dummy env vars set, run:

```bash
npm ci && npm run lint && npm test && npx tsc --noEmit && npm run build
```

Expected: exit code 0 for all.

- [ ] **Step 3: Commit**

```bash
git add AGENTS.md
git commit -m "docs: link AGENTS.md to CI/CD workflow"
```

**STOP.** Report Task 6 status.

---

## Final verification (after last task)

```bash
npm ci
npm run lint
npm test
npx tsc --noEmit
npm run build
```

Review `.github/workflows/ci-cd.yml`:

- [ ] `deploy-vercel` and `deploy-trigger` both have `needs: quality`
- [ ] Deploy jobs have `if: github.event_name == 'push' && github.ref == 'refs/heads/master'`
- [ ] No secrets or real API keys committed

Report summary. Do not claim GitHub deploy succeeded unless workflow ran on GitHub with secrets configured.

## Definition of done

- [ ] `.npmrc` enables `npm ci`
- [ ] CI runs lint, test, typecheck, build on PR/push
- [ ] Production deploy (Vercel + Trigger) only on `master` push after quality passes
- [ ] Docs explain required GitHub secrets and branch protection
- [ ] No changes to frozen marketing surface or unrelated app code

# END COPY
