import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { env } from "@/lib/env";
import { normalizeOfferField, type OfferField } from "@/lib/offers/field-values";
import { logger } from "@/lib/logging/logger";
import {
  ParsedOfferSchema,
  type AiModelRoute,
  type ParsedOffer,
} from "@/lib/ai/provider";

const ParsedOfferJsonSchema = z.object({
  companyName: z.string().nullable(),
  title: z.string().nullable(),
  city: z.string().nullable(),
  state: z.string().nullable(),
  baseSalary: z.number().nullable(),
  signingBonus: z.number().nullable(),
  targetBonusPct: z.number().nullable(),
  targetBonusValue: z.number().nullable(),
  equityAnnualizedValue: z.number().nullable(),
  remotePolicy: z.enum(["remote", "hybrid", "in_person"]).nullable(),
  weeklyHours: z.number().nullable(),
  ptoDays: z.number().nullable(),
  healthPremiumAnnual: z.number().nullable(),
  employer401kMatchPct: z.number().nullable(),
  commuteMinutesRoundTrip: z.number().nullable(),
  plannedHomeCity: z.string().nullable(),
  plannedHomeState: z.string().nullable(),
  carCostAnnual: z.number().nullable(),
  housingIntent: z.enum(["rent", "buy", "undecided"]).nullable(),
  vestingSchedule: z.string().nullable(),
  equityStage: z.string().nullable(),
});

function routeToModel(route: AiModelRoute): string {
  const modelByRoute: Record<AiModelRoute, string> = {
    flash_lite: "gemini-2.5-flash-lite",
    flash: "gemini-2.5-flash",
    pro: "gemini-2.5-pro",
  };
  return modelByRoute[route];
}

let client: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!client) {
    client = new GoogleGenAI({ apiKey: env.GOOGLE_GENERATIVE_AI_API_KEY });
  }
  return client;
}

function parsedField(
  value: unknown,
  opts: { fromDocument?: boolean; inferred?: boolean; confidence?: number }
): OfferField {
  const hasValue = value !== null && value !== undefined && value !== "";
  if (!hasValue) {
    return normalizeOfferField({ value: null, state: "unknown", source: "parsed", confidence: 0.2 });
  }
  if (opts.inferred) {
    return normalizeOfferField({
      value: value as string | number | boolean,
      state: "needs_review",
      source: "parsed",
      confidence: opts.confidence ?? 0.5,
    });
  }
  return normalizeOfferField({
    value: value as string | number | boolean,
    state: "known",
    source: "parsed",
    confidence: opts.confidence ?? (opts.fromDocument ? 0.85 : 0.75),
  });
}

function buildParsedOffer(raw: z.infer<typeof ParsedOfferJsonSchema>): ParsedOffer {
  const fields: ParsedOffer["fields"] = {
    companyName: parsedField(raw.companyName, { fromDocument: true }),
    title: parsedField(raw.title, { fromDocument: true }),
    city: parsedField(raw.city, { fromDocument: true }),
    state: parsedField(raw.state, { fromDocument: true }),
    baseSalary: parsedField(raw.baseSalary, { fromDocument: true, confidence: 0.9 }),
    signingBonus: parsedField(raw.signingBonus, { fromDocument: true }),
    targetBonusPct: parsedField(raw.targetBonusPct, { fromDocument: true }),
    targetBonusValue: parsedField(raw.targetBonusValue, { fromDocument: true }),
    equityAnnualizedValue: parsedField(raw.equityAnnualizedValue, { fromDocument: true }),
    remotePolicy: parsedField(raw.remotePolicy, { fromDocument: true }),
    weeklyHours: parsedField(raw.weeklyHours, { fromDocument: true }),
    ptoDays: parsedField(raw.ptoDays, { fromDocument: true }),
    healthPremiumAnnual: parsedField(raw.healthPremiumAnnual, { fromDocument: true }),
    employer401kMatchPct: parsedField(raw.employer401kMatchPct, { fromDocument: true }),
    commuteMinutesRoundTrip: parsedField(raw.commuteMinutesRoundTrip, {
      inferred: !raw.commuteMinutesRoundTrip && !!raw.city,
      confidence: raw.commuteMinutesRoundTrip ? 0.7 : 0.45,
    }),
    plannedHomeCity: parsedField(raw.plannedHomeCity ?? raw.city, { inferred: !raw.plannedHomeCity }),
    plannedHomeState: parsedField(raw.plannedHomeState ?? raw.state, { inferred: !raw.plannedHomeState }),
    carCostAnnual: parsedField(raw.carCostAnnual, { inferred: true, confidence: 0.4 }),
    housingIntent: parsedField(raw.housingIntent, { inferred: true, confidence: 0.35 }),
    vestingSchedule: parsedField(raw.vestingSchedule, { fromDocument: true }),
    equityStage: parsedField(raw.equityStage, { fromDocument: true }),
  };

  return ParsedOfferSchema.parse({
    schemaVersion: 1,
    fields,
    summary: {
      companyName: raw.companyName,
      title: raw.title,
      city: raw.city,
      state: raw.state,
      baseSalary: raw.baseSalary,
    },
  });
}

export async function parseOfferWithGemini(input: {
  text: string;
  modelRoute?: AiModelRoute;
}): Promise<ParsedOffer> {
  const model = routeToModel(input.modelRoute ?? "flash_lite");
  const ai = getGeminiClient();

  const start = performance.now();
  try {
    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [
            {
              text: [
                "Extract structured job-offer fields from the text.",
                "Return JSON only. Use null for unknown values from the document.",
                "Infer commuteMinutesRoundTrip, plannedHomeCity, carCostAnnual, housingIntent when reasonable — we will mark inferred values needs_review.",
                "Keys: companyName, title, city, state, baseSalary, signingBonus, targetBonusPct, targetBonusValue, equityAnnualizedValue, remotePolicy, weeklyHours, ptoDays, healthPremiumAnnual, employer401kMatchPct, commuteMinutesRoundTrip, plannedHomeCity, plannedHomeState, carCostAnnual, housingIntent, vestingSchedule, equityStage.",
                "",
                input.text,
              ].join("\n"),
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
      },
    });

    const durationMs = performance.now() - start;
    const text = response.text;
    if (!text) {
      throw new Error("Gemini returned an empty parse response");
    }

    const parsedJson = ParsedOfferJsonSchema.parse(JSON.parse(text));

    logger.info("gemini_call_succeeded", {
      modelName: model,
      durationMs,
    });

    return buildParsedOffer(parsedJson);
  } catch (error) {
    const durationMs = performance.now() - start;
    logger.error("gemini_call_failed", {
      modelName: model,
      durationMs,
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
}
