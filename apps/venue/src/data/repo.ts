// ============================================================================
// Venue data layer.
//
// View models composed from the @aventure/shared domain types, plus a mock
// implementation seeded with the same story as supabase/seed.sql (The Vault).
//
// Every screen reads through the async functions at the bottom. To go live,
// replace the mock bodies with Supabase queries (@supabase/supabase-js) that
// return the same shapes — nothing in the screens changes.
// ============================================================================

import type {
  BookingStatus,
  NoteType,
  PayoutStatus,
  StripeAccountStatus,
  VenueType,
} from "@aventure/shared";

// ---- View models -----------------------------------------------------------

export interface VenueSummary {
  id: string;
  name: string;
  venueType: VenueType;
  contactName: string;
  doorbellPhone: string;
  city: string;
  timezone: string;
  isFounding: boolean;
  commissionRate: number;
  acceptingBookings: boolean;
}

export interface DashboardKpis {
  bookingsToday: number;
  occupancyPct: number; // booked capacity vs. open capacity today
  seatsBookedToday: number;
  dailyCapacity: number;
  revenuePendingCents: number; // confirmed-but-not-yet-paid-out
  noShowsThisWeek: number;
}

export interface BookingSummary {
  id: string;
  status: BookingStatus;
  offeringName: string;
  startsAt: string;
  endsAt: string | null;
  partySize: number;
  crewLeaderName: string;
  amountCents: number;
  payoutAmountCents: number;
  confirmationReference: string | null;
}

export interface BookingNoteView {
  type: NoteType;
  body: string;
}

export interface RosterMemberView {
  displayName: string;
  isLeader: boolean;
  avatarColor: string | null;
}

// The live doorbell (V7): everything needed to accept or decline.
export interface BookingRequest {
  id: string;
  offeringName: string;
  startsAt: string;
  endsAt: string | null;
  partySize: number;
  crewLeaderName: string;
  amountCents: number;
  payoutAmountCents: number;
  requestExpiresAt: string | null;
  notes: BookingNoteView[];
}

// Full confirmed booking (V8).
export interface BookingDetail extends BookingSummary {
  arrivalAt: string | null;
  roster: RosterMemberView[];
  notes: BookingNoteView[];
}

export interface AvailabilityRange {
  dayOfWeek: number; // 0 = Monday ... 6 = Sunday
  opensAt: string; // "11:00"
  closesAt: string; // "23:00"
}

export interface OfferingView {
  id: string;
  name: string;
  groupPriceCents: number;
  capacity: number;
  durationMinutes: number;
  isActive: boolean;
}

export interface PayoutView {
  id: string;
  amountCents: number;
  status: PayoutStatus;
  initiatedAt: string;
  paidAt: string | null;
  arrivesAt: string | null;
  bookingReference: string | null;
}

export interface EarningsSummary {
  stripeStatus: StripeAccountStatus;
  payoutsEnabled: boolean;
  paidTotalCents: number;
  pendingTotalCents: number;
  thisMonthTotalCents: number;
  payouts: PayoutView[];
}

// ---- Mock data (mirrors supabase/seed.sql: The Vault) -----------------------

// Build an ISO timestamp at a venue-local (America/New_York, EDT -04) wall-clock
// time, `dayOffset` days from today, so the dashboard always has live "today" data.
function nyAt(dayOffset: number, hour: number, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hh = String(hour).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  return `${y}-${m}-${day}T${hh}:${mm}:00-04:00`;
}

const VENUE: VenueSummary = {
  id: "ven-vault",
  name: "The Vault",
  venueType: "escape_room",
  contactName: "Dana Cole",
  doorbellPhone: "+1 (212) 555-0148",
  city: "Brooklyn",
  timezone: "America/New_York",
  isFounding: true,
  commissionRate: 0,
  acceptingBookings: true,
};

const OFFERINGS: OfferingView[] = [
  { id: "off-lost-vault", name: "The Lost Vault", groupPriceCents: 9000, capacity: 6, durationMinutes: 60, isActive: true },
  { id: "off-prison-break", name: "Prison Break", groupPriceCents: 8000, capacity: 8, durationMinutes: 60, isActive: true },
  { id: "off-tomb", name: "Escape the Tomb", groupPriceCents: 11000, capacity: 6, durationMinutes: 75, isActive: true },
];

const AVAILABILITY: AvailabilityRange[] = [0, 1, 2, 3, 4, 5, 6].map((d) => ({
  dayOfWeek: d,
  opensAt: "11:00",
  closesAt: "23:00",
}));

