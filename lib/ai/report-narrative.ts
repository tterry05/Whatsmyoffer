import { GoogleGenAI } from "@google/genai";
import { env } from "@/lib/env";
import type { EnrichmentResult } from "@/lib/enrichment/providers";

export interface ReportNarrativeInput {
  workspaceId: string;
  companyName: string;
  city?: string;
  state?: string;
  enrichmentResults: EnrichmentResult[];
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
  const location =
    input.city && input.state ? `${input.city}, ${input.state}` : "unspecified";

  const enrichmentSummary = input.enrichmentResults.map((result) => ({
    category: result.category,
    provider: result.provider,
    degraded: result.degraded,
    payload: result.payload,
  }));

  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [
      {
        role: "user",
        parts: [
          {
            text: [
              "Create a concise What's My Offer full report narrative.",
              "This is educational decision support — not tax, legal, or financial advice.",
              "Explain adjusted value drivers, risk flags, and negotiation targets.",
              "Do not invent fields absent from the structured inputs.",
              "",
              `Company: ${input.companyName}`,
              `Location: ${location}`,
              `Workspace: ${input.workspaceId}`,
              `Enrichment: ${JSON.stringify(enrichmentSummary)}`,
            ].join("\n"),
          },
        ],
      },
    ],
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error("Gemini returned an empty narrative response");
  }

  return text;
}
