import { z } from "zod";

const siteUrlSchema = z.string().url().default("https://whatsmyoffer.app");
const supabaseUrlSchema = z.string().url();
const serviceRoleKeySchema = z.string().min(1);

export const env = {
  get NEXT_PUBLIC_SITE_URL(): string {
    const val = process.env.NEXT_PUBLIC_SITE_URL || "https://whatsmyoffer.app";
    return siteUrlSchema.parse(val);
  },
  get SUPABASE_URL(): string {
    const val = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
    return supabaseUrlSchema.parse(val);
  },
  get SUPABASE_SERVICE_ROLE_KEY(): string {
    const val = process.env.SUPABASE_SERVICE_ROLE_KEY;
    return serviceRoleKeySchema.parse(val);
  },
  get STRIPE_SECRET_KEY(): string | undefined {
    return process.env.STRIPE_SECRET_KEY;
  },
};

// Validate at module load on the server, except during test execution
if (typeof window === "undefined" && process.env.NODE_ENV !== "test") {
  void env.NEXT_PUBLIC_SITE_URL;
  void env.SUPABASE_URL;
}
