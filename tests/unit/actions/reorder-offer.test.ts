import { describe, it, expect, vi, beforeEach } from "vitest";
import { reorderOfferAction } from "@/app/(app)/workspace/actions";

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

describe("reorderOfferAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws if unauthorized", async () => {
    const { createClient } = await import("@/lib/supabase/server");
    vi.mocked(createClient).mockReturnValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: null },
          error: new Error("Not authenticated"),
        }),
      },
    } as any);

    await expect(
      reorderOfferAction("ws-1", "offer-1", "up")
    ).rejects.toThrow("Unauthorized");
  });
});