// Confirmed/completed bookings used across dashboard, calendar, detail.
const BOOKINGS: BookingDetail[] = [
  {
    id: "bk-today-1", status: "confirmed", offeringName: "The Lost Vault",
    startsAt: nyAt(0, 13, 0), endsAt: nyAt(0, 14, 0), arrivalAt: nyAt(0, 12, 45),
    partySize: 4, crewLeaderName: "Marcus T.", amountCents: 9000, payoutAmountCents: 9000,
    confirmationReference: "AVN-7K2Q",
    roster: [
      { displayName: "Marcus T.", isLeader: true, avatarColor: "#E2693E" },
      { displayName: "Maya R.", isLeader: false, avatarColor: "#2D6A4F" },
      { displayName: "Theo K.", isLeader: false, avatarColor: "#3D8060" },
      { displayName: "Guest", isLeader: false, avatarColor: "#7A6E68" },
    ],
    notes: [
      { type: "accessibility", body: "One guest uses a wheelchair, so step-free entry is needed." },
      { type: "occasion", body: "Birthday celebration for Maya." },
    ],
  },
  {
    id: "bk-today-2", status: "confirmed", offeringName: "Prison Break",
    startsAt: nyAt(0, 15, 30), endsAt: nyAt(0, 16, 30), arrivalAt: nyAt(0, 15, 15),
    partySize: 6, crewLeaderName: "Priya N.", amountCents: 8000, payoutAmountCents: 8000,
    confirmationReference: "AVN-5T1B",
    roster: [{ displayName: "Priya N.", isLeader: true, avatarColor: "#2D6A4F" }],
    notes: [],
  },
  {
    id: "bk-today-3", status: "confirmed", offeringName: "Escape the Tomb",
    startsAt: nyAt(0, 19, 0), endsAt: nyAt(0, 20, 15), arrivalAt: nyAt(0, 18, 45),
    partySize: 5, crewLeaderName: "Jordan W.", amountCents: 11000, payoutAmountCents: 11000,
    confirmationReference: "AVN-9P4C",
    roster: [{ displayName: "Jordan W.", isLeader: true, avatarColor: "#E2693E" }],
    notes: [{ type: "dietary", body: "Nut allergy in the group, so no shared snacks." }],
  },
  {
    id: "bk-tomorrow-1", status: "confirmed", offeringName: "The Lost Vault",
    startsAt: nyAt(1, 18, 0), endsAt: nyAt(1, 19, 0), arrivalAt: nyAt(1, 17, 45),
    partySize: 4, crewLeaderName: "Sam D.", amountCents: 9000, payoutAmountCents: 9000,
    confirmationReference: "AVN-2H6K", roster: [], notes: [],
  },
  {
    id: "bk-wed-1", status: "confirmed", offeringName: "Prison Break",
    startsAt: nyAt(3, 20, 0), endsAt: nyAt(3, 21, 0), arrivalAt: nyAt(3, 19, 45),
    partySize: 7, crewLeaderName: "Alex F.", amountCents: 8000, payoutAmountCents: 8000,
    confirmationReference: "AVN-8L3M", roster: [], notes: [],
  },
  {
    id: "bk-done-1", status: "completed", offeringName: "Prison Break",
    startsAt: nyAt(-1, 18, 0), endsAt: nyAt(-1, 19, 0), arrivalAt: nyAt(-1, 17, 45),
    partySize: 8, crewLeaderName: "Marcus T.", amountCents: 8000, payoutAmountCents: 8000,
    confirmationReference: "AVN-3M8P", roster: [], notes: [],
  },
];

// The live doorbell request (V7).
const REQUEST: BookingRequest = {
  id: "req-live-1",
  offeringName: "The Lost Vault",
  startsAt: nyAt(2, 19, 0),
  endsAt: nyAt(2, 20, 0),
  partySize: 4,
  crewLeaderName: "Marcus T.",
  amountCents: 9000,
  payoutAmountCents: 9000,
  requestExpiresAt: nyAt(1, 9, 0), // 9am tomorrow — the >=48h tier
  notes: [
    { type: "accessibility", body: "One guest uses a wheelchair, so step-free entry is needed." },
    { type: "occasion", body: "Birthday celebration for Maya." },
  ],
};

const PAYOUTS: PayoutView[] = [
  { id: "po-1", amountCents: 8000, status: "paid", initiatedAt: nyAt(-1, 19, 5), paidAt: nyAt(1, 11, 0), arrivesAt: nyAt(1, 0, 0), bookingReference: "AVN-3M8P" },
  { id: "po-2", amountCents: 9000, status: "pending", initiatedAt: nyAt(0, 14, 5), paidAt: null, arrivesAt: null, bookingReference: "AVN-7K2Q" },
];

