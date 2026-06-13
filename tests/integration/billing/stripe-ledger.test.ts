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

    const chain = {
      data: [] as unknown[],
      pendingUpdates: null as Record<string, unknown> | null,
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
        chain.pendingUpdates = null;
        return chain;
      }),
      update: vi.fn().mockImplementation((updates: Record<string, unknown>) => {
        chain.pendingUpdates = updates;
        return chain;
      }),
      eq: vi.fn().mockImplementation((column: string, value: unknown) => {
        const prevFilter = currentFilter;
        currentFilter = (row) => prevFilter(row) && row[column] === value;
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
        const filtered = (store as unknown as Record<string, unknown>[]).filter(currentFilter);
        if (chain.pendingUpdates) {
          filtered.forEach((row) => Object.assign(row, chain.pendingUpdates!));
          chain.pendingUpdates = null;
        }
        if (filtered.length === 0) {
          return { data: null, error: { message: "Row not found", code: "PGRST116" } };
        }
        return { data: filtered[0], error: null };
      }),
      then: vi.fn().mockImplementation((onfulfilled?: (value: unknown) => unknown) => {
        const filtered = (store as unknown as Record<string, unknown>[]).filter(currentFilter);
        if (chain.pendingUpdates) {
          filtered.forEach((row) => Object.assign(row, chain.pendingUpdates!));
          chain.pendingUpdates = null;
        }
        return Promise.resolve({ data: filtered, error: null }).then(onfulfilled);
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
        headers: { "Content-Type": "application/json", origin: "http://localhost:3000" },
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
        headers: { "Content-Type": "application/json", origin: "http://localhost:3000" },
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

  describe("Billing and Quota Structured Logging", () => {
    let consoleInfoSpy: ReturnType<typeof vi.spyOn>;
    let consoleErrorSpy: ReturnType<typeof vi.spyOn>;
    let consoleWarnSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      consoleInfoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
      consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      consoleWarnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    });

    afterEach(() => {
      consoleInfoSpy.mockRestore();
      consoleErrorSpy.mockRestore();
      consoleWarnSpy.mockRestore();
    });

    it("logs webhook signature failure", async () => {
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

      // Verify stripe_webhook_signature_failed log
      expect(consoleErrorSpy).toHaveBeenCalled();
      const calls = consoleErrorSpy.mock.calls;
      const logObj = calls.map(c => JSON.parse(c[0])).find(l => l.msg === "stripe_webhook_signature_failed");
      expect(logObj).toBeDefined();
      expect(logObj?.requestId).toBeDefined();
    });

    it("logs warning if local checkout session is missing on completion", async () => {
      const stripeEvent = {
        id: "evt_missing_session",
        type: "checkout.session.completed",
        data: {
          object: {
            id: "cs_missing_abc",
            customer: "cus_logging",
            payment_intent: "pi_logging",
            amount_total: 1500,
            metadata: { user_id: "user-logging", purpose: "decision_pass" },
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

      // Verify warning log for missing local session
      expect(consoleWarnSpy).toHaveBeenCalled();
      const warnLogs = consoleWarnSpy.mock.calls.map(c => JSON.parse(c[0]));
      const missingLog = warnLogs.find(l => l.msg === "stripe_ledger_local_session_missing");
      expect(missingLog).toBeDefined();
      expect(missingLog?.stripeSessionId).toBe("cs_missing_abc");
      expect(missingLog?.error).toBeDefined();
    });

    it("logs webhook received, checkout completed, and entitlement created", async () => {
      adminMock.checkoutSessions.push({
        id: "local-cs-logging",
        user_id: "user-logging",
        stripe_checkout_session_id: "cs_logging",
        stripe_customer_id: null,
        mode: "payment",
        purpose: "decision_pass",
        status: "pending",
        amount_cents: 1500,
        currency: "usd",
        metadata: {},
      });

      const stripeEvent = {
        id: "evt_logging",
        type: "checkout.session.completed",
        data: {
          object: {
            id: "cs_logging",
            customer: "cus_logging",
            payment_intent: "pi_logging",
            amount_total: 1500,
            metadata: { user_id: "user-logging", purpose: "decision_pass" },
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

      // Assert stripe_webhook_received log is emitted
      const infoLogs = consoleInfoSpy.mock.calls.map(c => JSON.parse(c[0]));
      const receivedLog = infoLogs.find(l => l.msg === "stripe_webhook_received");
      expect(receivedLog).toBeDefined();
      expect(receivedLog?.stripeEventId).toBe("evt_logging");
      expect(receivedLog?.eventType).toBe("checkout.session.completed");
      expect(receivedLog?.requestId).toBeDefined();

      // Assert stripe_ledger_checkout_completed log is emitted
      const checkoutCompletedLog = infoLogs.find(l => l.msg === "stripe_ledger_checkout_completed");
      expect(checkoutCompletedLog).toBeDefined();
      expect(checkoutCompletedLog?.stripeSessionId).toBe("cs_logging");

      // Assert stripe_ledger_entitlement_created log is emitted
      const entitlementCreatedLog = infoLogs.find(l => l.msg === "stripe_ledger_entitlement_created");
      expect(entitlementCreatedLog).toBeDefined();
      expect(entitlementCreatedLog?.userId).toBe("user-logging");
    });

    it("logs checkout expired, charge refunded, and payment failed", async () => {
      adminMock.checkoutSessions.push({
        id: "local-cs-expired",
        user_id: "user-logging",
        stripe_checkout_session_id: "cs_expired",
        stripe_customer_id: null,
        mode: "payment",
        purpose: "decision_pass",
        status: "pending",
        amount_cents: 1500,
        currency: "usd",
        metadata: {},
      });

      const expiredEvent = {
        id: "evt_expired",
        type: "checkout.session.expired",
        data: {
          object: {
            id: "cs_expired",
          },
        },
      };

      mockConstructEvent.mockReturnValue(expiredEvent);
      const { POST } = await import("@/app/api/stripe/webhook/route");
      let response = await POST(
        new Request("http://localhost/api/stripe/webhook", {
          method: "POST",
          headers: { "stripe-signature": "valid_sig" },
          body: JSON.stringify(expiredEvent),
        })
      );
      expect(response.status).toBe(200);

      let infoLogs = consoleInfoSpy.mock.calls.map(c => JSON.parse(c[0]));
      const expiredLog = infoLogs.find(l => l.msg === "stripe_ledger_checkout_expired");
      expect(expiredLog).toBeDefined();

      // Now for charge.refunded
      const refundedEvent = {
        id: "evt_refunded",
        type: "charge.refunded",
        data: {
          object: {
            payment_intent: "pi_refunded",
          },
        },
      };
      mockConstructEvent.mockReturnValue(refundedEvent);
      response = await POST(
        new Request("http://localhost/api/stripe/webhook", {
          method: "POST",
          headers: { "stripe-signature": "valid_sig" },
          body: JSON.stringify(refundedEvent),
        })
      );
      expect(response.status).toBe(200);

      infoLogs = consoleInfoSpy.mock.calls.map(c => JSON.parse(c[0]));
      const refundedLog = infoLogs.find(l => l.msg === "stripe_ledger_charge_refunded");
      expect(refundedLog).toBeDefined();

      // Now for payment_intent.payment_failed
      const failedEvent = {
        id: "evt_failed",
        type: "payment_intent.payment_failed",
        data: {
          object: {
            id: "pi_failed",
          },
        },
      };
      mockConstructEvent.mockReturnValue(failedEvent);
      response = await POST(
        new Request("http://localhost/api/stripe/webhook", {
          method: "POST",
          headers: { "stripe-signature": "valid_sig" },
          body: JSON.stringify(failedEvent),
        })
      );
      expect(response.status).toBe(200);

      infoLogs = consoleInfoSpy.mock.calls.map(c => JSON.parse(c[0]));
      const failedLog = infoLogs.find(l => l.msg === "stripe_ledger_payment_failed");
      expect(failedLog).toBeDefined();
    });

    it("logs quota reservation details", async () => {
      const rpcMock = vi.fn().mockResolvedValue({ data: "report-run-123", error: null });
      adminMock.client.rpc = rpcMock;

      const { reserveFullReportRun } = await import("@/lib/billing/report-run-quota");
      const result = await reserveFullReportRun({
        userId: "user-quota",
        workspaceId: "ws-quota",
        decisionPassId: "pass-quota",
        inputVersion: 1,
        useAdminClient: true,
      });

      expect(result.ok).toBe(true);
      const infoLogs = consoleInfoSpy.mock.calls.map(c => JSON.parse(c[0]));
      
      const checkStartedLog = infoLogs.find(l => l.msg === "quota_check_started");
      expect(checkStartedLog).toBeDefined();
      expect(checkStartedLog?.userId).toBe("user-quota");
      
      const reservedLog = infoLogs.find(l => l.msg === "quota_reserved");
      expect(reservedLog).toBeDefined();
      expect(reservedLog?.reportRunId).toBe("report-run-123");
    });

    it("logs warn on quota exceeded", async () => {
      const rpcMock = vi.fn().mockResolvedValue({ data: null, error: { message: "quota_exceeded" } });
      adminMock.client.rpc = rpcMock;

      const { reserveFullReportRun } = await import("@/lib/billing/report-run-quota");
      const result = await reserveFullReportRun({
        userId: "user-quota",
        workspaceId: "ws-quota",
        decisionPassId: "pass-quota",
        inputVersion: 1,
        useAdminClient: true,
      });

      expect(result.ok).toBe(false);
      const warnLogs = consoleWarnSpy.mock.calls.map(c => JSON.parse(c[0]));
      const exceededLog = warnLogs.find(l => l.msg === "quota_exceeded");
      expect(exceededLog).toBeDefined();
    });

    it("logs quota consumption details", async () => {
      const rpcMock = vi.fn().mockResolvedValue({ data: { consumed: true, report_runs_used: 1 }, error: null });
      adminMock.client.rpc = rpcMock;

      const { consumeFullReportQuota } = await import("@/lib/billing/report-run-quota");
      const result = await consumeFullReportQuota({
        reportRunId: "report-run-123",
        decisionPassId: "pass-quota",
        userId: "user-quota",
      });

      expect(result.consumed).toBe(true);
      const infoLogs = consoleInfoSpy.mock.calls.map(c => JSON.parse(c[0]));
      
      const consumeStartedLog = infoLogs.find(l => l.msg === "quota_consume_started");
      expect(consumeStartedLog).toBeDefined();
      
      const consumedLog = infoLogs.find(l => l.msg === "quota_consumed");
      expect(consumedLog).toBeDefined();
    });

    it("logs checkout start and success", async () => {
      const mockSupabase = {
        auth: {
          getUser: vi.fn().mockResolvedValue({
            data: { user: { id: "user-checkout", email: "user-checkout@example.com" } },
            error: null,
          }),
        },
        from: vi.fn().mockImplementation(() => {
          const chain = {
            insert: vi.fn().mockResolvedValue({ data: null, error: null }),
          };
          return chain;
        }),
      };

      vi.mocked(createClient).mockReturnValue(
        mockSupabase as unknown as ReturnType<typeof createClient>
      );

      mockStripeCreate.mockResolvedValue({
        id: "cs_checkout_logging",
        url: "https://checkout.stripe.com/c/pay/cs_checkout_logging",
        customer: null,
      });

      const { POST } = await import("@/app/api/stripe/checkout/route");
      const response = await POST(
        new Request("http://localhost/api/stripe/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json", origin: "http://localhost:3000" },
          body: JSON.stringify({ purpose: "decision_pass", workspaceId: "ws-checkout" }),
        })
      );

      expect(response.status).toBe(200);

      const infoLogs = consoleInfoSpy.mock.calls.map(c => JSON.parse(c[0]));
      
      const startedLog = infoLogs.find(l => l.msg === "stripe_checkout_started");
      expect(startedLog).toBeDefined();
      expect(startedLog?.userId).toBe("user-checkout");
      expect(startedLog?.workspaceId).toBe("ws-checkout");
      expect(startedLog?.requestId).toBeDefined();

      const createdLog = infoLogs.find(l => l.msg === "stripe_checkout_created");
      expect(createdLog).toBeDefined();
      expect(createdLog?.stripeSessionId).toBe("cs_checkout_logging");
      expect(createdLog?.requestId).toBeDefined();
    });

    it("logs checkout db failure and returns generic message and requestId", async () => {
      const mockSupabase = {
        auth: {
          getUser: vi.fn().mockResolvedValue({
            data: { user: { id: "user-checkout", email: "user-checkout@example.com" } },
            error: null,
          }),
        },
        from: vi.fn().mockImplementation(() => {
          const chain = {
            insert: vi.fn().mockResolvedValue({ data: null, error: { message: "DB Error inserting session" } }),
          };
          return chain;
        }),
      };

      vi.mocked(createClient).mockReturnValue(
        mockSupabase as unknown as ReturnType<typeof createClient>
      );

      mockStripeCreate.mockResolvedValue({
        id: "cs_checkout_logging_fail",
        url: "https://checkout.stripe.com/c/pay/cs_checkout_logging_fail",
        customer: null,
      });

      const { POST } = await import("@/app/api/stripe/checkout/route");
      const response = await POST(
        new Request("http://localhost/api/stripe/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json", origin: "http://localhost:3000" },
          body: JSON.stringify({ purpose: "decision_pass", workspaceId: "ws-checkout" }),
        })
      );

      expect(response.status).toBe(500);
      const body = await response.json();
      expect(body.error).toBe("Failed to initiate checkout");
      expect(body.errorId).toBeDefined();

      const errorLogs = consoleErrorSpy.mock.calls.map(c => JSON.parse(c[0]));
      const dbFailedLog = errorLogs.find(l => l.msg === "stripe_checkout_db_failed");
      expect(dbFailedLog).toBeDefined();
      expect(dbFailedLog?.error).toBe("DB Error inserting session");
    });

    it("logs general checkout failure and returns generic message and requestId", async () => {
      const mockSupabase = {
        auth: {
          getUser: vi.fn().mockResolvedValue({
            data: { user: { id: "user-checkout", email: "user-checkout@example.com" } },
            error: null,
          }),
        },
        from: vi.fn().mockImplementation(() => {
          const chain = {
            insert: vi.fn().mockResolvedValue({ data: null, error: null }),
          };
          return chain;
        }),
      };

      vi.mocked(createClient).mockReturnValue(
        mockSupabase as unknown as ReturnType<typeof createClient>
      );

      mockStripeCreate.mockRejectedValue(new Error("Stripe API error"));

      const { POST } = await import("@/app/api/stripe/checkout/route");
      const response = await POST(
        new Request("http://localhost/api/stripe/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json", origin: "http://localhost:3000" },
          body: JSON.stringify({ purpose: "decision_pass", workspaceId: "ws-checkout" }),
        })
      );

      expect(response.status).toBe(500);
      const body = await response.json();
      expect(body.error).toBe("Internal server error");
      expect(body.errorId).toBeDefined();

      const errorLogs = consoleErrorSpy.mock.calls.map(c => JSON.parse(c[0]));
      const failedLog = errorLogs.find(l => l.msg === "stripe_checkout_failed");
      expect(failedLog).toBeDefined();
      expect(failedLog?.error).toBe("Stripe API error");
    });

    it("logs webhook processing failure and returns generic error response", async () => {
      const originalFrom = adminMock.client.from;
      adminMock.client.from = vi.fn().mockImplementation((table: string) => {
        if (table === "processed_stripe_events") {
          return {
            insert: vi.fn().mockResolvedValue({
              data: null,
              error: { code: "OTHER_ERR", message: "Database failure on insert" },
            }),
          };
        }
        return originalFrom(table);
      });

      const stripeEvent = {
        id: "evt_webhook_fail",
        type: "checkout.session.completed",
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

      expect(response.status).toBe(500);
      const text = await response.text();
      expect(text).toBe("Webhook processing failed");

      const errorLogs = consoleErrorSpy.mock.calls.map(c => JSON.parse(c[0]));
      const failedLog = errorLogs.find(l => l.msg === "stripe_webhook_processing_failed");
      expect(failedLog).toBeDefined();
      expect(failedLog?.error?.message).toBe("Database failure on insert");

      adminMock.client.from = originalFrom;
    });

    it("logs webhook processing exception and returns generic error response", async () => {
      const originalFrom = adminMock.client.from;
      adminMock.client.from = vi.fn().mockImplementation(() => {
        throw new Error("Unexpected database exception");
      });

      const stripeEvent = {
        id: "evt_webhook_throw",
        type: "checkout.session.completed",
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

      expect(response.status).toBe(500);
      const text = await response.text();
      expect(text).toBe("Webhook processing failed");

      const errorLogs = consoleErrorSpy.mock.calls.map(c => JSON.parse(c[0]));
      const failedLog = errorLogs.find(l => l.msg === "stripe_webhook_processing_failed");
      expect(failedLog).toBeDefined();
      expect(failedLog?.error?.message).toBe("Unexpected database exception");

      adminMock.client.from = originalFrom;
    });
  });
});
