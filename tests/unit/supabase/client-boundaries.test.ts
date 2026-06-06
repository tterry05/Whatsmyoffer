import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

describe("Supabase Client Boundaries", () => {
  let originalEnv: typeof process.env;

  beforeEach(() => {
    vi.resetModules();
    originalEnv = process.env;
    // Replace process.env with a plain object so we can spy on getters/setters
    const mockEnv = {
      NODE_ENV: "test",
      NEXT_PUBLIC_SITE_URL: "https://whatsmyoffer.app",
      NEXT_PUBLIC_SUPABASE_URL: "https://your-project.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-anon-key",
      SUPABASE_URL: "https://your-project.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "dummy-service-role-key",
    };
    Object.defineProperty(global.process, "env", {
      value: mockEnv,
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    // Restore the original process.env
    Object.defineProperty(global.process, "env", {
      value: originalEnv,
      configurable: true,
      writable: true,
    });
    vi.restoreAllMocks();
  });

  it("createClient() does not read SUPABASE_SERVICE_ROLE_KEY", () => {
    const spy = vi.spyOn(process.env, "SUPABASE_SERVICE_ROLE_KEY", "get")
      .mockReturnValue("dummy-service-role-key");
    
    // Call createClient
    const client = createClient();
    
    expect(client).toBeDefined();
    expect(spy).not.toHaveBeenCalled();
  });

  it("createAdminClient() does read SUPABASE_SERVICE_ROLE_KEY", () => {
    const spy = vi.spyOn(process.env, "SUPABASE_SERVICE_ROLE_KEY", "get")
      .mockReturnValue("dummy-service-role-key");
    
    // Call createAdminClient
    const client = createAdminClient();
    
    expect(client).toBeDefined();
    expect(spy).toHaveBeenCalled();
  });
});
