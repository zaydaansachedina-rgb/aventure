// Formatting helpers. Times render in the venue's local zone (load-bearing:
// V5/V7/V8 all show venue-local clock times).
import type { PricingBasis } from "@aventure/shared";

// The FALLBACK. Not the answer.
//
// The answer is venues.timezone, carried on VenueSummary and on the doorbell's
// token payload, and every function below takes it as an argument. This constant
// is only what renders when a caller genuinely has no venue loaded yet, and it
// is Toronto because the founding cohort is in the GTA, not because Toronto is
// right for any particular venue.
//
// It was America/New_York until 2026-08-12 and produced no visible bug, which is
// exactly why it lasted: Toronto and New York share DST rules, so the offsets
// agree to the minute and no caller ever noticed it was not passing a timezone.
// The first venue outside Eastern would have seen every time on their own
// calendar shifted, with nothing in the app admitting why.
//
// Passing `undefined` here is deliberate and typechecks: a screen can hand over
// `venue.data?.timezone` while the venue row is still in flight and get the
// fallback for the one frame before the real zone arrives.
export const VENUE_TZ = "America/Toronto";

export function formatMoney(cents: number): string {
  const dollars = cents / 100;
  return dollars % 1 === 0
    ? `$${dollars.toLocaleString("en-US")}`
    : `$${dollars.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
}

// Describes ONE line item. Deliberately does not add anything up.
//
// public.compute_offering_total(offering_id, party_size) is the only thing in the
// system allowed to total a price, because the answer depends on party size and
// on ceiling division that has to match the number the venue actually bills. A
// second implementation here would be a second source of truth, and the two
// would drift the first time either changed. Any screen that needs a total calls
// the RPC.
export function formatPriceItem(
  amountCents: number,
  basis: PricingBasis,
  capacity?: number,
): string {
  const money = formatMoney(amountCents);
  switch (basis) {
    case "per_person":
      return `${money} per person`;
    case "per_group":
      // Naming the capacity is what makes this honest: without it, "$90 per
      // group" reads as the price for any group, and a party of ten is quoted
      // half of what they will be charged.
      return capacity ? `${money} per group of up to ${capacity}` : `${money} per group`;
    case "flat":
      return `${money} per booking`;
  }
}

export function formatTime(iso: string, tz: string = VENUE_TZ): string {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: tz,
  });
}

export function formatDay(iso: string, tz: string = VENUE_TZ): string {
  return new Date(iso).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: tz,
  });
}

export function formatDayLong(iso: string, tz: string = VENUE_TZ): string {
  return new Date(iso).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: tz,
  });
}

// "in 9m", "in 2h 5m", or "expired" — used by the V7 response-window countdown.
export function formatCountdown(toIso: string, fromMs: number = Date.now()): string {
  const deltaMs = new Date(toIso).getTime() - fromMs;
  if (deltaMs <= 0) return "expired";
  const mins = Math.floor(deltaMs / 60000);
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hours < 24) return rem ? `${hours}h ${rem}m` : `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
}

// The hour (0-23) in venue-local time, used to place bookings on the week grid.
export function venueLocalHour(iso: string, tz: string = VENUE_TZ): number {
  const h = new Date(iso).toLocaleString("en-US", {
    hour: "2-digit",
    hour12: false,
    timeZone: tz,
  });
  return parseInt(h, 10) % 24;
}
