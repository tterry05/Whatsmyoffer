import { existsSync, readFileSync } from "node:fs";
import { defineConfig } from "@trigger.dev/sdk";
import { syncEnvVars } from "@trigger.dev/build/extensions/core";

const TRIGGER_WORKER_ENV_KEYS = [
  "SUPABASE_SERVICE_ROLE_KEY",
  "NEXT_PUBLIC_SUPABASE_URL",
  "GOOGLE_GENERATIVE_AI_API_KEY",
  "API_NINJAS_KEY",
  "APIFY_TOKEN",
  "BLS_API_KEY",
  "FBI_CRIME_API_KEY",
  "EPA_AIRNOW_API_KEY",
  "FINNHUB_API_KEY",
  "GOOGLE_MAPS_API_KEY",
  "LOG_LEVEL",
] as const;

function parseEnvFile(content: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}

function loadLocalEnvFiles(): Record<string, string> {
  const merged: Record<string, string> = {};
  for (const file of [".env", ".env.local"]) {
    if (!existsSync(file)) continue;
    Object.assign(merged, parseEnvFile(readFileSync(file, "utf-8")));
  }
  return merged;
}

export default defineConfig({
  project: process.env.TRIGGER_PROJECT_REF!,
  dirs: ["./trigger"],
  runtime: "node-22",
  logLevel: "info",
  maxDuration: 900,
  retries: {
    enabledInDev: false,
    default: {
      maxAttempts: 3,
      minTimeoutInMs: 1_000,
      maxTimeoutInMs: 30_000,
      factor: 2,
    },
  },
  build: {
    extensions: [
      syncEnvVars(async () => {
        const merged = loadLocalEnvFiles();
        return TRIGGER_WORKER_ENV_KEYS.flatMap((name) => {
          const value = merged[name];
          return value ? [{ name, value }] : [];
        });
      }),
    ],
  },
});
