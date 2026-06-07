import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let consoleSpy: any;

  beforeEach(() => {
    auditEvents.length = 0;
    deletedUserId = null;
    deleteUserCallOrder = 0;

    consoleSpy = {
      log: vi.spyOn(console, "log").mockImplementation(() => {}),
      info: vi.spyOn(console, "info").mockImplementation(() => {}),
      warn: vi.spyOn(console, "warn").mockImplementation(() => {}),
      error: vi.spyOn(console, "error").mockImplementation(() => {}),
    };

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

  afterEach(() => {
    vi.restoreAllMocks();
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

  it("logs account_deletion_started and account_deletion_completed when user account is deleted successfully", async () => {
    const { POST } = await import("@/app/api/account/delete/route");
    const response = await POST();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.deleted).toBe(true);

    const infoCalls = consoleSpy.info.mock.calls;
    expect(infoCalls.length).toBeGreaterThanOrEqual(2);

    const logs = infoCalls.map((call: any) => JSON.parse(call[0]));
    const startedLog = logs.find((log: any) => log.msg === "account_deletion_started");
    const completedLog = logs.find((log: any) => log.msg === "account_deletion_completed");

    expect(startedLog).toBeDefined();
    expect(startedLog.level).toBe("info");
    expect(startedLog.userId).toBe("user-1");
    expect(startedLog.email).toBeUndefined();

    expect(completedLog).toBeDefined();
    expect(completedLog.level).toBe("info");
  });

  it("logs delete_account_auth_failed and returns 500 with sanitized generic message and errorId on failure", async () => {
    const mockError = { message: "Auth API error" };
    const adminClient = {
      from: vi.fn().mockImplementation((table: string) => {
        if (table !== "audit_events") {
          throw new Error(`Unexpected table ${table}`);
        }
        return {
          insert: vi.fn().mockResolvedValue({ data: {}, error: null }),
        };
      }),
      auth: {
        admin: {
          deleteUser: vi.fn().mockResolvedValue({ data: null, error: mockError }),
        },
      },
    };
    vi.mocked(createAdminClient).mockReturnValue(
      adminClient as unknown as ReturnType<typeof createAdminClient>
    );

    const { POST } = await import("@/app/api/account/delete/route");
    const response = await POST();
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error).toBe("Failed to delete account");
    expect(body.errorId).toBeDefined();

    const errorCalls = consoleSpy.error.mock.calls;
    expect(errorCalls.length).toBeGreaterThanOrEqual(2);

    const logs = errorCalls.map((call: any) => JSON.parse(call[0]));
    const libFailedLog = logs.find((log: any) => log.msg === "delete_account_auth_failed");
    const routeFailedLog = logs.find((log: any) => log.msg === "account_deletion_failed");

    expect(libFailedLog).toBeDefined();
    expect(libFailedLog.level).toBe("error");

    expect(routeFailedLog).toBeDefined();
    expect(routeFailedLog.level).toBe("error");
    expect(routeFailedLog.requestId).toBe(body.errorId);
  });
});
