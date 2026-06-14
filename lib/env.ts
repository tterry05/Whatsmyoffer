import { z } from "zod";

export class ConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigurationError";
  }
}

const siteUrlSchema = z.string().url().default("https://whatsmyoffer.app");
const supabaseUrlSchema = z.string().url();
const nonEmptySchema = z.string().min(1);

function isTestRuntime(): boolean {
  return process.env.NODE_ENV === "test" || process.env.VITEST === "true";
}

function requireValue(name: string, value: string | undefined): string {
  if (isTestRuntime()) {
    return value ?? `test-${name}`;
  }
  const parsed = nonEmptySchema.safeParse(value?.trim());
  if (!parsed.success) {
    throw new ConfigurationError(`Missing required environment variable: ${name}`);
  }
  return parsed.data;
}

function optionalValue(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export const env = {
  get NEXT_PUBLIC_SITE_URL(): string {
    const val = process.env.NEXT_PUBLIC_SITE_URL || "https://whatsmyoffer.app";
    return siteUrlSchema.parse(val);
  },
  get NEXT_PUBLIC_SUPABASE_URL(): string {
    return supabaseUrlSchema.parse(
      process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
    );
  },
  get SUPABASE_URL(): string {
    return this.NEXT_PUBLIC_SUPABASE_URL;
  },
  get NEXT_PUBLIC_SUPABASE_ANON_KEY(): string {
    return requireValue(
      "NEXT_PUBLIC_SUPABASE_ANON_KEY",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
  },
  get SUPABASE_SERVICE_ROLE_KEY(): string {
    return requireValue(
      "SUPABASE_SERVICE_ROLE_KEY",
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );
  },
  get STRIPE_SECRET_KEY(): string {
    return requireValue("STRIPE_SECRET_KEY", process.env.STRIPE_SECRET_KEY);
  },
  get STRIPE_WEBHOOK_SECRET(): string {
    return requireValue(
      "STRIPE_WEBHOOK_SECRET",
      process.env.STRIPE_WEBHOOK_SECRET
    );
  },
  get TRIGGER_SECRET_KEY(): string {
    return requireValue("TRIGGER_SECRET_KEY", process.env.TRIGGER_SECRET_KEY);
  },
  get TRIGGER_PROJECT_REF(): string {
    return requireValue("TRIGGER_PROJECT_REF", process.env.TRIGGER_PROJECT_REF);
  },
  get GOOGLE_GENERATIVE_AI_API_KEY(): string {
    return requireValue(
      "GOOGLE_GENERATIVE_AI_API_KEY",
      process.env.GOOGLE_GENERATIVE_AI_API_KEY
    );
  },
  get APIFY_TOKEN(): string {
    return requireValue("APIFY_TOKEN", process.env.APIFY_TOKEN);
  },
  get API_NINJAS_KEY(): string {
    return requireValue("API_NINJAS_KEY", process.env.API_NINJAS_KEY);
  },
  get STRIPE_DECISION_PASS_PRICE_ID(): string | undefined {
    return optionalValue(process.env.STRIPE_DECISION_PASS_PRICE_ID);
  },
  get BLS_API_KEY(): string {
    return requireValue("BLS_API_KEY", process.env.BLS_API_KEY);
  },
  get FBI_CRIME_API_KEY(): string {
    return requireValue("FBI_CRIME_API_KEY", process.env.FBI_CRIME_API_KEY);
  },
  get EPA_AIRNOW_API_KEY(): string {
    return requireValue("EPA_AIRNOW_API_KEY", process.env.EPA_AIRNOW_API_KEY);
  },
  get FINNHUB_API_KEY(): string {
    return requireValue("FINNHUB_API_KEY", process.env.FINNHUB_API_KEY);
  },
  get GOOGLE_MAPS_API_KEY(): string {
    return requireValue("GOOGLE_MAPS_API_KEY", process.env.GOOGLE_MAPS_API_KEY);
  },
  get NEXT_PUBLIC_HCAPTCHA_SITE_KEY(): string | undefined {
    return optionalValue(process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY);
  },
};

export function assertClientSupabaseConfig(): {
  url: string;
  anonKey: string;
} | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) {
    return null;
  }
  return { url, anonKey };
}

// Validate core Supabase config at module load on the server (not during tests).
if (typeof window === "undefined" && !isTestRuntime()) {
  void env.NEXT_PUBLIC_SITE_URL;
  if (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL) {
    void env.SUPABASE_URL;
  }
}
