import { z } from "zod";

export const OfferFieldValueSchema = z.union([
  z.number(),
  z.string(),
  z.boolean(),
  z.null(),
]);

export const OfferFieldStateSchema = z.enum(["known", "unknown", "needs_review"]);

export const OfferFieldSourceSchema = z.enum(["manual", "parsed", "enriched", "system"]);

export const OfferFieldSchema = z.object({
  value: OfferFieldValueSchema,
  state: OfferFieldStateSchema,
  source: OfferFieldSourceSchema,
  confidence: z.number().optional(),
  reviewedAt: z.string().optional(),
});

export const OfferFieldValuesSchema = z.object({
  schemaVersion: z.number().int().positive(),
  fields: z.record(z.string(), OfferFieldSchema),
});

export type OfferFieldValues = z.infer<typeof OfferFieldValuesSchema>;
