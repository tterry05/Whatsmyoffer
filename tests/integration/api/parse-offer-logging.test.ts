import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { POST } from "@/app/api/parse-offer/route";

vi.mock("@/lib/security/verify-request-origin", () => ({
  verifySameOriginRequest: vi.fn().mockReturnValue(true),
  csrfForbiddenResponse: vi.fn().mockImplementation(() => new Response("Forbidden", { status: 403 })),
}));

vi.mock("@/lib/security/rate-limit", () => ({
  checkRateLimit: vi.fn().mockReturnValue({ ok: true, retryAfterSec: 0 }),
  rateLimitExceededResponse: vi.fn().mockImplementation(() => new Response("Rate limit exceeded", { status: 429 })),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn().mockReturnValue({
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: { id: "user-123" } },
        error: null,
      }),
    },
  }),
}));

const mockDispatch = vi.hoisted(() => vi.fn());
vi.mock("@/lib/trigger/dispatch", () => ({
  dispatchParseOfferJob: mockDispatch,
}));

describe("API parse-offer logging integration", () => {
  let infoSpy: ReturnType<typeof vi.spyOn>;
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    process.env.LOG_LEVEL = "debug";
    mockDispatch.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.LOG_LEVEL;
  });

  it("logs offer_parsing_started and offer_parsing_completed on success", async () => {
    mockDispatch.mockResolvedValue({
      parsed: {
        fields: {
          title: "Software Engineer",
          base: 150000,
        },
      },
      metadata: {
        model: "gemini-2.5-flash",
      },
    });

    const request = new Request("http://localhost/api/parse-offer", {
      method: "POST",
      body: JSON.stringify({ text: "Super nice job offer" }),
    });

    const res = await POST(request);
    expect(res.status).toBe(200);

    const infoCalls = infoSpy.mock.calls.map(c => JSON.parse(c[0]));
    const startLog = infoCalls.find(c => c.msg === "offer_parsing_started");
    expect(startLog).toBeDefined();
    expect(startLog.textLength).toBe(20);
    expect(startLog.text).toBeUndefined(); // Verify privacy: no raw text field logged

    const completeLog = infoCalls.find(c => c.msg === "offer_parsing_completed");
    expect(completeLog).toBeDefined();
    expect(completeLog.model).toBe("gemini-2.5-flash");
    expect(completeLog.fieldsCount).toBe(2);
  });

  it("logs offer_parsing_failed on error dispatch", async () => {
    mockDispatch.mockRejectedValue(new Error("Dispatch error"));

    const request = new Request("http://localhost/api/parse-offer", {
      method: "POST",
      body: JSON.stringify({ text: "Super nice job offer" }),
    });

    const res = await POST(request);
    expect(res.status).toBe(500);

    const errorCalls = errorSpy.mock.calls.map(c => JSON.parse(c[0]));
    const failLog = errorCalls.find(c => c.msg === "offer_parsing_failed");
    expect(failLog).toBeDefined();
    expect(failLog.error.message).toBe("Dispatch error");
  });
});
