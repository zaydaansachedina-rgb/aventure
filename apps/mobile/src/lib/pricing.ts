/**
 * Crew-side pricing constants. One place, so the budget picker and the
 * settlement screen cannot disagree (M51).
 *
 * docs/product-spec.md §12 sets the total take at roughly 12%, split 7% from the
 * crew and 5% from the venue. Only the crew half is shown in this app. The
 * venue half is `venues.commission_rate` on the server.
 *
 * When this becomes server-configured, replace the constant with a fetch and
 * keep `serviceFee()` as the single call site.
 */
export const CREW_SERVICE_FEE_PCT = 7;

/** Crew service fee for an amount in dollars, rounded to the cent. */
export function serviceFee(amount: number, pct: number = CREW_SERVICE_FEE_PCT): number {
  return Math.round(amount * pct) / 100;
}
