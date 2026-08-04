// Formatting helpers. Times render in the venue's local zone (load-bearing:
// V5/V7/V8 all show venue-local clock times).
import type { PricingMode } from "@aventure/shared";

const VENUE_TZ = "America/New_York";

export function formatMoney(cents: number): string {
  const dollars = cents / 100;
  return dollars % 1 === 0
    ? `$${dollars.toLocaleString("en-US")}`
    : `$${dollars.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
}

// The single place that knows how to read priceCents. Every screen that shows an
// offering price goes through here, so a venue that charges per head never sees
// its rate presented as a group total.
//
// Capacity is what makes the per-person case readable: "$25 per person" alone
// leaves the owner doing mental arithmetic to check they typed the right number,
// which is exactly the mistake this model exists to prevent.
export function formatOfferingPrice(
  priceCents: number,
  mode: PricingMode,
  capacity?: number,
): string {
  if (mode === "per_person") {
    return capacity
      ? `${formatMoney(priceCents)} per person, up to ${capacity}`
      : `${formatMoney(priceCents)} per person`;
  }
  return capacity
    ? `${formatMoney(priceCents)} for up to ${capacity}`
    : `${formatMoney(priceCents)} per group`;
}

// What a party of this size actually pays. The venue app does not write booking
// amounts today (the matcher will), but onboarding and settings both need to show
// the owner the total their pricing produces.
export function groupTotalCents(
  priceCents: number,
  mode: PricingMode,
  partySize: number,
): number {
  return mode === "per_person" ? priceCents * partySize : priceCents;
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
