import {
  DECISION_PASS_PRICE_CENTS,
  DECISION_PASS_REPORT_LIMIT,
} from "@/lib/billing/pricing";
import { createAdminClient } from "@/lib/supabase/admin";
import Stripe from "stripe";

export async function processStripeWebhookEvent(event: Stripe.Event): Promise<{
  success: boolean;
  error?: string;
  status?: string;
}> {
  const adminClient = createAdminClient();
  const eventId = event.id;
  const eventType = event.type;

  if (!eventId || !eventType) {
    return { success: false, error: "Missing event ID or event type" };
  }

  const { error: eventError } = await adminClient
    .from("processed_stripe_events")
    .insert({
      stripe_event_id: eventId,
      event_type: eventType,
      processed_at: new Date().toISOString(),
    });

  if (eventError) {
    if (eventError.code === "23505") {
      return { success: true, status: "already_processed" };
    }
    return { success: false, error: eventError.message };
  }

  if (eventType === "checkout.session.completed") {
    const sessionObj = event.data?.object;
    if (!sessionObj) {
      return { success: false, error: "Missing session object in webhook event" };
    }

    const metadata = sessionObj.metadata || {};
    const userId = metadata.user_id;
    const purpose = metadata.purpose;

    if (!userId || !purpose) {
      return { success: false, error: "Missing user_id or purpose in session metadata" };
    }

    if (purpose !== "decision_pass") {
      return { success: false, error: `Unsupported checkout purpose: ${purpose}` };
    }

    const { data: localSession } = await adminClient
      .from("stripe_checkout_sessions")
      .select("id, amount_cents")
      .eq("stripe_checkout_session_id", sessionObj.id)
      .single();

    const { error: updateSessionError } = await adminClient
      .from("stripe_checkout_sessions")
      .update({
        status: "completed",
        stripe_customer_id: sessionObj.customer || null,
        completed_at: new Date().toISOString(),
      })
      .eq("stripe_checkout_session_id", sessionObj.id);

    if (updateSessionError) {
      return { success: false, error: updateSessionError.message };
    }

    const startsAt = new Date();
    const expiresAt = new Date();
    expiresAt.setDate(startsAt.getDate() + 90);

    const { error: insertPassError } = await adminClient.from("decision_passes").insert({
      user_id: userId,
      checkout_session_id: localSession?.id || null,
      stripe_payment_intent_id: sessionObj.payment_intent || null,
      status: "active",
      starts_at: startsAt.toISOString(),
      expires_at: expiresAt.toISOString(),
      report_limit: DECISION_PASS_REPORT_LIMIT,
      report_runs_used: 0,
      amount_paid_cents: sessionObj.amount_total || DECISION_PASS_PRICE_CENTS,
    });

    if (insertPassError) {
      return { success: false, error: insertPassError.message };
    }
  }

  return { success: true };
}