const STRIPE_STATUS: StripeAccountStatus = "connected";
const PAYOUTS_ENABLED = true;

// ---- Async accessors (the Supabase swap point) ------------------------------

const ok = <T>(v: T): Promise<T> => Promise.resolve(v);

function isSameVenueDay(iso: string, dayOffset = 0): boolean {
  const target = new Date();
  target.setDate(target.getDate() + dayOffset);
  const fmt = (d: Date) => d.toLocaleDateString("en-US", { timeZone: VENUE.timezone });
  return fmt(new Date(iso)) === fmt(target);
}

const VENUE_TZ_DATE = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { timeZone: "America/New_York" });

export function getVenue(): Promise<VenueSummary> {
  return ok(VENUE);
}

export function getDashboardKpis(): Promise<DashboardKpis> {
  const today = BOOKINGS.filter((b) => isSameVenueDay(b.startsAt) && b.status === "confirmed");
  const seatsBooked = today.reduce((n, b) => n + b.partySize, 0);
  const dailyCapacity = 60; // rough open-capacity proxy for occupancy
  const revenuePending = BOOKINGS
    .filter((b) => b.status === "confirmed")
    .reduce((n, b) => n + b.payoutAmountCents, 0);
  return ok({
    bookingsToday: today.length,
    occupancyPct: Math.round((seatsBooked / dailyCapacity) * 100),
    seatsBookedToday: seatsBooked,
    dailyCapacity,
    revenuePendingCents: revenuePending,
    noShowsThisWeek: 0,
  });
}

export function getTodaysBookings(): Promise<BookingSummary[]> {
  return ok(
    BOOKINGS.filter((b) => isSameVenueDay(b.startsAt) && b.status !== "cancelled")
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      .map(toSummary),
  );
}

// The live doorbell request, shaped like a booking so it can be placed on the
// week grid (as a "pending" slot) alongside confirmed bookings — the venue
// owner needs to see where it would sit before deciding to accept it.
function requestAsSummary(r: BookingRequest): BookingSummary {
  return {
    id: r.id,
    status: "pending",
    offeringName: r.offeringName,
    startsAt: r.startsAt,
    endsAt: r.endsAt,
    partySize: r.partySize,
    crewLeaderName: r.crewLeaderName,
    amountCents: r.amountCents,
    payoutAmountCents: r.payoutAmountCents,
    confirmationReference: null,
  };
}

export function getUpcomingBookings(): Promise<BookingSummary[]> {
  const now = Date.now();
  const confirmed = BOOKINGS.filter((b) => new Date(b.startsAt).getTime() >= now - 12 * 3600_000).map(
    toSummary,
  );
  const withRequest = REQUEST ? [...confirmed, requestAsSummary(REQUEST)] : confirmed;
  return ok(withRequest.sort((a, b) => a.startsAt.localeCompare(b.startsAt)));
}

export function getBooking(id: string): Promise<BookingDetail | null> {
  return ok(BOOKINGS.find((b) => b.id === id) ?? null);
}

export function getLiveRequest(): Promise<BookingRequest | null> {
  return ok(REQUEST);
}

export function getAvailability(): Promise<AvailabilityRange[]> {
  return ok(AVAILABILITY);
}

export function getOfferings(): Promise<OfferingView[]> {
  return ok(OFFERINGS.filter((o) => o.isActive));
}

export function getEarnings(): Promise<EarningsSummary> {
  const paid = PAYOUTS.filter((p) => p.status === "paid").reduce((n, p) => n + p.amountCents, 0);
  const pending = PAYOUTS.filter((p) => p.status === "pending" || p.status === "in_transit").reduce((n, p) => n + p.amountCents, 0);
  const now = new Date();
  const thisMonth = PAYOUTS
    .filter((p) => {
      const d = new Date(p.initiatedAt);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    })
    .reduce((n, p) => n + p.amountCents, 0);
  return ok({
    stripeStatus: STRIPE_STATUS,
    payoutsEnabled: PAYOUTS_ENABLED,
    paidTotalCents: paid,
    pendingTotalCents: pending,
    thisMonthTotalCents: thisMonth,
    payouts: [...PAYOUTS].sort((a, b) => b.initiatedAt.localeCompare(a.initiatedAt)),
  });
}

function toSummary(b: BookingDetail): BookingSummary {
  const { roster: _r, notes: _n, arrivalAt: _a, ...rest } = b;
  return rest;
}

export { VENUE_TZ_DATE };
