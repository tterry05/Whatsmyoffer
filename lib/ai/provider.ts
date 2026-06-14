import { z } from "zod";
import { parseOfferWithGemini } from "@/lib/ai/gemini";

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

export const GEMINI_MODEL_FLASH_LITE = "gemini-2.5-flash-lite";
export const GEMINI_MODEL_FLASH = "gemini-2.5-flash";
export const GEMINI_MODEL_PRO = "gemini-2.5-pro";

export function geminiModelForRoute(route: AiModelRoute = "flash_lite"): string {
  const modelByRoute: Record<AiModelRoute, string> = {
    flash_lite: GEMINI_MODEL_FLASH_LITE,
    flash: GEMINI_MODEL_FLASH,
    pro: GEMINI_MODEL_PRO,
  };
  return modelByRoute[route];
}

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
  return {
    provider: "google",
    model: geminiModelForRoute(route),
    route,
  };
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

  const parsed = await parseOfferWithGemini({ text: input.text, modelRoute: route });
  return { parsed, metadata };
}
