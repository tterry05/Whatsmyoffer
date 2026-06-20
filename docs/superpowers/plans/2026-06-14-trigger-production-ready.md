# Trigger.dev Production Readiness Implementation Plan

> **⚠️ SUPERSEDED (2026-06-14):** This plan assumed **removing API Ninjas** in favor of IRS + BEA RPP. The product direction changed to **API Ninjas premium + cache-first** (29 sources, tier-1 cron does not bulk-call Ninjas). Implemented: `node-22` runtime, `ws` dep, prod deploy `proj_vtgennzccqhsbczjmiiq`. **Still valid from this plan:** CI `deploy-trigger`, `syncEnvVars` hardening, Trigger Realtime progress UI. **Invalid:** Tasks 1–3 (remove API Ninjas). See [`docs/CURRENT_STATE.html`](../CURRENT_STATE.html) and [`docs/STATUS.md`](../STATUS.md).

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Trigger.dev fully production-ready by replacing API Ninjas with free IRS + state tax and BEA RPP COL sources, hardening config/tasks for CI deploy, and shipping live report progress via Trigger Realtime.

**Architecture:** Tier-1 cron (`refresh-enrichment-cache`) ingests BEA Regional Price Parities and static IRS/state tax tables into `enrichment_cache`; `ProductionEnrichmentProvider` reads cache-first with no live API Ninjas calls. Trigger workers run on `node-22`, env vars sync from GitHub Actions secrets on deploy. Report UI replaces 4s polling with `@trigger.dev/react-hooks` fed by scoped public tokens from a server API route.

**Decisions (locked):**
- Replace API Ninjas entirely (no premium tier)
- COL via BEA RPP monthly bulk ingest
- Deploy Trigger on merge to `master` via GitHub Actions
- Add Realtime progress UI for report generation
- Prod-only Trigger environment (local `trigger dev` for development)

**Tech stack:** Trigger.dev v4.4.6 (`@trigger.dev/sdk`, `@trigger.dev/build`, `@trigger.dev/react-hooks`), Next.js 16, Supabase, Vitest, GitHub Actions.

**Skill alignment (read before implementing):**

| Skill | Applied in this plan |
|-------|----------------------|
| `trigger-setup` | `trigger/` exports, `trigger dev`, task registration |
| `trigger-config` | `node-22`, `syncEnvVars` from CI env, `onFailure` lifecycle |
| `trigger-tasks` | `schemaTask`, `AbortTaskRunError`, `catchError`, queues, schedules, idempotency |
| `trigger-realtime` | `auth.createPublicToken`, `useRealtimeRun`, metadata progress |
| `trigger-agents` | Orchestrator-workers in `run-full-enrichment` + hard-fail taxonomy |
| `trigger-cost-savings` | `maxDuration`, queue concurrency, no retry on permanent source errors |

**Prerequisites:** Trigger prod deploy version `20260614.5+`, project ref `proj_vtgennzccqhsbczjmiiq`, MCP deploy requires explicit `projectRef` + `environment: "prod"` on Windows.

---

## File map

| Area | Create | Modify | Delete |
|------|--------|--------|--------|
| Tax (replace Ninjas) | `lib/enrichment/sources/irs-federal-tax.ts`, `lib/enrichment/sources/state-income-tax.ts`, `lib/enrichment/reference/irs-federal-brackets-2026.json`, `lib/enrichment/reference/state-income-tax-2026.json` | `lib/enrichment/tier1-refresh.ts`, `lib/enrichment/production-provider.ts` | `lib/enrichment/api-ninjas.ts` |
| COL (BEA RPP) | `lib/enrichment/sources/bea-rpp.ts`, `lib/enrichment/ingest/bea-rpp-ingest.ts`, `tests/unit/enrichment/bea-rpp.test.ts` | `lib/enrichment/tier1-refresh.ts`, `lib/enrichment/production-provider.ts` | — |
| Source registry | — | `lib/enrichment/source-registry.ts`, `lib/sources/source-catalog.ts` | `api-ninjas-*` entries |
| Env | — | `lib/env.ts`, `.env.example`, `docs/implementation/ENV_VARS.md`, `trigger.config.ts` | `API_NINJAS_KEY` everywhere |
| Trigger config | — | `trigger.config.ts` | local-only `syncEnvVars` |
| Trigger tasks | — | `trigger/generate-full-report.ts`, `trigger/fetch-enrichment-category.ts`, `trigger/refresh-enrichment-cache.ts` | — |
| Realtime UI | `app/api/trigger/public-token/route.ts`, `components/workspace/ReportGenerationProgress.tsx` | `components/workspace/ReportGenerationPoller.tsx`, workspace page | — |
| CI/CD | `.github/workflows/ci-cd.yml`, `.npmrc` | `package.json` (add `@trigger.dev/react-hooks`) | — |
| Docs | — | `docs/SETUP_GUIDE.md`, `docs/LAUNCH_CHECKLIST.md`, `AGENTS.md` | API Ninjas signup steps |

