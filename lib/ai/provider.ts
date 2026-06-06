import { z } from "zod";
import { normalizeOfferField } from "@/lib/offers/field-values";

export const ParsedOfferSchema = z.object({
  schemaVersion: z.literal(1),
  fields: z.record(
    z.string(),
    z.object({
      value: z.unknown().nullable(),
      state: z.enum(["known", "unknown", "needs_review"]),
      source: z.enum(["manual", "parsed", "enriched", "system"]),
      confidence: z.number().min(0).max(1).optional(),
      reviewedAt: z.string().optional(),
    })
  ),
  summary: z.object({
    companyName: z.string().nullable(),
    title: z.string().nullable(),
    city: z.string().nullable(),
    state: z.string().nullable(),
    baseSalary: z.number().nullable(),
  }),
});

export type ParsedOffer = z.infer<typeof ParsedOfferSchema>;
export type AiModelRoute = "flash_lite" | "flash" | "pro";

export interface ParseOfferInput {
  text: string;
  modelRoute?: AiModelRoute;
}

export interface AiProviderMetadata {
  provider: string;
  model: string;
  route: AiModelRoute;
}

type ParseOfferImpl = (input: ParseOfferInput) => Promise<ParsedOffer>;

let parseOfferImpl: ParseOfferImpl | null = null;

export function setParseOfferImpl(impl: ParseOfferImpl | null) {
  parseOfferImpl = impl;
}

function routeToModel(route: AiModelRoute = "flash_lite"): AiProviderMetadata {
  const modelByRoute: Record<AiModelRoute, string> = {
    flash_lite: "gemini-2.5-flash-lite",
    flash: "gemini-2.5-flash",
    pro: "gemini-2.5-pro",
  };
  return {
    provider: "google",
    model: modelByRoute[route],
    route,
  };
}

function parseOfferFromText(text: string): ParsedOffer {
  const salaryMatch =
    text.match(/\$([\d,]+)\s*(?:base|salary)/i) ||
    text.match(/(?:base|salary)[^\d$]*\$([\d,]+)/i);
  const baseSalary = salaryMatch ? Number(salaryMatch[1].replace(/,/g, "")) : null;

  const companyMatch = text.match(
    /(?:offer from|at|from)\s+([A-Za-z0-9][A-Za-z0-9 .&'-]+?)(?=\s+as\b|\s+in\b|,|\.|$)/i
  );
  const companyName = companyMatch ? companyMatch[1].trim() : null;

  const titleMatch = text.match(/(?:as|role:?)\s+([A-Za-z0-9][A-Za-z0-9 /.-]+)/i);
  const title = titleMatch ? titleMatch[1].trim() : null;

  const locationMatch = text.match(/([A-Za-z .'-]+),\s*([A-Z]{2})\b/);
  const city = locationMatch ? locationMatch[1].trim() : null;
  const state = locationMatch ? locationMatch[2] : null;

  const fields: ParsedOffer["fields"] = {
    companyName: normalizeOfferField({
      value: companyName,
      state: companyName ? "known" : "unknown",
      source: "parsed",
      confidence: companyName ? 0.75 : 0.2,
    }),
    title: normalizeOfferField({
      value: title,
      state: title ? "known" : "unknown",
      source: "parsed",
      confidence: title ? 0.7 : 0.2,
    }),
    city: normalizeOfferField({
      value: city,
      state: city ? "known" : "unknown",
      source: "parsed",
      confidence: city ? 0.65 : 0.2,
    }),
    state: normalizeOfferField({
      value: state,
      state: state ? "known" : "unknown",
      source: "parsed",
      confidence: state ? 0.65 : 0.2,
    }),
    baseSalary: normalizeOfferField({
      value: baseSalary,
      state: baseSalary === null ? "unknown" : "known",
      source: "parsed",
      confidence: baseSalary === null ? 0.2 : 0.85,
    }),
    signingBonus: normalizeOfferField({
      value: null,
      state: "unknown",
      source: "parsed",
      confidence: 0.1,
    }),
  };

  return ParsedOfferSchema.parse({
    schemaVersion: 1,
    fields,
    summary: {
      companyName,
      title,
      city,
      state,
      baseSalary,
    },
  });
}

export async function parseOfferEphemeral(
  input: ParseOfferInput
): Promise<{ parsed: ParsedOffer; metadata: AiProviderMetadata }> {
  const route = input.modelRoute ?? "flash_lite";
  const metadata = routeToModel(route);

  if (parseOfferImpl) {
    const parsed = await parseOfferImpl(input);
    return { parsed: ParsedOfferSchema.parse(parsed), metadata };
  }

  return {
    parsed: parseOfferFromText(input.text),
    metadata,
  };
}
