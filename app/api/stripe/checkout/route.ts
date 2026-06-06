import { createClient } from "@/lib/supabase/server";
import { env } from "@/lib/env";
import { NextResponse } from "next/server";
import Stripe from "stripe";

const stripe = new Stripe(env.STRIPE_SECRET_KEY || "sk_test_dummy", {
  apiVersion: "2026-04-22.dahlia" as never,
});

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

    const priceCents = purpose === "decision_pass" ? 2900 : 900;
    const name =
      purpose === "decision_pass"
        ? "What's My Offer - Decision Pass"
        : "What's My Offer - 3 Report Run Top-up";

    const siteUrl = env.NEXT_PUBLIC_SITE_URL || "https://whatsmyoffer.app";
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name,
            },
            unit_amount: priceCents,
          },
          quantity: 1,
        },
      ],
      success_url: `${siteUrl}/workspace?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl}/workspace`,
      metadata: {
        user_id: user.id,
        purpose,
        workspace_id: workspaceId || null,
      },
      customer_email: user.email,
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
