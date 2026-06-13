import { GoogleGenAI } from "@google/genai";
import { GEMINI_MODEL_FLASH } from "@/lib/ai/provider";
import { env } from "@/lib/env";
import type { EnrichmentResult } from "@/lib/enrichment/providers";
import type { ReportOfferInput } from "@/lib/reports/build-snapshot";
import { logger } from "@/lib/logging/logger";

export interface ReportNarrativeInput {
  workspaceId: string;
  offers: ReportOfferInput[];
  enrichmentByOfferId: Record<string, EnrichmentResult[]>;
}

let client: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!client) {
    client = new GoogleGenAI({ apiKey: env.GOOGLE_GENERATIVE_AI_API_KEY });
  }
  return client;
}

export async function generateReportNarrative(
  input: ReportNarrativeInput
): Promise<string> {
  const offerSummaries = input.offers.map((offer) => ({
    offerId: offer.id,
    companyName: offer.companyName,
    title: offer.title ?? null,
    location:
      offer.city && offer.state ? `${offer.city}, ${offer.state}` : "unspecified",
    baseSalary: offer.baseSalary ?? null,
    adjustedValue: offer.adjustedValue ?? null,
    enrichment: (input.enrichmentByOfferId[offer.id] ?? []).map((result) => ({
      category: result.category,
      provider: result.provider,
      degraded: result.degraded,
      payload: result.payload,
    })),
  }));

  const ai = getGeminiClient();
  const start = performance.now();
  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL_FLASH,
      contents: [
        {
          role: "user",
          parts: [
            {
              text: [
                "Create a concise What's My Offer full report narrative.",
                "This is educational decision support — not tax, legal, or financial advice.",
                "Explain adjusted value drivers, risk flags, and negotiation targets across all offers.",
                "Do not invent fields absent from the structured inputs.",
                "When enrichment.degraded is true or payload.status is unknown, say data is limited — do not guess numbers.",
                "Never cite exact adjusted values; describe relative tradeoffs only.",
                "",
                `Workspace: ${input.workspaceId}`,
                `Offers (${input.offers.length}): ${JSON.stringify(offerSummaries)}`,
              ].join("\n"),
            },
          ],
        },
      ],
    });

    const durationMs = performance.now() - start;

    const text = response.text?.trim();
    if (!text) {
      throw new Error("Gemini returned an empty narrative response");
    }

    logger.info("gemini_call_succeeded", {
      modelName: GEMINI_MODEL_FLASH,
      durationMs,
    });

    return text;
  } catch (error) {
    const durationMs = performance.now() - start;
    logger.error("gemini_call_failed", {
      modelName: GEMINI_MODEL_FLASH,
      durationMs,
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
}

/**
 * Append a structured "## Data sources" section to the narrative.
 * Each entry shows the source label, optional URL, and the categories it covers.
 */
export function appendSourcesSection(
  narrative: string,
  appendix: Array<{ label: string; url?: string; categories: string[] }>
): string {
  if (!appendix.length) return narrative;
  const lines = appendix.map(
    (s) => `- ${s.label}${s.url ? ` (${s.url})` : ""}: ${s.categories.join(", ")}`
  );
  return `${narrative.trim()}\n\n## Data sources\n${lines.join("\n")}`;
}
