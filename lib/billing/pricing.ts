/** Launch pricing: 50% off standard $30 Decision Pass. */
export const DECISION_PASS_PRICE_CENTS = 1500;
export const DECISION_PASS_STANDARD_PRICE_CENTS = 3000;

/** Full report generations included per Decision Pass purchase. */
export const DECISION_PASS_REPORT_LIMIT = 10;
export const DECISION_PASS_DURATION_DAYS = 90;

export function formatUsdFromCents(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}
