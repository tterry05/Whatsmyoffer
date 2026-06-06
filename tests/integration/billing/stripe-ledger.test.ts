import { describe, it, expect, vi, beforeEach } from "vitest";
import type Stripe from "stripe";
import { processStripeWebhookEvent } from "@/lib/billing/stripe-ledger";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const mockStripeCreate = vi.hoisted(() => vi.fn());
const mockConstructEvent = vi.hoisted(() => vi.fn());

vi.mock("stripe", () => {
  class MockStripe {
    checkout = {
      sessions: {
        create: mockStripeCreate,
      },
    };
    webhooks = {
      constructEvent: mockConstructEvent,
    };
    constructor() {}
  }
  return { default: MockStripe };
});

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

interface CheckoutSessionRow {
  id: string;
  user_id: string;
  stripe_checkout_session_id: string;
  stripe_customer_id: string | null;
  mode: string;
  purpose: string;
  status: string;
  amount_cents: number;
  currency: string;
  metadata: Record<string, unknown>;
  completed_at?: string | null;
}

interface DecisionPassRow {
  id: string;
  user_id: string;
  checkout_session_id: string | null;
  stripe_payment_intent_id: string | null;
  status: string;
  starts_at: string | null;
  expires_at: string | null;
  report_limit: number;
  report_runs_used: number;
  amount_paid_cents: number;
}

interface ProcessedEventRow {
  stripe_event_id: string;
  event_type: string;
  processed_at: string;
}

function buildAdminMock() {
  const processedEvents: ProcessedEventRow[] = [];
  const checkoutSessions: CheckoutSessionRow[] = [];
  const decisionPasses: DecisionPassRow[] = [];
  const mockFrom = vi.fn().mockImplementation((table: string) => {
    const store =
      table === "processed_stripe_events"
        ? processedEvents
        : table === "stripe_checkout_sessions"
          ? checkoutSessions
          : decisionPasses;

    let currentFilter: (row: Record<string, unknown>) => boolean = () => true;
    let terminalOnEq = false;

    const chain = {
      data: [] as unknown[],
      insert: vi.fn().mockImplementation((record: unknown) => {
        const records = Array.isArray(record) ? record : [record];
        if (table === "processed_stripe_events") {
          const eventId = (records[0] as { stripe_event_id?: string }).stripe_event_id;
          if (
            eventId &&
            processedEvents.some((row) => row.stripe_event_id === eventId)
          ) {
            return Promise.resolve({
              data: null,
              error: { code: "23505", message: "duplicate key" },
            });
          }
        }
        const inserted = records.map((r) => {
          const item = r as Record<string, unknown>;
          const newRec = {
            id: (item.id as string) || `uuid-${Math.random()}`,
            ...item,
          };
          (store as unknown as Record<string, unknown>[]).push(newRec);
          return newRec;
        });
        chain.data = inserted;
        return Promise.resolve({ data: inserted, error: null });
      }),
      select: vi.fn().mockImplementation(() => {
        terminalOnEq = false;
        return chain;
      }),
      update: vi.fn().mockImplementation((updates: Record<string, unknown>) => {
        terminalOnEq = true;
        const filtered = (store as unknown as Record<string, unknown>[]).filter(currentFilter);
        filtered.forEach((row) => Object.assign(row, updates));
        chain.data = filtered;
        return chain;
      }),
      eq: vi.fn().mockImplementation((column: string, value: unknown) => {
        const prevFilter = currentFilter;
        currentFilter = (row) => prevFilter(row) && row[column] === value;
        if (terminalOnEq) {
          terminalOnEq = false;
          const filtered = (store as unknown as Record<string, unknown>[]).filter(currentFilter);
          return Promise.resolve({ data: filtered, error: null });
        }
        return chain;
      }),
      gte: vi.fn().mockImplementation((column: string, value: unknown) => {
        const prevFilter = currentFilter;
        currentFilter = (row) =>
          prevFilter(row) &&
          String(row[column]) >= String(value);
        return chain;
      }),
      order: vi.fn().mockImplementation(() => chain),
      limit: vi.fn().mockImplementation(() => chain),
      single: vi.fn().mockImplementation(async () => {
        if (chain.data && chain.data.length > 0) {
          return { data: chain.data[0], error: null };
        }
        const filtered = (store as unknown as Record<string, unknown>[]).filter(currentFilter);
        if (filtered.length === 0) {
          return { data: null, error: { message: "Row not found", code: "PGRST116" } };
        }
        return { data: filtered[0], error: null };
      }),
    };

    return chain;
  });

  return {
    processedEvents,
    checkoutSessions,
    decisionPasses,
    client: { from: mockFrom },
  };
}

