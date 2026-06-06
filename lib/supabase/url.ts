/**
 * Single source for Supabase project URL across server, middleware, and browser.
 * Set NEXT_PUBLIC_SUPABASE_URL in .env; SUPABASE_URL is an optional server alias.
 */
export function getSupabaseUrl(): string {
  return (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    "https://dummy-supabase-url.supabase.co"
  );
}

export function getSupabaseAnonKey(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "dummy-anon-key";
}
