import { GoogleGenAI } from "@google/genai";
import { GEMINI_MODEL_FLASH } from "@/lib/ai/provider";
import { env } from "@/lib/env";
import { logger } from "@/lib/logging/logger";

export type AiExportFormat = "summary_pdf" | "comparison_table" | "negotiation_brief";

export interface AiExportInput {
  workspaceId: string;
  reportRunId: string;
  format: AiExportFormat;
  reportSnapshot: Record<string, unknown>;
}

let client: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!client) {
    client = new GoogleGenAI({ apiKey: env.GOOGLE_GENERATIVE_AI_API_KEY });
  }
  return client;
}

export async function generateAiExportArtifact(
  input: AiExportInput
): Promise<{ content: string; format: AiExportFormat }> {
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
                "Generate an export artifact for a completed What's My Offer report.",
                `Format: ${input.format}`,
                "Use markdown structure suitable for PDF or copy/paste export.",
                "Decision support only — not tax, legal, or financial advice.",
                "",
                `Workspace: ${input.workspaceId}`,
                `Report run: ${input.reportRunId}`,
                `Snapshot: ${JSON.stringify(input.reportSnapshot)}`,
              ].join("\n"),
            },
          ],
        },
      ],
    });

    const durationMs = performance.now() - start;

    const text = response.text?.trim();
    if (!text) {
      throw new Error("Gemini returned an empty AI export artifact");
    }

    logger.info("gemini_call_succeeded", {
      modelName: GEMINI_MODEL_FLASH,
      durationMs,
    });

    return { content: text, format: input.format };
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
