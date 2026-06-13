/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { deleteUserAccount } from "@/lib/account/delete-account";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { Logger } from "@/lib/logging/logger";

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

describe("hard account deletion", () => {
  const auditEvents: Array<{ user_id: string; event_type: string; metadata: unknown }> = [];
  const deletedEvents: Array<{ user_id: string; filterCol?: string; filterVal?: any }> = [];
  let deletedUserId: string | null = null;
  let deleteUserCallOrder = 0;
  const loggedEvents: Array<{ level: string; msg: string; [key: string]: any }> = [];

  beforeEach(() => {
    auditEvents.length = 0;
    deletedEvents.length = 0;
    deletedUserId = null;
    deleteUserCallOrder = 0;
    loggedEvents.length = 0;

    vi.spyOn(Logger.prototype as any, "write").mockImplementation(function (
      this: any,
      level: string,
      msg: string,
      details?: any
    ) {
      const merged = {
        level,
        msg,
        ...this.context,
        ...(details instanceof Error ? { error: details } : details),
      };
      loggedEvents.push(merged);
    });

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
          delete: vi.fn().mockImplementation(() => {
            const query: any = {};
            query.eq = vi.fn().mockImplementation((col: string, val: string) => {
              if (col === "user_id") {
                query.currentUserId = val;
              } else {
                deletedEvents.push({ user_id: query.currentUserId, filterCol: col, filterVal: val });
              }
              return query;
            });
            query.in = vi.fn().mockImplementation((col: string, vals: string[]) => {
              deletedEvents.push({ user_id: query.currentUserId, filterCol: col, filterVal: vals });
              return Promise.resolve({ error: null });
            });
            query.then = (onfulfilled: any) => Promise.resolve({ error: null }).then(onfulfilled);
            return query;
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
    const req = new Request("https://whatsmyoffer.com/api/account/delete", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://whatsmyoffer.com" },
    });
    const response = await POST(req);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.deleted).toBe(true);
    expect(deletedUserId).toBe("user-1");
  });

  it("returns 401 Unauthorized when the request is unauthenticated", async () => {
    vi.mocked(createClient).mockReturnValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: null },
          error: null,
        }),
      },
    } as unknown as ReturnType<typeof createClient>);

    const { POST } = await import("@/app/api/account/delete/route");
    const req = new Request("https://whatsmyoffer.com/api/account/delete", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://whatsmyoffer.com" },
    });
    const response = await POST(req);
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toBe("Unauthorized");
  });

  it("logs account_deletion_started and account_deletion_completed when user account is deleted successfully", async () => {
    const { POST } = await import("@/app/api/account/delete/route");
    const req = new Request("https://whatsmyoffer.com/api/account/delete", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://whatsmyoffer.com" },
    });
    const response = await POST(req);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.deleted).toBe(true);

    const startedLog = loggedEvents.find((log) => log.msg === "account_deletion_started");
    const completedLog = loggedEvents.find((log) => log.msg === "account_deletion_completed");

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
          delete: vi.fn().mockImplementation(() => {
            const query: any = {};
            query.eq = vi.fn().mockImplementation((col: string, val: string) => {
              if (col === "user_id") {
                query.currentUserId = val;
              } else {
                deletedEvents.push({ user_id: query.currentUserId, filterCol: col, filterVal: val });
              }
              return query;
            });
            query.in = vi.fn().mockImplementation((col: string, vals: string[]) => {
              deletedEvents.push({ user_id: query.currentUserId, filterCol: col, filterVal: vals });
              return Promise.resolve({ error: null });
            });
            query.then = (onfulfilled: any) => Promise.resolve({ error: null }).then(onfulfilled);
            return query;
          }),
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
    const req = new Request("https://whatsmyoffer.com/api/account/delete", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://whatsmyoffer.com" },
    });
    const response = await POST(req);
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error).toBe("Failed to delete account");
    expect(body.errorId).toBeDefined();

    const libFailedLog = loggedEvents.find((log) => log.msg === "delete_account_auth_failed");
    const routeFailedLog = loggedEvents.find((log) => log.msg === "account_deletion_failed");

    expect(libFailedLog).toBeDefined();
    expect(libFailedLog.level).toBe("error");
    expect(libFailedLog.correlationId).toBe(body.errorId);

    expect(routeFailedLog).toBeDefined();
    expect(routeFailedLog.level).toBe("error");
    expect(routeFailedLog.requestId).toBe(body.errorId);
  });

  it("compensates database state by deleting account_delete_requested when account_delete_completed insert fails", async () => {
    const adminClient = {
      from: vi.fn().mockImplementation((table: string) => {
        if (table !== "audit_events") {
          throw new Error(`Unexpected table ${table}`);
        }
        return {
          insert: vi.fn().mockImplementation((record: { user_id: string; event_type: string }) => {
            if (record.event_type === "account_delete_completed") {
              return Promise.resolve({ data: null, error: { message: "DB Error" } });
            }
            auditEvents.push(record as any);
            return Promise.resolve({ data: record, error: null });
          }),
          delete: vi.fn().mockImplementation(() => {
            const query: any = {};
            query.eq = vi.fn().mockImplementation((col: string, val: string) => {
              if (col === "user_id") {
                query.currentUserId = val;
              } else {
                deletedEvents.push({ user_id: query.currentUserId, filterCol: col, filterVal: val });
              }
              return query;
            });
            query.in = vi.fn().mockImplementation((col: string, vals: string[]) => {
              deletedEvents.push({ user_id: query.currentUserId, filterCol: col, filterVal: vals });
              return Promise.resolve({ error: null });
            });
            query.then = (onfulfilled: any) => Promise.resolve({ error: null }).then(onfulfilled);
            return query;
          }),
        };
      }),
    };
    vi.mocked(createAdminClient).mockReturnValue(
      adminClient as unknown as ReturnType<typeof createAdminClient>
    );

    const result = await deleteUserAccount("user-1");

    expect(result.success).toBe(false);
    expect(result.error).toBe("DB Error");
    expect(deletedEvents).toHaveLength(1);
    expect(deletedEvents[0]).toEqual({
      user_id: "user-1",
      filterCol: "event_type",
      filterVal: "account_delete_requested",
    });
  });

  it("compensates database state by deleting both requested and completed events when auth deletion fails", async () => {
    const adminClient = {
      from: vi.fn().mockImplementation((table: string) => {
        if (table !== "audit_events") {
          throw new Error(`Unexpected table ${table}`);
        }
        return {
          insert: vi.fn().mockImplementation((record: { user_id: string; event_type: string }) => {
            auditEvents.push(record as any);
            return Promise.resolve({ data: record, error: null });
          }),
          delete: vi.fn().mockImplementation(() => {
            const query: any = {};
            query.eq = vi.fn().mockImplementation((col: string, val: string) => {
              if (col === "user_id") {
                query.currentUserId = val;
              } else {
                deletedEvents.push({ user_id: query.currentUserId, filterCol: col, filterVal: val });
              }
              return query;
            });
            query.in = vi.fn().mockImplementation((col: string, vals: string[]) => {
              deletedEvents.push({ user_id: query.currentUserId, filterCol: col, filterVal: vals });
              return Promise.resolve({ error: null });
            });
            query.then = (onfulfilled: any) => Promise.resolve({ error: null }).then(onfulfilled);
            return query;
          }),
        };
      }),
      auth: {
        admin: {
          deleteUser: vi.fn().mockResolvedValue({ data: null, error: { message: "Auth Error" } }),
        },
      },
    };
    vi.mocked(createAdminClient).mockReturnValue(
      adminClient as unknown as ReturnType<typeof createAdminClient>
    );

    const result = await deleteUserAccount("user-1");

    expect(result.success).toBe(false);
    expect(result.error).toBe("Auth Error");
    expect(deletedEvents).toHaveLength(1);
    expect(deletedEvents[0].user_id).toBe("user-1");
    expect(deletedEvents[0].filterCol).toBe("event_type");
    expect(deletedEvents[0].filterVal).toContain("account_delete_requested");
    expect(deletedEvents[0].filterVal).toContain("account_delete_completed");
  });
});
