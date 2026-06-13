import { createClient } from "@/lib/supabase/server";
import { DECISION_PASS_PRICE_CENTS } from "@/lib/billing/pricing";
import { env } from "@/lib/env";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { logger } from "@/lib/logging/logger";
import {
  csrfForbiddenResponse,
  verifySameOriginRequest,
} from "@/lib/security/verify-request-origin";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/security/rate-limit";

function getStripeClient(): Stripe {
  return new Stripe(env.STRIPE_SECRET_KEY, {
    apiVersion: "2026-04-22.dahlia" as never,
  });
}

export async function POST(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return csrfForbiddenResponse();
  }

  const requestId = crypto.randomUUID();
  const log = logger.child({ requestId });

  try {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rl = checkRateLimit(`stripe-checkout:${user.id}`, 10, 10 * 60 * 1000);
    if (!rl.ok) return rateLimitExceededResponse(rl.retryAfterSec);

    let body: { purpose?: string; workspaceId?: string };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const { purpose = "decision_pass", workspaceId } = body;

    log.info("stripe_checkout_started", { userId: user.id, workspaceId });

    if (purpose !== "decision_pass") {
      return NextResponse.json(
        { error: "Only Decision Pass checkout is supported. Purchase a new pass when quota is exhausted." },
        { status: 400 }
      );
    }

    const siteUrl = env.NEXT_PUBLIC_SITE_URL;
    const stripe = getStripeClient();
    const priceId = env.STRIPE_DECISION_PASS_PRICE_ID;

    const lineItem: Stripe.Checkout.SessionCreateParams.LineItem = priceId
      ? { price: priceId, quantity: 1 }
      : {
          price_data: {
            currency: "usd",
            product_data: {
              name: "What's My Offer - Decision Pass",
            },
            unit_amount: DECISION_PASS_PRICE_CENTS,
          },
          quantity: 1,
        };

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [lineItem],
      success_url: `${siteUrl}/workspace?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl}/workspace`,
      metadata: {
        user_id: user.id,
        purpose: "decision_pass",
        workspace_id: workspaceId || "",
      },
      customer_email: user.email ?? undefined,
    });

    log.info("stripe_checkout_created", { stripeSessionId: session.id });

    const { error: dbError } = await supabase.from("stripe_checkout_sessions").insert({
      user_id: user.id,
      stripe_checkout_session_id: session.id,
      stripe_customer_id: (session.customer as string) || null,
      mode: "payment",
      purpose: "decision_pass",
      status: "pending",
      amount_cents: DECISION_PASS_PRICE_CENTS,
      currency: "usd",
      metadata: {
        user_id: user.id,
        purpose: "decision_pass",
        workspace_id: workspaceId || null,
      },
    });

    if (dbError) {
      log.error("stripe_checkout_db_failed", { error: dbError.message });
      return NextResponse.json(
        { error: "Failed to initiate checkout", errorId: requestId },
        { status: 500 }
      );
    }

    return NextResponse.json({ url: session.url });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    log.error("stripe_checkout_failed", { error: errorMessage });
    return NextResponse.json(
      { error: "Internal server error", errorId: requestId },
      { status: 500 }
    );
  }
}
