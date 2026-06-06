/**
 * Trigger.dev project configuration blueprint for What's My Offer.
 *
 * Copy to repo root as `trigger.config.ts` during Task 10 implementation.
 *
 * Skills (read before implementing):
 * - .agents/skills/trigger-setup/SKILL.md
 * - .agents/skills/trigger-config/SKILL.md
 * - .agents/skills/trigger-tasks/SKILL.md
 * - .agents/skills/trigger-cost-savings/SKILL.md
 *
 * @see docs/implementation/TRIGGER_TASKS.ts
 * @see docs/implementation/SKILLS.md
 */
import { defineConfig } from "@trigger.dev/sdk";

export default defineConfig({
  project: process.env.TRIGGER_PROJECT_REF ?? "proj_REPLACE_ME",
  dirs: ["./trigger"],
  runtime: "node",
  logLevel: "info",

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
      // Add when using Prisma (optional — WMO uses Supabase SQL migrations):
      // prismaExtension({ schema: "prisma/schema.prisma", migrate: true }),

      // Add if enrichment scrapers need headless browser in tasks:
      // playwright({ browsers: ["chromium"] }),

      // Sync Vercel/Supabase/Stripe/AI keys into Trigger.dev deploy:
      // syncEnvVars({ projectRef: process.env.TRIGGER_PROJECT_REF }),
    ],
  },
});