---

## Task 1: IRS federal + state income tax sources (replace API Ninjas tax)

**Files:**
- Create: `lib/enrichment/reference/irs-federal-brackets-2026.json`
- Create: `lib/enrichment/reference/state-income-tax-2026.json`
- Create: `lib/enrichment/sources/irs-federal-tax.ts`
- Create: `lib/enrichment/sources/state-income-tax.ts`
- Create: `tests/unit/enrichment/income-tax-sources.test.ts`
- Modify: `lib/enrichment/tier1-refresh.ts`
- Modify: `lib/enrichment/production-provider.ts`

- [ ] **Step 1: Write failing tests**

```typescript
// tests/unit/enrichment/income-tax-sources.test.ts
import { describe, expect, it } from "vitest";
import { computeFederalEffectiveRate } from "@/lib/enrichment/sources/irs-federal-tax";
import { computeStateEffectiveRate } from "@/lib/enrichment/sources/state-income-tax";

describe("irs-federal-tax", () => {
  it("computes progressive federal effective rate for $120k single", () => {
    const rate = computeFederalEffectiveRate({
      income: 120_000,
      filingStatus: "single",
      year: 2026,
    });
    expect(rate).toBeGreaterThan(0.15);
    expect(rate).toBeLessThan(0.25);
  });
});

describe("state-income-tax", () => {
  it("returns 0 for TX (no income tax)", () => {
    expect(computeStateEffectiveRate({ state: "TX", income: 120_000, year: 2026 })).toBe(0);
  });

  it("returns positive rate for CA", () => {
    const rate = computeStateEffectiveRate({ state: "CA", income: 120_000, year: 2026 });
    expect(rate).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
npm test -- tests/unit/enrichment/income-tax-sources.test.ts
```

- [ ] **Step 3: Add reference JSON**

