import { env } from "@/lib/env";
import { processStripeWebhookEvent } from "@/lib/billing/stripe-ledger";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { logger } from "@/lib/logging/logger";

function getStripeClient(): Stripe {
  return new Stripe(env.STRIPE_SECRET_KEY, {
    apiVersion: "2026-04-22.dahlia" as never,
  });
}

export async function POST(request: Request) {
  const payload = await request.text();
  const sig = request.headers.get("stripe-signature");
  const webhookSecret = env.STRIPE_WEBHOOK_SECRET;

  let event: Stripe.Event;

  try {
    event = getStripeClient().webhooks.constructEvent(payload, sig || "", webhookSecret);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    logger.error("stripe_webhook_signature_failed", { error: err instanceof Error ? err : new Error(message) });
    return new Response(`Webhook signature verification failed: ${message}`, {
      status: 400,
    });
  }

  const log = logger.child({ stripeEventId: event.id, eventType: event.type });
  log.info("stripe_webhook_received");

  try {
    const result = await processStripeWebhookEvent(event);
    if (!result.success) {
      const dbErr = new Error(result.error || "Unknown database processing error");
      log.error("stripe_webhook_processing_failed", { error: dbErr });
      return new Response(`Webhook processing failed: ${result.error}`, {
        status: 500,
      });
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    log.error("stripe_webhook_processing_failed", { error: err instanceof Error ? err : new Error(message) });
    return new Response(`Webhook processing error: ${message}`, {
      status: 500,
    });
  }
}
