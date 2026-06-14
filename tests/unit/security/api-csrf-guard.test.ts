import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/server", () => ({
  createClient: () => ({
    auth: { getUser: async () => ({ data: { user: { id: "u1" } }, error: null }) },
  }),
}));

describe("account delete CSRF guard", () => {
  it("returns 403 for foreign origin", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://whatsmyoffer.com";
    const { POST } = await import("@/app/api/account/delete/route");
    const req = new Request("https://whatsmyoffer.com/api/account/delete", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://evil.com",
      },
    });
    const res = await POST(req);
    expect(res.status).toBe(403);
  });
});
