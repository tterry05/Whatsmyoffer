import { describe, it, expect, vi, beforeEach } from "vitest";
import { deleteUserAccount } from "@/lib/account/delete-account";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

describe("hard account deletion", () => {
  const auditEvents: Array<{ user_id: string; event_type: string; metadata: unknown }> = [];
  let deletedUserId: string | null = null;
  let deleteUserCallOrder = 0;

  beforeEach(() => {
    auditEvents.length = 0;
    deletedUserId = null;
    deleteUserCallOrder = 0;

    const adminClient = {
      from: vi.fn().mockImplementation((table: string) => {
        if (table !== "audit_events") {
          throw new Error(`Unexpected table ${table}`);
        }
        return {
          insert: vi.fn().mockImplementation((record: { user_id: string; event_type: string; metadata: unknown }) => {
            auditEvents.push(record);
            return Promise.resolve({ data: record, error: null });
          }),
        };
      }),
      auth: {
        admin: {
          deleteUser: vi.fn().mockImplementation(async (userId: string) => {
            deleteUserCallOrder = auditEvents.length;
            deletedUserId = userId;
            return { data: { user: { id: userId } }, error: null };
          }),
        },
      },
    };

    vi.mocked(createAdminClient).mockReturnValue(
      adminClient as unknown as ReturnType<typeof createAdminClient>
    );

    vi.mocked(createClient).mockReturnValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: "user-1", email: "user-1@example.com" } },
          error: null,
        }),
      },
    } as unknown as ReturnType<typeof createClient>);
  });

  it("deletes the authenticated user and records metadata-free audit events", async () => {
    const result = await deleteUserAccount("user-1");

    expect(result.success).toBe(true);
    expect(deletedUserId).toBe("user-1");
    expect(auditEvents).toHaveLength(2);
    expect(auditEvents[0].event_type).toBe("account_delete_requested");
    expect(auditEvents[1].event_type).toBe("account_delete_completed");
    expect(auditEvents[0].metadata).toEqual({});
    expect(auditEvents[1].metadata).toEqual({});
    expect(deleteUserCallOrder).toBe(2);
  });

  it("route only allows the authenticated user to delete their own account", async () => {
    const { POST } = await import("@/app/api/account/delete/route");
    const response = await POST();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.deleted).toBe(true);
    expect(deletedUserId).toBe("user-1");
  });
});
