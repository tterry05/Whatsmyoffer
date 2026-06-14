import { describe, it, expect, vi, beforeEach } from "vitest";
import { createWorkspaceAction, createOfferAction } from "@/app/(app)/workspace/actions";
import { createClient } from "@/lib/supabase/server";

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => {
  return {
    createClient: vi.fn(),
  };
});

interface MockWorkspace {
  id: string;
  user_id: string;
  name: string;
  status?: string;
  input_version?: number;
  [key: string]: unknown;
}

interface MockOffer {
  id: string;
  workspace_id: string;
  user_id: string;
  company_name: string;
  adjusted_value?: number;
  adjusted_value_breakdown?: unknown;
  field_meta?: unknown;
  base_salary?: number | null;
  [key: string]: unknown;
}

describe("Workspace and Offer Server Actions", () => {
  let mockWorkspaces: MockWorkspace[] = [];
  let mockOffers: MockOffer[] = [];
  let currentUser: { id: string; email: string } | null = null;

  beforeEach(() => {
    mockWorkspaces = [];
    mockOffers = [];
    currentUser = { id: "user-1", email: "user-1@example.com" };

    const mockSupabase = {
      auth: {
        getUser: vi.fn().mockImplementation(async () => {
          if (!currentUser) return { data: { user: null }, error: new Error("Auth session missing") };
          return { data: { user: currentUser }, error: null };
        }),
      },
      from: vi.fn().mockImplementation((table: string) => {
        const dataStore = table === "workspaces" ? mockWorkspaces : mockOffers;
        let currentFilter: (row: Record<string, unknown>) => boolean = () => true;
        let pendingUpdates: Record<string, unknown> | null = null;

        const chain = {
          data: [] as unknown[],
          insert: vi.fn().mockImplementation((record: unknown) => {
            const records = Array.isArray(record) ? record : [record];
            const inserted = records.map((r) => {
              const item = r as Record<string, unknown>;
              const newRec = {
                id: (item.id as string) || `uuid-${Math.random()}`,
                user_id: (item.user_id as string) || currentUser?.id,
                input_version: table === "workspaces" ? 1 : undefined,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
                ...item,
              };
              if (table === "workspaces") {
                mockWorkspaces.push(newRec as unknown as MockWorkspace);
              } else {
                mockOffers.push(newRec as unknown as MockOffer);
              }
              return newRec;
            });
            chain.data = inserted;
            return chain;
          }),
          select: vi.fn().mockImplementation(() => {
            return chain;
          }),
          update: vi.fn().mockImplementation((updates: Record<string, unknown>) => {
            pendingUpdates = updates;
            return chain;
          }),
          delete: vi.fn().mockImplementation(() => {
            return chain;
          }),
          eq: vi.fn().mockImplementation((column: string, value: unknown) => {
            const prevFilter = currentFilter;
            currentFilter = (row: { [key: string]: unknown }) => prevFilter(row) && row[column] === value;

            if (pendingUpdates) {
              (dataStore as Record<string, unknown>[])
                .filter(currentFilter)
                .forEach((row) => Object.assign(row, pendingUpdates));
              pendingUpdates = null;
            }

            return chain;
          }),
          single: vi.fn().mockImplementation(async () => {
            if (chain.data && chain.data.length > 0) {
              return { data: chain.data[0], error: null };
            }
            const filtered = (dataStore as Record<string, unknown>[]).filter(currentFilter);
            if (filtered.length === 0) {
              return { data: null, error: { message: "Row not found" } };
            }
            return { data: filtered[0], error: null };
          }),
          maybeSingle: vi.fn().mockImplementation(async () => {
            const filtered = (dataStore as Record<string, unknown>[]).filter(currentFilter);
            if (filtered.length === 0) {
              return { data: null, error: null };
            }
            return { data: filtered[0], error: null };
          }),
          order: vi.fn().mockImplementation(() => {
            return chain;
          }),
          limit: vi.fn().mockImplementation(() => {
            return chain;
          }),
          then: vi.fn().mockImplementation((onfulfilled: (val: unknown) => void) => {
            const filtered = (dataStore as Record<string, unknown>[]).filter(currentFilter);
            return Promise.resolve(
              onfulfilled({
                data: filtered,
                count: filtered.length,
                error: null,
              })
            );
          }),
        };

        return chain;
      }),
    };

    vi.mocked(createClient).mockReturnValue(mockSupabase as unknown as ReturnType<typeof createClient>);
  });

  it("workspace creation: creates a database record for the authenticated user and returns it", async () => {
    const ws = await createWorkspaceAction({ name: "My Workspace" });
    expect(ws).toBeDefined();
    expect(ws.name).toBe("My Workspace");
    expect(ws.user_id).toBe("user-1");
    expect(mockWorkspaces).toHaveLength(1);
    expect(mockWorkspaces[0].name).toBe("My Workspace");
  });

  it("cross-user rejection: a user cannot view, edit, or add offers to another user's workspace", async () => {
    // Create workspace for user-2
    const otherWs: MockWorkspace = {
      id: "ws-other",
      user_id: "user-2",
      name: "Other Workspace",
    };
    mockWorkspaces.push(otherWs);

    // Try adding offer as user-1
    await expect(
      createOfferAction({
        workspaceId: "ws-other",
        companyName: "Acme Corp",
      })
    ).rejects.toThrow("Workspace not found or unauthorized");
  });

  it("offer creation: adds an offer to the workspace, automatically running the adjusted value math engine (calculateAdjustedValue) and saving adjusted_value and adjusted_value_breakdown JSONB", async () => {
    const ws = await createWorkspaceAction({ name: "My Workspace" });

    const offer = await createOfferAction({
      workspaceId: ws.id as string,
      companyName: "Google",
      baseSalary: 120000,
      state: "CA",
    });

    expect(offer).toBeDefined();
    expect(offer.company_name).toBe("Google");
    expect(offer.workspace_id).toBe(ws.id);
    expect(offer.adjusted_value).toBeDefined();
    expect(offer.adjusted_value_breakdown).toBeDefined();
    expect(offer.field_meta).toBeDefined();
    expect(offer.base_salary).toBeDefined();

    // Verify adjusted value calculation
    expect(offer.adjusted_value).toBeGreaterThan(0);
    const breakdown = offer.adjusted_value_breakdown as { grossPackage: number; tax: number };
    expect(breakdown.grossPackage).toBe(120000);
    // Tax is 0 when enrichment rate is absent (V1: no legacy bracket fallback)
    expect(breakdown.tax).toBe(0);
  });

  it("max 6 offers limit: a workspace cannot have more than 6 offers. Adding a 7th offer must return an error", async () => {
    const ws = await createWorkspaceAction({ name: "My Workspace" });

    // Add 6 offers
    for (let i = 0; i < 6; i++) {
      await createOfferAction({
        workspaceId: ws.id as string,
        companyName: `Company ${i + 1}`,
        baseSalary: 100000,
      });
    }

    expect(mockOffers).toHaveLength(6);

    // Add 7th offer
    await expect(
      createOfferAction({
        workspaceId: ws.id as string,
        companyName: "Company 7",
        baseSalary: 100000,
      })
    ).rejects.toThrow("Workspace offer limit exceeded");
  });

  it("validation and auth rejections: rejects invalid inputs and unauthenticated users", async () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const ws = await createWorkspaceAction({ name: "My Workspace" });

    // Negative base salary rejection
    await expect(
      createOfferAction({
        workspaceId: ws.id as string,
        companyName: "Acme",
        baseSalary: -100,
      })
    ).rejects.toThrow("Base salary cannot be negative");
    expect(consoleErrorSpy).toHaveBeenCalled();
    consoleErrorSpy.mockClear();

    // Invalid state code length rejection
    await expect(
      createOfferAction({
        workspaceId: ws.id as string,
        companyName: "Acme",
        state: "CAL",
      })
    ).rejects.toThrow("State must be a 2-character code");
    expect(consoleErrorSpy).toHaveBeenCalled();
    consoleErrorSpy.mockClear();

    // Unauthenticated user workspace creation rejection
    currentUser = null;
    await expect(
      createWorkspaceAction({ name: "My Workspace" })
    ).rejects.toThrow("Unauthorized");
    expect(consoleErrorSpy).toHaveBeenCalled();

    consoleErrorSpy.mockRestore();
  });

  it("offer order index gap-filling: correctly selects the smallest unused index in [0, 5] after offer deletions", async () => {
    const ws = await createWorkspaceAction({ name: "My Workspace" });

    // Add 3 offers (should get orders 0, 1, 2)
    const o0 = await createOfferAction({ workspaceId: ws.id as string, companyName: "Co 0" });
    const o1 = await createOfferAction({ workspaceId: ws.id as string, companyName: "Co 1" });
    const o2 = await createOfferAction({ workspaceId: ws.id as string, companyName: "Co 2" });

    expect(o0.offer_order).toBe(0);
    expect(o1.offer_order).toBe(1);
    expect(o2.offer_order).toBe(2);

    // Delete the intermediate offer (order 1)
    mockOffers = mockOffers.filter((o) => o.id !== o1.id);

    // Add another offer (should fill the gap at order 1 instead of continuing to 3)
    const oNew = await createOfferAction({ workspaceId: ws.id as string, companyName: "Co New" });
    expect(oNew.offer_order).toBe(1);
  });
});
