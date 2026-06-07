import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { env } from "@/lib/env";
import { normalizeOfferField } from "@/lib/offers/field-values";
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
  equityAnnualizedValue: z.number().nullable(),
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

function buildParsedOffer(raw: z.infer<typeof ParsedOfferJsonSchema>): ParsedOffer {
  const fields: ParsedOffer["fields"] = {
    companyName: normalizeOfferField({
      value: raw.companyName,
      state: raw.companyName ? "known" : "unknown",
      source: "parsed",
      confidence: raw.companyName ? 0.85 : 0.2,
    }),
    title: normalizeOfferField({
      value: raw.title,
      state: raw.title ? "known" : "unknown",
      source: "parsed",
      confidence: raw.title ? 0.8 : 0.2,
    }),
    city: normalizeOfferField({
      value: raw.city,
      state: raw.city ? "known" : "unknown",
      source: "parsed",
      confidence: raw.city ? 0.75 : 0.2,
    }),
    state: normalizeOfferField({
      value: raw.state,
      state: raw.state ? "known" : "unknown",
      source: "parsed",
      confidence: raw.state ? 0.75 : 0.2,
    }),
    baseSalary: normalizeOfferField({
      value: raw.baseSalary,
      state: raw.baseSalary === null ? "unknown" : "known",
      source: "parsed",
      confidence: raw.baseSalary === null ? 0.2 : 0.9,
    }),
    signingBonus: normalizeOfferField({
      value: raw.signingBonus,
      state: raw.signingBonus === null ? "unknown" : "known",
      source: "parsed",
      confidence: raw.signingBonus === null ? 0.2 : 0.8,
    }),
    targetBonusPct: normalizeOfferField({
      value: raw.targetBonusPct,
      state: raw.targetBonusPct === null ? "unknown" : "known",
      source: "parsed",
      confidence: raw.targetBonusPct === null ? 0.2 : 0.75,
    }),
    equityAnnualizedValue: normalizeOfferField({
      value: raw.equityAnnualizedValue,
      state: raw.equityAnnualizedValue === null ? "unknown" : "known",
      source: "parsed",
      confidence: raw.equityAnnualizedValue === null ? 0.2 : 0.75,
    }),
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
                "Extract structured compensation fields from the offer text.",
                "Return JSON only with keys:",
                "companyName, title, city, state, baseSalary, signingBonus, targetBonusPct, equityAnnualizedValue.",
                "Use null for unknown values. Do not invent numbers.",
                "",
                input.text,
              ].join("\n"),
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            companyName: { type: "string", nullable: true },
            title: { type: "string", nullable: true },
            city: { type: "string", nullable: true },
            state: { type: "string", nullable: true },
            baseSalary: { type: "number", nullable: true },
            signingBonus: { type: "number", nullable: true },
            targetBonusPct: { type: "number", nullable: true },
            equityAnnualizedValue: { type: "number", nullable: true },
          },
          required: [
            "companyName",
            "title",
            "city",
            "state",
            "baseSalary",
            "signingBonus",
            "targetBonusPct",
            "equityAnnualizedValue",
          ],
        },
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
