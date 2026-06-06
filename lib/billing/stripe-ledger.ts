import {
  DECISION_PASS_PRICE_CENTS,
  TOPUP_PRICE_CENTS,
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

  // Idempotency check: insert event ID to processed_stripe_events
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

    // Retrieve local checkout session to link with decision pass or top-up
    const { data: localSession } = await adminClient
      .from("stripe_checkout_sessions")
      .select("id, amount_cents")
      .eq("stripe_checkout_session_id", sessionObj.id)
      .single();

    // Update status, customer ID, and completed_at in stripe_checkout_sessions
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

    if (purpose === "decision_pass") {
      const startsAt = new Date();
      const expiresAt = new Date();
      expiresAt.setDate(startsAt.getDate() + 90);

      const { error: insertPassError } = await adminClient
        .from("decision_passes")
        .insert({
          user_id: userId,
          checkout_session_id: localSession?.id || null,
          stripe_payment_intent_id: sessionObj.payment_intent || null,
          status: "active",
          starts_at: startsAt.toISOString(),
          expires_at: expiresAt.toISOString(),
          report_limit: 5,
          report_runs_used: 0,
          amount_paid_cents: sessionObj.amount_total || DECISION_PASS_PRICE_CENTS,
        });

      if (insertPassError) {
        return { success: false, error: insertPassError.message };
      }
    } else if (purpose === "topup") {
      // Find the user's active decision pass
      const { data: activePass, error: findPassError } = await adminClient
        .from("decision_passes")
        .select("id, report_limit")
        .eq("user_id", userId)
        .eq("status", "active")
        .gte("expires_at", new Date().toISOString())
        .order("expires_at", { ascending: false })
        .limit(1)
        .single();

      if (findPassError || !activePass) {
        return { success: false, error: "No active decision pass found for topup" };
      }

      // Insert top-up record
      const { error: insertTopupError } = await adminClient
        .from("decision_pass_topups")
        .insert({
          user_id: userId,
          decision_pass_id: activePass.id,
          checkout_session_id: localSession?.id || null,
          additional_report_runs: 3,
          amount_paid_cents: sessionObj.amount_total || TOPUP_PRICE_CENTS,
          status: "active",
        });

      if (insertTopupError) {
        return { success: false, error: insertTopupError.message };
      }

      // Increment active pass report_limit by 3
      const { error: updatePassLimitError } = await adminClient
        .from("decision_passes")
        .update({
          report_limit: activePass.report_limit + 3,
        })
        .eq("id", activePass.id);

      if (updatePassLimitError) {
        return { success: false, error: updatePassLimitError.message };
      }
    }
  }

  return { success: true };
}
