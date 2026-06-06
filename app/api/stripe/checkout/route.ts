import { createClient } from "@/lib/supabase/server";
import {
  DECISION_PASS_PRICE_CENTS,
  TOPUP_PRICE_CENTS,
} from "@/lib/billing/pricing";
import { env } from "@/lib/env";
import { NextResponse } from "next/server";
import Stripe from "stripe";

function getStripeClient(): Stripe {
  return new Stripe(env.STRIPE_SECRET_KEY, {
    apiVersion: "2026-04-22.dahlia" as never,
  });
}

export async function POST(request: Request) {
  try {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let body: { purpose?: string; workspaceId?: string };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const { purpose, workspaceId } = body;

    if (!purpose || !["decision_pass", "topup"].includes(purpose)) {
      return NextResponse.json({ error: "Invalid or missing purpose" }, { status: 400 });
    }

    const isDecisionPass = purpose === "decision_pass";
    const priceCents = isDecisionPass ? DECISION_PASS_PRICE_CENTS : TOPUP_PRICE_CENTS;
    const priceId = isDecisionPass
      ? env.STRIPE_DECISION_PASS_PRICE_ID
      : env.STRIPE_TOPUP_PRICE_ID;

    const siteUrl = env.NEXT_PUBLIC_SITE_URL;
    const stripe = getStripeClient();

    const lineItem: Stripe.Checkout.SessionCreateParams.LineItem = priceId
      ? { price: priceId, quantity: 1 }
      : {
          price_data: {
            currency: "usd",
            product_data: {
              name: isDecisionPass
                ? "What's My Offer - Decision Pass"
                : "What's My Offer - 3 Report Run Top-up",
            },
            unit_amount: priceCents,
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
        purpose,
        workspace_id: workspaceId || "",
      },
      customer_email: user.email ?? undefined,
    });

    const { error: dbError } = await supabase
      .from("stripe_checkout_sessions")
      .insert({
        user_id: user.id,
        stripe_checkout_session_id: session.id,
        stripe_customer_id: (session.customer as string) || null,
        mode: "payment",
        purpose: purpose === "topup" ? "rerun_topup" : purpose,
        status: "pending",
        amount_cents: priceCents,
        currency: "usd",
        metadata: {
          user_id: user.id,
          purpose,
          workspace_id: workspaceId || null,
        },
      });

    if (dbError) {
      return NextResponse.json({ error: dbError.message }, { status: 500 });
    }

    return NextResponse.json({ url: session.url });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
