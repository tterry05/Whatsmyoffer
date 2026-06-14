import { env } from "@/lib/env";

/**
 * Server and middleware Supabase URL. Requires NEXT_PUBLIC_SUPABASE_URL (or SUPABASE_URL).
 */
export function getSupabaseUrl(): string {
  return env.SUPABASE_URL;
}

/**
 * Supabase anon key for SSR/browser clients.
 */
export function getSupabaseAnonKey(): string {
  return env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
}
