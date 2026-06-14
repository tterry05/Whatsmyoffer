import {
  DECISION_PASS_PRICE_CENTS,
  DECISION_PASS_REPORT_LIMIT,
} from "@/lib/billing/pricing";
import { createAdminClient } from "@/lib/supabase/admin";
import Stripe from "stripe";
import { logger } from "@/lib/logging/logger";

async function suspendDecisionPassForPaymentIntent(
  adminClient: ReturnType<typeof createAdminClient>,
  paymentIntentId: string
): Promise<{ success: boolean; error?: string }> {
  const { error } = await adminClient
    .from("decision_passes")
    .update({ status: "refunded" })
    .eq("stripe_payment_intent_id", paymentIntentId)
    .eq("status", "active");

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

async function expirePendingCheckoutSession(
  adminClient: ReturnType<typeof createAdminClient>,
  sessionId: string
): Promise<{ success: boolean; error?: string }> {
  const { error } = await adminClient
    .from("stripe_checkout_sessions")
    .update({ status: "expired" })
    .eq("stripe_checkout_session_id", sessionId)
    .eq("status", "pending");

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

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
    logger.error("stripe_ledger_db_error", { errorMessage: eventError.message, operation: "insertProcessedEvent", stripeEventId: eventId });
    return { success: false, error: eventError.message };
  }

  if (eventType === "checkout.session.completed") {
    const sessionObj = event.data?.object as Stripe.Checkout.Session;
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

    const { data: localSession, error: selectSessionError } = await adminClient
      .from("stripe_checkout_sessions")
      .select("id, amount_cents")
      .eq("stripe_checkout_session_id", sessionObj.id)
      .single();

    if (selectSessionError) {
      logger.warn("stripe_ledger_local_session_missing", {
        stripeSessionId: sessionObj.id,
        error: selectSessionError.message,
      });
    }

    const { error: updateSessionError } = await adminClient
      .from("stripe_checkout_sessions")
      .update({
        status: "completed",
        stripe_customer_id: sessionObj.customer || null,
        completed_at: new Date().toISOString(),
      })
      .eq("stripe_checkout_session_id", sessionObj.id);

    if (updateSessionError) {
      logger.error("stripe_ledger_db_error", { errorMessage: updateSessionError.message, operation: "updateCheckoutSessionCompleted", stripeSessionId: sessionObj.id });
      return { success: false, error: updateSessionError.message };
    }

    logger.info("stripe_ledger_checkout_completed", { stripeSessionId: sessionObj.id });

    const startsAt = new Date();
    const expiresAt = new Date();
    expiresAt.setDate(startsAt.getDate() + 90);

    const { error: insertPassError } = await adminClient.from("decision_passes").insert({
      user_id: userId,
      checkout_session_id: localSession?.id || null,
      stripe_payment_intent_id:
        typeof sessionObj.payment_intent === "string" ? sessionObj.payment_intent : null,
      status: "active",
      starts_at: startsAt.toISOString(),
      expires_at: expiresAt.toISOString(),
      report_limit: DECISION_PASS_REPORT_LIMIT,
      report_runs_used: 0,
      amount_paid_cents: sessionObj.amount_total || DECISION_PASS_PRICE_CENTS,
    });

    if (insertPassError) {
      logger.error("stripe_ledger_db_error", { errorMessage: insertPassError.message, operation: "insertDecisionPass", userId });
      return { success: false, error: insertPassError.message };
    }

    logger.info("stripe_ledger_entitlement_created", { userId, checkoutSessionId: localSession?.id });
  }

  if (eventType === "checkout.session.expired") {
    const sessionObj = event.data?.object as Stripe.Checkout.Session;
    if (!sessionObj?.id) {
      return { success: false, error: "Missing session id" };
    }
    const result = await expirePendingCheckoutSession(adminClient, sessionObj.id);
    if (!result.success) {
      logger.error("stripe_ledger_db_error", { errorMessage: result.error, operation: "expirePendingCheckoutSession", stripeSessionId: sessionObj.id });
      return result;
    }
    logger.info("stripe_ledger_checkout_expired", { stripeSessionId: sessionObj.id });
  }

  if (eventType === "charge.refunded") {
    const charge = event.data?.object as Stripe.Charge;
    const paymentIntentId =
      typeof charge.payment_intent === "string" ? charge.payment_intent : null;
    if (!paymentIntentId) {
      return { success: true, status: "ignored_no_payment_intent" };
    }
    const result = await suspendDecisionPassForPaymentIntent(
      adminClient,
      paymentIntentId
    );
    if (!result.success) {
      logger.error("stripe_ledger_db_error", { errorMessage: result.error, operation: "suspendDecisionPassForPaymentIntent", paymentIntentId });
      return result;
    }
    logger.info("stripe_ledger_charge_refunded", { paymentIntentId });
  }

  if (eventType === "payment_intent.payment_failed") {
    const paymentIntent = event.data?.object as Stripe.PaymentIntent;
    if (!paymentIntent?.id) {
      return { success: false, error: "Missing payment intent id" };
    }
    const result = await suspendDecisionPassForPaymentIntent(
      adminClient,
      paymentIntent.id
    );
    if (!result.success) {
      logger.error("stripe_ledger_db_error", { errorMessage: result.error, operation: "suspendDecisionPassForPaymentIntent", paymentIntentId: paymentIntent.id });
      return result;
    }
    logger.info("stripe_ledger_payment_failed", { paymentIntentId: paymentIntent.id });
  }

  return { success: true };
}