`irs-federal-brackets-2026.json` — IRS Rev. Proc. brackets for `single` and `married` (copy from [IRS inflation adjustments](https://www.irs.gov/newsroom/irs-provides-tax-inflation-adjustments-for-tax-year-2026)):

```json
{
  "year": 2026,
  "single": [
    { "rate": 0.1, "min": 0, "max": 12400 },
    { "rate": 0.12, "min": 12400, "max": 50400 },
    { "rate": 0.22, "min": 50400, "max": 105700 },
    { "rate": 0.24, "min": 105700, "max": 201775 },
    { "rate": 0.32, "min": 201775, "max": 256225 },
    { "rate": 0.35, "min": 256225, "max": 640600 },
    { "rate": 0.37, "min": 640600, "max": null }
  ],
  "married": []
}
```

`state-income-tax-2026.json` — per-state model from [Tax Foundation state individual income tax rates](https://taxfoundation.org/data/all/state/state-income-tax-rates/) (flat rate or bracket array). Include all 50 states + DC; `type: "none"` for TX, FL, WA, etc.

- [ ] **Step 4: Implement sources**

```typescript
// lib/enrichment/sources/irs-federal-tax.ts
import brackets2026 from "@/lib/enrichment/reference/irs-federal-brackets-2026.json";

export function computeFederalEffectiveRate(input: {
  income: number;
  filingStatus: "single" | "married";
  year: number;
}): number {
  const table = brackets2026 as {
    single: { rate: number; min: number; max: number | null }[];
    married: { rate: number; min: number; max: number | null }[];
  };
  const brackets = input.filingStatus === "married" ? table.married : table.single;
  let tax = 0;
  for (const b of brackets) {
    const max = b.max ?? input.income;
    if (input.income <= b.min) break;
    tax += (Math.min(input.income, max) - b.min) * b.rate;
  }
  return input.income > 0 ? tax / input.income : 0;
}
```

```typescript
// lib/enrichment/sources/state-income-tax.ts
import stateTable from "@/lib/enrichment/reference/state-income-tax-2026.json";

export function computeStateEffectiveRate(input: {
  state: string;
  income: number;
  year: number;
}): number {
  const row = (stateTable as Record<string, { type: string; rate?: number; brackets?: { rate: number; min: number; max: number | null }[] }>)[
    input.state.toUpperCase()
  ];
  if (!row || row.type === "none") return 0;
  if (row.type === "flat" && row.rate != null) return row.rate;
  if (row.type === "brackets" && row.brackets) {
    let tax = 0;
    for (const b of row.brackets) {
      const max = b.max ?? input.income;
      if (input.income <= b.min) break;
      tax += (Math.min(input.income, max) - b.min) * b.rate;
    }
    return input.income > 0 ? tax / input.income : 0;
  }
  return 0;
}

export function computeTotalEffectiveTaxRate(input: {
  state: string;
  income: number;
  filingStatus?: "single" | "married";
  year?: number;
}): number {
  const year = input.year ?? 2026;
  const filingStatus = input.filingStatus ?? "single";
  const federal = computeFederalEffectiveRate({ income: input.income, filingStatus, year });
  const state = computeStateEffectiveRate({ state: input.state, income: input.income, year });
  return federal + state;
}
```

- [ ] **Step 5: Wire tier1-refresh tax loop** — replace `fetchStateIncomeTax` with `computeTotalEffectiveTaxRate`; write cache with `provider: "irs-state-tax"` and payload `{ totalEffectiveTaxRate, federalRate, stateRate }`.

- [ ] **Step 6: Wire production-provider tax** — cache read unchanged; live fallback calls `computeTotalEffectiveTaxRate` instead of API Ninjas.

- [ ] **Step 7: Run tests — expect PASS**

```bash
npm test -- tests/unit/enrichment/income-tax-sources.test.ts
```

- [ ] **Step 8: Commit**

```bash
git add lib/enrichment/sources/irs-federal-tax.ts lib/enrichment/sources/state-income-tax.ts lib/enrichment/reference/ tests/unit/enrichment/income-tax-sources.test.ts lib/enrichment/tier1-refresh.ts lib/enrichment/production-provider.ts
git commit -m "feat: replace API Ninjas tax with IRS federal + state reference tables"
```

---

## Task 2: BEA Regional Price Parities ingest (replace API Ninjas COL)

**Files:**
- Create: `lib/enrichment/sources/bea-rpp.ts`
- Create: `lib/enrichment/ingest/bea-rpp-ingest.ts`
- Create: `tests/unit/enrichment/bea-rpp.test.ts`
- Modify: `lib/enrichment/tier1-refresh.ts`
- Modify: `lib/enrichment/production-provider.ts`

**Data source:** [BEA Regional Price Parities](https://www.bea.gov/data/prices-inflation/regional-price-parities-state-and-metro-area) — free bulk download. RPP index where US average = 100 maps directly to existing `colIndex` math in `lib/math/adjusted-value.ts`.

- [ ] **Step 1: Write failing test**

```typescript
// tests/unit/enrichment/bea-rpp.test.ts
import { describe, expect, it, vi } from "vitest";
import { parseBeaRppCsv, resolveColIndex } from "@/lib/enrichment/sources/bea-rpp";

const SAMPLE_CSV = `GeoFIPS,GeoName,Year,RPP
06037,Los Angeles-Long Beach-Anaheim CA (MSA),2023,115.2
48000,Texas,2023,94.1
`;

describe("bea-rpp", () => {
  it("parses RPP rows from BEA CSV", () => {
    const rows = parseBeaRppCsv(SAMPLE_CSV);
    expect(rows).toHaveLength(2);
    expect(rows[0]?.rpp).toBe(115.2);
  });

  it("resolves metro then state fallback", () => {
    const index = resolveColIndex(
      { city: "Los Angeles", state: "CA" },
      [
        { geoName: "Los Angeles-Long Beach-Anaheim CA (MSA)", state: "CA", rpp: 115.2 },
        { geoName: "California", state: "CA", rpp: 112.0 },
      ]
    );
    expect(index).toBe(115.2);
  });
});
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
npm test -- tests/unit/enrichment/bea-rpp.test.ts
```

- [ ] **Step 3: Implement BEA client + resolver**

`lib/enrichment/sources/bea-rpp.ts`:
- `fetchBeaRppDataset()` — `fetch` BEA open data URL (or download link from SETUP_GUIDE §5 once documented); cache parsed rows in memory for task run
- `parseBeaRppCsv(csv: string)` — parse GeoName, state FIPS, RPP
- `resolveColIndex({ city, state }, rows)` — fuzzy match city to MSA name (normalize, strip punctuation); fallback to state-level RPP row

`lib/enrichment/ingest/bea-rpp-ingest.ts`:
- `ingestBeaRppForLocations(locations: { city: string; state: string }[])` — fetch once, resolve each location, return `{ colIndex, geoName, rppYear }`

- [ ] **Step 4: Wire tier1-refresh COL loop** — replace `fetchCityCostOfLiving` try/catch with `ingestBeaRppForLocations`; write cache with `provider: "bea-rpp"`, remove `tier1_col_refresh_skipped` warn-only path for 404.

- [ ] **Step 5: Wire production-provider COL** — cache miss calls `ingestBeaRppForLocations([{ city, state }])` single-location resolve (no live API Ninjas).

- [ ] **Step 6: Run tests — expect PASS**

```bash
npm test -- tests/unit/enrichment/bea-rpp.test.ts
```

- [ ] **Step 7: Commit**

```bash
git commit -m "feat: replace API Ninjas COL with BEA Regional Price Parities ingest"
```

---

## Task 3: Remove API Ninjas from registry, env, and docs

**Files:**
- Delete: `lib/enrichment/api-ninjas.ts`
- Modify: `lib/enrichment/source-registry.ts`, `lib/sources/source-catalog.ts`, `lib/env.ts`, `.env.example`, `docs/implementation/ENV_VARS.md`, `docs/SETUP_GUIDE.md`, `AGENTS.md`
- Modify: `tests/unit/enrichment/low-level-provider-logging.test.ts` (delete or repoint)
- Modify: all tests referencing `api-ninjas-tax` / `api-ninjas-col` provider ids

- [ ] **Step 1: Update source registry**

Replace registry entries:

```typescript
{ id: "irs-federal-tax", tier: 1, cost: "free", category: "tax" },
{ id: "state-income-tax", tier: 1, cost: "free", category: "tax" },
{ id: "bea-rpp", tier: 1, cost: "free", category: "cost_of_living" },
```

Remove `api-ninjas-tax` and `api-ninjas-col`.

- [ ] **Step 2: Remove `API_NINJAS_KEY` from `lib/env.ts`**, `.env.example`, `ENV_VARS.md`, `trigger.config.ts` `TRIGGER_WORKER_ENV_KEYS`.

- [ ] **Step 3: Update source catalog** — add BEA + IRS/Tax Foundation URLs; remove API Ninjas entries.

- [ ] **Step 4: Fix tests** — update `build-snapshot.test.ts`, `build-sourced-claims.test.ts` to expect `irs-state-tax` / `bea-rpp` provider ids.

- [ ] **Step 5: Run full test suite**

```bash
npm test
```

Expected: all pass, zero references to `api-ninjas` in `lib/` (grep check).

- [ ] **Step 6: Commit**

```bash
git commit -m "chore: remove API Ninjas dependency and update source catalog"
```

---

## Task 4: Harden `trigger.config.ts` for CI deploy (trigger-config skill)

**Files:**
- Modify: `trigger.config.ts`
- Create: `lib/trigger/sync-worker-env.ts` (extract env loading for testability)
- Create: `tests/unit/trigger/sync-worker-env.test.ts`

**Problem:** Current `syncEnvVars` reads `.env` / `.env.local` only — GitHub Actions has no local files; last deploy synced 1/11 vars.

- [ ] **Step 1: Write failing test**

```typescript
// tests/unit/trigger/sync-worker-env.test.ts
import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { resolveTriggerWorkerEnv } from "@/lib/trigger/sync-worker-env";

describe("resolveTriggerWorkerEnv", () => {
  const orig = process.env;

  beforeEach(() => {
    process.env = { ...orig, SUPABASE_SERVICE_ROLE_KEY: "from-ci" };
  });

  afterEach(() => {
    process.env = orig;
  });

  it("prefers process.env when CI=true", () => {
    process.env.CI = "true";
    const vars = resolveTriggerWorkerEnv({ localFiles: {} });
    expect(vars).toContainEqual({ name: "SUPABASE_SERVICE_ROLE_KEY", value: "from-ci" });
  });
});
```

- [ ] **Step 2: Implement `resolveTriggerWorkerEnv`**

```typescript
// lib/trigger/sync-worker-env.ts
export const TRIGGER_WORKER_ENV_KEYS = [
  "SUPABASE_SERVICE_ROLE_KEY",
  "NEXT_PUBLIC_SUPABASE_URL",
  "GOOGLE_GENERATIVE_AI_API_KEY",
  "APIFY_TOKEN",
  "BLS_API_KEY",
  "FBI_CRIME_API_KEY",
  "EPA_AIRNOW_API_KEY",
  "FINNHUB_API_KEY",
  "GOOGLE_MAPS_API_KEY",
  "LOG_LEVEL",
] as const;

export function resolveTriggerWorkerEnv(input: {
  localFiles: Record<string, string>;
}): { name: string; value: string }[] {
  const useCi = process.env.CI === "true";
  return TRIGGER_WORKER_ENV_KEYS.flatMap((name) => {
    const value = useCi
      ? process.env[name]?.trim()
      : (input.localFiles[name] ?? process.env[name])?.trim();
    return value ? [{ name, value }] : [];
  });
}
```

- [ ] **Step 3: Update `trigger.config.ts`**

Keep `runtime: "node-22"`, `maxDuration: 900`. Replace inline env parsing with:

```typescript
import { resolveTriggerWorkerEnv, TRIGGER_WORKER_ENV_KEYS } from "@/lib/trigger/sync-worker-env";

build: {
  extensions: [
    syncEnvVars(async () => resolveTriggerWorkerEnv({ localFiles: loadLocalEnvFiles() })),
  ],
},
```

Add lifecycle hook per trigger-config skill:

```typescript
import { defineConfig } from "@trigger.dev/sdk";

export default defineConfig({
  // ...existing...
  onFailure: async ({ payload, error, ctx }) => {
    console.error("trigger_task_failed", {
      taskId: ctx.task.id,
      runId: ctx.run.id,
      error: error instanceof Error ? error.message : String(error),
    });
  },
});
```

- [ ] **Step 4: Run tests + build**

```bash
npm test -- tests/unit/trigger/sync-worker-env.test.ts
npm run build
```

- [ ] **Step 5: Commit**

```bash
git commit -m "fix: sync Trigger worker env from CI secrets and add onFailure hook"
```

---

## Task 5: Task hardening — schemaTask, catchError, permanent failures (trigger-tasks + cost-savings)

**Files:**
- Modify: `trigger/generate-full-report.ts`
- Modify: `trigger/fetch-enrichment-category.ts`
- Modify: `trigger/refresh-enrichment-cache.ts`
- Modify: `tests/unit/trigger/offer-tasks.test.ts`

- [ ] **Step 1: Migrate `generate-full-report` to `schemaTask`**

```typescript
import { AbortTaskRunError, metadata, schemaTask, tags } from "@trigger.dev/sdk";
import { z } from "zod";

const FullReportPayloadSchema = z.object({
  workspaceId: z.string().uuid(),
  reportRunId: z.string().uuid(),
  userId: z.string().uuid(),
  decisionPassId: z.string().uuid(),
  inputVersion: z.number().int().positive(),
});

export const generateFullReportTask = schemaTask({
  id: "generate-full-report",
  schema: FullReportPayloadSchema,
  maxDuration: 900,
  retry: { maxAttempts: 2, factor: 2, minTimeoutInMs: 2_000, maxTimeoutInMs: 30_000 },
  catchError: async ({ error }) => {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes("Workspace not found") || msg.includes("quota must remain unchanged")) {
      throw new AbortTaskRunError(msg);
    }
    return undefined;
  },
  run: async (payload, { ctx }) => {
    const triggerRunId = ctx.run.id;
    // ...existing body without `as any` on ctx...
  },
});
```

- [ ] **Step 2: Add `metadata` + `catchError` to `fetch-enrichment-category`**

Permanent source errors (missing reference data for unknown state) → `AbortTaskRunError` so retries don't burn compute (trigger-cost-savings § Step 1 item 3).

- [ ] **Step 3: Add metadata to `refresh-enrichment-cache` schedule**

```typescript
metadata.set("step", "tier1_refresh").set("scheduledAt", payload.timestamp.toISOString());
```

Return row counts in metadata: `metadata.set("taxRows", result.taxRows)` etc.

- [ ] **Step 4: Verify queue concurrency unchanged**

`trigger/queues.ts`: `wmo-enrichment` concurrency 5, `wmo-ai-generation` concurrency 3 — document in comment that BEA ingest is CPU-light (no machine upgrade needed).

- [ ] **Step 5: Run tests**

```bash
npm test -- tests/unit/trigger
```

- [ ] **Step 6: Commit**

```bash
git commit -m "refactor: harden trigger tasks with schemaTask and AbortTaskRunError"
```

---

## Task 6: Trigger Realtime progress UI (trigger-realtime skill)

**Files:**
- Create: `app/api/trigger/public-token/route.ts`
- Create: `components/workspace/ReportGenerationProgress.tsx`
- Modify: `components/workspace/ReportGenerationPoller.tsx` (replace or delegate)
- Modify: `app/(app)/workspace/[workspaceId]/page.tsx`
- Modify: `lib/trigger/dispatch.ts`
- Modify: `package.json` — add `"@trigger.dev/react-hooks": "4.4.6"`

- [ ] **Step 1: Install dependency**

```bash
npm install @trigger.dev/react-hooks@4.4.6 --legacy-peer-deps
```

- [ ] **Step 2: Store `triggerRunId` on report run when dispatching**

In `lib/trigger/dispatch.ts`, after `tasks.trigger`, persist `trigger_run_id` on `report_runs` row (add column if missing — check schema first; if no column, store in existing `metadata` jsonb on report_runs or pass run id via tag subscription).

Preferred: add `trigger_run_id text` to `report_runs` in schema migration (pre-launch: edit `docs/implementation/schema/supabase-schema-migration.sql` + reset).

- [ ] **Step 3: Create public token API route**

```typescript
// app/api/trigger/public-token/route.ts
import { auth } from "@trigger.dev/sdk";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { runId } = (await request.json()) as { runId: string };
  if (!runId) return NextResponse.json({ error: "runId required" }, { status: 400 });

  // Verify user owns this run via report_runs.trigger_run_id + RLS
  const { data: report } = await supabase
    .from("report_runs")
    .select("id, workspace_id")
    .eq("trigger_run_id", runId)
    .single();
  if (!report) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const token = await auth.createPublicToken({
    scopes: { read: { runs: [runId] } },
    expirationTime: "1h",
  });

  return NextResponse.json({ token });
}
```

- [ ] **Step 4: Build `ReportGenerationProgress` client component**

```tsx
"use client";
import { useEffect, useState } from "react";
import { useRealtimeRun } from "@trigger.dev/react-hooks";
import { useRouter } from "next/navigation";

export function ReportGenerationProgress({
  triggerRunId,
  reportRunId,
}: {
  triggerRunId: string;
  reportRunId: string;
}) {
  const router = useRouter();
  const [accessToken, setAccessToken] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/trigger/public-token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ runId: triggerRunId }),
    })
      .then((r) => r.json())
      .then((d) => setAccessToken(d.token));
  }, [triggerRunId]);

  const { run } = useRealtimeRun(triggerRunId, { accessToken: accessToken ?? undefined, enabled: !!accessToken });

  useEffect(() => {
    if (run?.status === "COMPLETED") router.refresh();
  }, [run?.status, router]);

  if (!run) return <p className="text-sm text-brand-teal">Starting report…</p>;

  const progress = typeof run.metadata?.progress === "number" ? run.metadata.progress : 0;
  const step = typeof run.metadata?.step === "string" ? run.metadata.step : "running";

  return (
    <div className="mt-3">
      <p className="text-sm text-brand-teal capitalize">{step.replace("_", " ")} — {Math.round(progress)}%</p>
      <div className="mt-1 h-2 w-full rounded bg-gray-200">
        <div className="h-2 rounded bg-brand-teal transition-all" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Replace `ReportGenerationPoller` usage** in workspace page — pass `triggerRunId` when status is `queued`/`running`; keep poller as fallback only if `triggerRunId` is null.

- [ ] **Step 6: Manual smoke** — start report locally with `trigger dev`, confirm progress bar updates without 4s refresh loop.

- [ ] **Step 7: Commit**

```bash
git commit -m "feat: add Trigger Realtime report progress UI"
```

---

## Task 7: GitHub Actions — deploy Trigger on merge to master

**Files:**
- Create: `.github/workflows/ci-cd.yml`
- Create: `.npmrc` with `legacy-peer-deps=true`
- Modify: `docs/plans/2026-06-07-github-actions-ci-cd.md` (add note: implemented)

Follow locked architecture from `docs/plans/2026-06-07-github-actions-ci-cd.md`:

- [ ] **Step 1: Create `.npmrc`**

```
legacy-peer-deps=true
```

- [ ] **Step 2: Create workflow**

```yaml
# .github/workflows/ci-cd.yml
name: CI/CD

on:
  push:
    branches: [master, product-development]
  pull_request:
    branches: [master, product-development]

jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "22"
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm test
        env:
          NODE_ENV: test
      - run: npx tsc --noEmit
      - run: npm run build
        env:
          NODE_ENV: production
          NEXT_PUBLIC_SUPABASE_URL: https://placeholder.supabase.co
          NEXT_PUBLIC_SUPABASE_ANON_KEY: placeholder
          NEXT_PUBLIC_SITE_URL: https://whatsmyoffer.app

  deploy-trigger:
    needs: quality
    if: github.event_name == 'push' && github.ref == 'refs/heads/master'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "22"
          cache: npm
      - run: npm ci
      - run: npx trigger.dev@4.4.6 deploy --env prod
        env:
          CI: "true"
          TRIGGER_ACCESS_TOKEN: ${{ secrets.TRIGGER_ACCESS_TOKEN }}
          TRIGGER_PROJECT_REF: ${{ secrets.TRIGGER_PROJECT_REF }}
          SUPABASE_SERVICE_ROLE_KEY: ${{ secrets.SUPABASE_SERVICE_ROLE_KEY }}
          NEXT_PUBLIC_SUPABASE_URL: ${{ secrets.NEXT_PUBLIC_SUPABASE_URL }}
          GOOGLE_GENERATIVE_AI_API_KEY: ${{ secrets.GOOGLE_GENERATIVE_AI_API_KEY }}
          APIFY_TOKEN: ${{ secrets.APIFY_TOKEN }}
          BLS_API_KEY: ${{ secrets.BLS_API_KEY }}
          FBI_CRIME_API_KEY: ${{ secrets.FBI_CRIME_API_KEY }}
          EPA_AIRNOW_API_KEY: ${{ secrets.EPA_AIRNOW_API_KEY }}
          FINNHUB_API_KEY: ${{ secrets.FINNHUB_API_KEY }}
          GOOGLE_MAPS_API_KEY: ${{ secrets.GOOGLE_MAPS_API_KEY }}
          LOG_LEVEL: info
```

**GitHub secrets to add:** `TRIGGER_ACCESS_TOKEN` (from Trigger.dev dashboard → Personal Access Token), plus all worker env keys above. Remove `API_NINJAS_KEY` secret if present.

- [ ] **Step 3: Document secrets in `docs/SETUP_GUIDE.md` § deploy**

- [ ] **Step 4: Commit**

```bash
git commit -m "ci: deploy Trigger.dev to prod on merge to master"
```

---

## Task 8: Post-deploy verification and cost audit (verification-before-completion + trigger-cost-savings)

**Files:**
- Modify: `docs/LAUNCH_CHECKLIST.md`

- [ ] **Step 1: Run local verification gate**

```bash
npm test
npm run build
```

Expected: 236+ tests pass, clean build.

- [ ] **Step 2: Deploy manually once to validate CI env sync** (before merging workflow)

```bash
npx trigger.dev@4.4.6 deploy --env prod --env-file .env.local
```

Confirm deploy log: `Synced 10` env vars (not 1).

- [ ] **Step 3: Trigger `refresh-enrichment-cache` via MCP or dashboard**

Use MCP with explicit params:

```
projectRef: proj_vtgennzccqhsbczjmiiq
environment: prod
taskId: refresh-enrichment-cache
```

Expected output includes `colRows > 0` and `taxRows > 0`.

- [ ] **Step 4: Cost audit (static + MCP)**

Static checklist per trigger-cost-savings:
- All 8 tasks have `maxDuration` ✓
- No `large-1x` machines unless justified
- `AbortTaskRunError` on quota/workspace failures ✓
- Monthly cron only (not daily) ✓
- Queue concurrency ≤ API rate limits

MCP (if available): `list_runs` last 7d — confirm `refresh-enrichment-cache` duration < 5 min, no repeated failures.

- [ ] **Step 5: Update LAUNCH_CHECKLIST.md**

Add items:
- [ ] `refresh-enrichment-cache` shows `colRows > 0` after BEA ingest
- [ ] Report progress bar works without manual refresh
- [ ] GitHub Actions `deploy-trigger` job green on master
- [ ] No `API_NINJAS_KEY` in Vercel or Trigger dashboards

- [ ] **Step 6: Commit**

```bash
git commit -m "docs: update launch checklist for trigger production readiness"
```

---

## Self-review (spec coverage)

| Requirement | Task |
|-------------|------|
| Replace API Ninjas tax | Task 1 |
| BEA RPP COL | Task 2 |
| Remove API_NINJAS_KEY | Task 3 |
| CI env sync fix | Task 4 |
| node-22 runtime | Already done; Task 4 preserves |
| schemaTask + AbortTaskRunError | Task 5 |
| Realtime UI | Task 6 |
| GitHub Actions deploy | Task 7 |
| Verification + cost audit | Task 8 |
| Source registry 20 sources (swap ids) | Task 3 |
| Orchestrator-workers pattern | Existing `run-full-enrichment` — no change needed |
| MCP Windows projectRef workaround | Documented in Task 8 |

---

## Execution handoff

**Plan saved to `docs/superpowers/plans/2026-06-14-trigger-production-ready.md`.**

**Two execution options:**

1. **Subagent-Driven (recommended)** — dispatch a fresh subagent per task with two-stage review between tasks
2. **Inline Execution** — run tasks sequentially in this session with checkpoints after Tasks 2, 4, 6, and 8

Which approach do you want?
