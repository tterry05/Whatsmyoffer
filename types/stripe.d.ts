/**
 * Stripe v22 publishes types via package exports but the installed build omits .d.ts files.
 * Minimal declarations for app usage until upstream package ships types again.
 */
declare module "stripe" {
  namespace Stripe {
    interface Event {
      id: string;
      type: string;
      data?: { object?: unknown };
    }

    namespace Checkout {
      interface Session {
        id: string;
        url?: string | null;
        customer?: string | null;
        metadata?: Record<string, string>;
        payment_intent?: string | null;
        amount_total?: number | null;
      }

      namespace SessionCreateParams {
        type LineItem =
          | { price: string; quantity: number }
          | {
              price_data: {
                currency: string;
                product_data: { name: string };
                unit_amount: number;
              };
              quantity: number;
            };
      }
    }

    interface Charge {
      payment_intent?: string | null;
    }

    interface PaymentIntent {
      id: string;
    }
  }

  class Stripe {
    constructor(
      apiKey: string,
      config?: { apiVersion?: string }
    );

    checkout: {
      sessions: {
        create(
          params: Record<string, unknown>
        ): Promise<Stripe.Checkout.Session>;
      };
    };

    webhooks: {
      constructEvent(
        payload: string,
        signature: string,
        secret: string
      ): Stripe.Event;
    };
  }

  export default Stripe;
}
