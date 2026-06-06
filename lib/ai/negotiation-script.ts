import { GoogleGenAI } from "@google/genai";
import { GEMINI_MODEL_FLASH } from "@/lib/ai/provider";
import { env } from "@/lib/env";

export interface NegotiationScriptInput {
  workspaceId: string;
  targetOfferId: string;
  tone: "professional" | "assertive" | "warm";
  audience: "recruiter" | "hiring_manager" | "hr";
  context?: string;
}

let client: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!client) {
    client = new GoogleGenAI({ apiKey: env.GOOGLE_GENERATIVE_AI_API_KEY });
  }
  return client;
}

export async function generateNegotiationScript(
  input: NegotiationScriptInput
): Promise<string> {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: GEMINI_MODEL_FLASH,
    contents: [
      {
        role: "user",
        parts: [
          {
            text: [
              "Draft a salary negotiation email.",
              `Tone: ${input.tone}`,
              `Audience: ${input.audience}`,
              "Keep it concise and professional.",
              "Do not name competing companies unless the user explicitly opted in.",
              "Do not include legal or tax advice inside the email body.",
              "",
              `Target offer: ${input.targetOfferId}`,
              `Workspace: ${input.workspaceId}`,
              input.context ? `Context: ${input.context}` : "",
            ]
              .filter(Boolean)
              .join("\n"),
          },
        ],
      },
    ],
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error("Gemini returned an empty negotiation script");
  }

  return text;
}
