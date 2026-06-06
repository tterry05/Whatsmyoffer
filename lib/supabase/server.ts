import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { env } from "@/lib/env";
import { getSupabaseAnonKey, getSupabaseUrl } from "@/lib/supabase/url";

export function createClient() {
  const supabaseUrl = env.SUPABASE_URL || getSupabaseUrl();
  const anonKey = getSupabaseAnonKey();

  // Fallback to standard client during test execution to bypass cookie context checks
  if (process.env.NODE_ENV === "test") {
    return createSupabaseClient(supabaseUrl, anonKey);
  }

  const cookieStore = cookies();

  return createServerClient(supabaseUrl, anonKey, {
    cookies: {
      async getAll() {
        const store = await cookieStore;
        return store.getAll();
      },
      async setAll(cookiesToSet) {
        try {
          const store = await cookieStore;
          cookiesToSet.forEach(({ name, value, options }) =>
            store.set(name, value, options)
          );
        } catch {
          // Can be ignored if called from a Server Component
        }
      },
    },
  });
}
