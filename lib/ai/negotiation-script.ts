import { GoogleGenAI } from "@google/genai";
import { GEMINI_MODEL_FLASH } from "@/lib/ai/provider";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { logger } from "@/lib/logging/logger";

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

function formatCurrency(value: number | null | undefined): string {
  if (value == null) return "unknown";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function buildOfferSummaryBlock(input: {
  label: string;
  companyName: string;
  title: string | null;
  city: string | null;
  state: string | null;
  baseSalary: number | null;
  targetBonusValue: number | null;
  signingBonus: number | null;
  equityAnnualizedValue: number | null;
  adjustedValue: number | null;
}): string {
  return [
    `${input.label}: ${input.companyName}`,
    `Title: ${input.title ?? "unknown"}`,
    `Location: ${input.city && input.state ? `${input.city}, ${input.state}` : "unknown"}`,
    `Base salary: ${formatCurrency(input.baseSalary)}`,
    `Target bonus: ${formatCurrency(input.targetBonusValue)}`,
    `Signing bonus: ${formatCurrency(input.signingBonus)}`,
    `Equity (annualized): ${formatCurrency(input.equityAnnualizedValue)}`,
    `Adjusted value: ${formatCurrency(input.adjustedValue)}`,
  ].join("\n");
}

async function loadNegotiationContext(input: NegotiationScriptInput) {
  const supabase = createAdminClient();

  const { data: offers, error } = await supabase
    .from("offers")
    .select(
      "id, company_name, title, city, state, base_salary, target_bonus_value, signing_bonus, equity_annualized_value, adjusted_value, is_current_job, offer_order"
    )
    .eq("workspace_id", input.workspaceId)
    .order("offer_order", { ascending: true });

  if (error || !offers?.length) {
    throw new Error("Workspace offers not found for negotiation script");
  }

  const target = offers.find((offer) => offer.id === input.targetOfferId);
  if (!target) {
    throw new Error("Target offer not found in workspace");
  }

  const competitors = offers.filter((offer) => offer.id !== input.targetOfferId);

  return {
    targetBlock: buildOfferSummaryBlock({
      label: "Target offer",
      companyName: String(target.company_name),
      title: target.title,
      city: target.city,
      state: target.state,
      baseSalary: target.base_salary != null ? Number(target.base_salary) : null,
      targetBonusValue:
        target.target_bonus_value != null ? Number(target.target_bonus_value) : null,
      signingBonus: target.signing_bonus != null ? Number(target.signing_bonus) : null,
      equityAnnualizedValue:
        target.equity_annualized_value != null ? Number(target.equity_annualized_value) : null,
      adjustedValue: target.adjusted_value != null ? Number(target.adjusted_value) : null,
    }),
    competitorBlocks: competitors.map((offer, index) =>
      buildOfferSummaryBlock({
        label: `Competing offer ${index + 1}`,
        companyName: String(offer.company_name),
        title: offer.title,
        city: offer.city,
        state: offer.state,
        baseSalary: offer.base_salary != null ? Number(offer.base_salary) : null,
        targetBonusValue:
          offer.target_bonus_value != null ? Number(offer.target_bonus_value) : null,
        signingBonus: offer.signing_bonus != null ? Number(offer.signing_bonus) : null,
        equityAnnualizedValue:
          offer.equity_annualized_value != null ? Number(offer.equity_annualized_value) : null,
        adjustedValue: offer.adjusted_value != null ? Number(offer.adjusted_value) : null,
      })
    ),
  };
}

export async function generateNegotiationScript(
  input: NegotiationScriptInput
): Promise<string> {
  const { targetBlock, competitorBlocks } = await loadNegotiationContext(input);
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
                "Draft a salary negotiation email.",
                `Tone: ${input.tone}`,
                `Audience: ${input.audience}`,
                "Keep it concise and professional.",
                "Use the compensation details below. Do not invent numbers.",
                "Do not name competing companies unless the user explicitly opted in.",
                "Do not include legal or tax advice inside the email body.",
                "",
                targetBlock,
                "",
                competitorBlocks.length > 0
                  ? ["Other offers in this decision (refer generically as competing offers):", ...competitorBlocks].join(
                      "\n\n"
                    )
                  : "No competing offers provided.",
                input.context ? `\nAdditional user context: ${input.context}` : "",
              ]
                .filter(Boolean)
                .join("\n"),
            },
          ],
        },
      ],
    });

    const durationMs = performance.now() - start;

    const text = response.text?.trim();
    if (!text) {
      throw new Error("Gemini returned an empty negotiation script");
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
