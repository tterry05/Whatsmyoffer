# Stripe setup (What's My Offer)

> **Full walkthrough:** [`docs/SETUP_GUIDE.md`](../SETUP_GUIDE.md#6-stripe-payments)

Products and prices were created via Stripe MCP on account **whatsmyoffer** (`acct_1TWP6SKFBNAOpMA0`) in **live mode**.

## Products & prices

| Item | Product ID | Price ID | Amount |
|------|------------|----------|--------|
| Decision Pass (90 days, 10 reports) | `prod_UejmW6IJGvSNRL` | `price_1TfQIgKFBNAOpMA0GJfONfRt` | **$15.00** (launch; 50% off $30) |

Set in `.env`:

```env
STRIPE_DECISION_PASS_PRICE_ID=price_1TfQIgKFBNAOpMA0GJfONfRt
```

Each pass includes **10** full report runs. When quota is exhausted, the user purchases another Decision Pass — there is no separate top-up SKU.

Checkout uses the Price IDs when set; otherwise it falls back to inline `price_data` from `lib/billing/pricing.ts`.

## API keys

Because products are in **live mode**, use **live** secret keys (`sk_live_...`):

[Stripe API keys](https://dashboard.stripe.com/acct_1TWP6SKFBNAOpMA0/apikeys)

```env
STRIPE_SECRET_KEY=sk_live_...
```

For local development with test cards, create duplicate products in **test mode** and use `sk_test_...` with test price IDs instead.

## Webhook (required)

1. Stripe Dashboard → **Developers** → **Webhooks** → **Add endpoint**
2. Endpoint URL:
   - Production: `https://whatsmyoffer.com/api/stripe/webhook`
   - Local (Stripe CLI): `stripe listen --forward-to localhost:3000/api/stripe/webhook`
3. Events: `checkout.session.completed`
4. Copy the signing secret:

```env
STRIPE_WEBHOOK_SECRET=whsec_...
```

## Verify

1. Sign in at `/login`
2. POST `/api/stripe/checkout` with `{ "purpose": "decision_pass", "workspaceId": "..." }`
3. Complete checkout → webhook creates `decision_passes` row with `amount_paid_cents: 1500`
