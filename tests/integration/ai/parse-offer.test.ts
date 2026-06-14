import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createClient } from "@/lib/supabase/server";
import {
  setParseOfferImpl,
  ParsedOfferSchema,
  type ParsedOffer,
} from "@/lib/ai/provider";

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

describe("ephemeral offer parsing", () => {
  const persistedTables: string[] = [];

  beforeEach(() => {
    persistedTables.length = 0;
    setParseOfferImpl(null);

    const mockSupabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: "user-1", email: "user-1@example.com" } },
          error: null,
        }),
      },
      from: vi.fn().mockImplementation((table: string) => {
        persistedTables.push(table);
        throw new Error(`Unexpected persistence to ${table}`);
      }),
      storage: {
        from: vi.fn().mockImplementation((bucket: string) => {
          persistedTables.push(`storage:${bucket}`);
          throw new Error(`Unexpected storage write to ${bucket}`);
        }),
      },
    };

    vi.mocked(createClient).mockReturnValue(
      mockSupabase as unknown as ReturnType<typeof createClient>
    );
  });

  afterEach(() => {
    setParseOfferImpl(null);
  });

  it("returns structured fields without persisting raw source text", async () => {
    setParseOfferImpl(async (): Promise<ParsedOffer> => ({
      schemaVersion: 1,
      fields: {
        companyName: {
          value: "Acme Corp",
          state: "known",
          source: "parsed",
          confidence: 0.85,
        },
        baseSalary: {
          value: 145000,
          state: "known",
          source: "parsed",
          confidence: 0.9,
        },
      },
      summary: {
        companyName: "Acme Corp",
        title: null,
        city: null,
        state: null,
        baseSalary: 145000,
      },
    }));

    const { POST } = await import("@/app/api/parse-offer/route");
    const response = await POST(
      new Request("http://localhost/api/parse-offer", {
        method: "POST",
        headers: { "Content-Type": "application/json", origin: "http://localhost:3000" },
        body: JSON.stringify({
          text: "Offer from Acme Corp as Senior Engineer in Austin, TX with $145,000 base salary.",
        }),
      })
    );

    const body = await response.json();
    expect(response.status).toBe(200);
    expect(ParsedOfferSchema.parse(body.parsed)).toBeTruthy();
    expect(body.parsed.summary.companyName).toBe("Acme Corp");
    expect(body.parsed.summary.baseSalary).toBe(145000);
    expect(body.metadata.provider).toBe("google");
    expect(persistedTables).toHaveLength(0);
  });

  it("keeps unknown numeric fields distinct from zero", async () => {
    setParseOfferImpl(async (): Promise<ParsedOffer> => ({
      schemaVersion: 1,
      fields: {
        baseSalary: {
          value: null,
          state: "unknown",
          source: "parsed",
          confidence: 0.2,
        },
        signingBonus: {
          value: null,
          state: "unknown",
          source: "parsed",
          confidence: 0.1,
        },
      },
      summary: {
        companyName: null,
        title: null,
        city: null,
        state: null,
        baseSalary: null,
      },
    }));

    const { POST } = await import("@/app/api/parse-offer/route");
    const response = await POST(
      new Request("http://localhost/api/parse-offer", {
        method: "POST",
        headers: { "Content-Type": "application/json", origin: "http://localhost:3000" },
        body: JSON.stringify({ text: "Competitive compensation package." }),
      })
    );

    const body = await response.json();
    expect(body.parsed.fields.baseSalary.value).toBeNull();
    expect(body.parsed.fields.baseSalary.state).toBe("unknown");
    expect(body.parsed.fields.signingBonus.value).not.toBe(0);
  });

  it("rejects unauthenticated requests", async () => {
    vi.mocked(createClient).mockReturnValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: null },
          error: new Error("Auth session missing"),
        }),
      },
    } as unknown as ReturnType<typeof createClient>);

    const { POST } = await import("@/app/api/parse-offer/route");
    const response = await POST(
      new Request("http://localhost/api/parse-offer", {
        method: "POST",
        headers: { "Content-Type": "application/json", origin: "http://localhost:3000" },
        body: JSON.stringify({ text: "Offer details" }),
      })
    );

    expect(response.status).toBe(401);
  });
});