describe("Stripe Decision Pass ledger", () => {
  let adminMock: ReturnType<typeof buildAdminMock>;

  beforeEach(() => {
    adminMock = buildAdminMock();
    vi.mocked(createAdminClient).mockReturnValue(
      adminMock.client as unknown as ReturnType<typeof createAdminClient>
    );
    mockStripeCreate.mockReset();
    mockConstructEvent.mockReset();
  });

  it("creates an active decision pass from checkout.session.completed webhook", async () => {
    adminMock.checkoutSessions.push({
      id: "local-cs-1",
      user_id: "user-1",
      stripe_checkout_session_id: "cs_test_abc",
      stripe_customer_id: null,
      mode: "payment",
      purpose: "decision_pass",
      status: "pending",
      amount_cents: 1500,
      currency: "usd",
      metadata: { user_id: "user-1", purpose: "decision_pass" },
    });

    const event = {
      id: "evt_1",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_abc",
          customer: "cus_123",
          payment_intent: "pi_123",
          amount_total: 1500,
          metadata: {
            user_id: "user-1",
            purpose: "decision_pass",
          },
        },
      },
    } as unknown as Stripe.Event;

    const result = await processStripeWebhookEvent(event);

    expect(result.success).toBe(true);
    expect(adminMock.processedEvents).toHaveLength(1);
    expect(adminMock.checkoutSessions[0].status).toBe("completed");
    expect(adminMock.decisionPasses).toHaveLength(1);
    expect(adminMock.decisionPasses[0]).toMatchObject({
      user_id: "user-1",
      status: "active",
      report_limit: 10,
      report_runs_used: 0,
      amount_paid_cents: 1500,
      checkout_session_id: "local-cs-1",
    });
    expect(adminMock.decisionPasses[0].starts_at).toBeTruthy();
    expect(adminMock.decisionPasses[0].expires_at).toBeTruthy();
  });

  it("treats duplicate webhook events as idempotent", async () => {
    adminMock.processedEvents.push({
      stripe_event_id: "evt_dup",
      event_type: "checkout.session.completed",
      processed_at: new Date().toISOString(),
    });

    const event = {
      id: "evt_dup",
      type: "checkout.session.completed",
      data: { object: { id: "cs_test_dup", metadata: { user_id: "user-1", purpose: "decision_pass" } } },
    } as unknown as Stripe.Event;

    const result = await processStripeWebhookEvent(event);

    expect(result).toEqual({ success: true, status: "already_processed" });
    expect(adminMock.decisionPasses).toHaveLength(0);
  });

  it("checkout route rejects top-up purpose", async () => {
    const mockSupabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: "user-1", email: "user-1@example.com" } },
          error: null,
        }),
      },
    };

    vi.mocked(createClient).mockReturnValue(
      mockSupabase as unknown as ReturnType<typeof createClient>
    );

    const { POST } = await import("@/app/api/stripe/checkout/route");
    const response = await POST(
      new Request("http://localhost/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purpose: "topup", workspaceId: "ws-1" }),
      })
    );

    expect(response.status).toBe(400);
    expect(mockStripeCreate).not.toHaveBeenCalled();
  });

  it("checkout route creates a pending local record before returning Stripe URL", async () => {
    const userCheckoutSessions: CheckoutSessionRow[] = [];
    const mockSupabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: "user-1", email: "user-1@example.com" } },
          error: null,
        }),
      },
      from: vi.fn().mockImplementation((table: string) => {
        expect(table).toBe("stripe_checkout_sessions");
        const chain = {
          insert: vi.fn().mockImplementation((record: Record<string, unknown>) => {
            userCheckoutSessions.push({
              id: "local-pending-1",
              ...(record as Omit<CheckoutSessionRow, "id">),
            });
            return Promise.resolve({ data: null, error: null });
          }),
        };
        return chain;
      }),
    };

    vi.mocked(createClient).mockReturnValue(
      mockSupabase as unknown as ReturnType<typeof createClient>
    );

    mockStripeCreate.mockResolvedValue({
      id: "cs_test_pending",
      url: "https://checkout.stripe.com/c/pay/cs_test_pending",
      customer: null,
    });

    const { POST } = await import("@/app/api/stripe/checkout/route");
    const response = await POST(
      new Request("http://localhost/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purpose: "decision_pass", workspaceId: "ws-1" }),
      })
    );

    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.url).toBe("https://checkout.stripe.com/c/pay/cs_test_pending");
    expect(mockStripeCreate).toHaveBeenCalledOnce();
    expect(userCheckoutSessions).toHaveLength(1);
    expect(userCheckoutSessions[0]).toMatchObject({
      user_id: "user-1",
      stripe_checkout_session_id: "cs_test_pending",
      status: "pending",
      amount_cents: 1500,
      purpose: "decision_pass",
    });
  });

  it("webhook route rejects invalid signatures", async () => {
    mockConstructEvent.mockImplementation(() => {
      throw new Error("No signatures found matching the expected signature");
    });

    const { POST } = await import("@/app/api/stripe/webhook/route");
    const response = await POST(
      new Request("http://localhost/api/stripe/webhook", {
        method: "POST",
        headers: { "stripe-signature": "bad_sig" },
        body: "{}",
      })
    );

    expect(response.status).toBe(400);
    expect(await response.text()).toContain("Webhook signature verification failed");
  });

  it("webhook route processes signed events via ledger reconciliation", async () => {
    adminMock.checkoutSessions.push({
      id: "local-cs-2",
      user_id: "user-2",
      stripe_checkout_session_id: "cs_test_webhook",
      stripe_customer_id: null,
      mode: "payment",
      purpose: "decision_pass",
      status: "pending",
      amount_cents: 1500,
      currency: "usd",
      metadata: {},
    });

    const stripeEvent = {
      id: "evt_webhook",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_webhook",
          customer: "cus_456",
          payment_intent: "pi_456",
          amount_total: 1500,
          metadata: { user_id: "user-2", purpose: "decision_pass" },
        },
      },
    };

    mockConstructEvent.mockReturnValue(stripeEvent);

    const { POST } = await import("@/app/api/stripe/webhook/route");
    const response = await POST(
      new Request("http://localhost/api/stripe/webhook", {
        method: "POST",
        headers: { "stripe-signature": "valid_sig" },
        body: JSON.stringify(stripeEvent),
      })
    );

    expect(response.status).toBe(200);
    expect(adminMock.decisionPasses).toHaveLength(1);
    expect(adminMock.decisionPasses[0].user_id).toBe("user-2");
  });
});
