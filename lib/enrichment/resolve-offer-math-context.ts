import { readEnrichmentCache } from "@/lib/enrichment/cache";
import {
  costOfLivingCacheKey,
  taxCacheKey,
} from "@/lib/enrichment/cache-keys";

export interface OfferMathContext {
  colIndex?: number;
  totalEffectiveTaxRate?: number;
}

export async function resolveOfferMathContexts(
  offers: Array<{
    id: string;
    city?: string | null;
    state?: string | null;
  }>
): Promise<Record<string, OfferMathContext>> {
  const result: Record<string, OfferMathContext> = {};

  await Promise.all(
    offers.map(async (offer) => {
      const ctx: OfferMathContext = {};

      if (offer.state) {
        const taxCached = await readEnrichmentCache(taxCacheKey(offer.state), "tax");
        const rate = taxCached?.payload.totalEffectiveRate;
        if (rate != null && Number.isFinite(Number(rate))) {
          ctx.totalEffectiveTaxRate = Number(rate);
        }
      }

      if (offer.city && offer.state) {
        const colCached = await readEnrichmentCache(
          costOfLivingCacheKey(offer.city, offer.state),
          "cost_of_living"
        );
        const colIndex = colCached?.payload.colIndex;
        if (colIndex != null && Number.isFinite(Number(colIndex))) {
          ctx.colIndex = Number(colIndex);
        }
      }

      result[offer.id] = ctx;
    })
  );

  return result;
}

export async function resolveSingleOfferMathContext(
  city?: string | null,
  state?: string | null
): Promise<OfferMathContext> {
  const contexts = await resolveOfferMathContexts([{ id: "single", city, state }]);
  return contexts.single ?? {};
}
