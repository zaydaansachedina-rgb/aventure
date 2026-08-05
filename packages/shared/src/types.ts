// Shared domain types for the Aventure platform.
// Consumed by apps/venue, apps/mobile, and the api backend.
//
// These types mirror the SQL in supabase/migrations/2026*.sql (venues,
// offerings, availability, bookings, payouts, response windows). Keep them in
// sync with those migrations: the SQL is the source of truth.

export type ID = string;
export type ISODateString = string;

// ============================================================================
// Enums (supabase/migrations/20260626120000_enums.sql)
// ============================================================================

// V1 venue type select (+ "other" free text on the venue row).
export type VenueType =
  | "escape_room"
  | "bouldering_gym"
  | "axe_throwing"
  | "arcade"
  | "other";

// Founding-cohort invite link state (Ryan's recruitment links).
export type InviteStatus = "sent" | "accepted" | "expired";

// Booking lifecycle: doorbell offer (pending) -> confirmed -> arrived -> done,
// plus the terminal off-ramps surfaced in V5/V7/V8.
export type BookingStatus =
  | "pending" // offer is live, venue has not responded (V7)
  | "confirmed" // venue accepted (V8)
  | "declined" // venue declined
  | "expired" // response window elapsed, routed to a backup
  | "arrived" // crew checked in (V8 mark-arrived)
  | "completed" // session wrapped / marked done -> payout releases
  | "no_show" // crew never showed (cost falls on the crew)
  | "cancelled"; // cancelled upstream by the crew

// V7/V8 crew notes (icon-tagged), sourced from the crew's follow-up answers.
export type NoteType = "accessibility" | "dietary" | "occasion" | "other";

// Backup-routing offer state (one row per venue the matcher pings, in rank order).
export type OfferStatus =
  | "offered"
  | "accepted"
  | "declined"
  | "expired"
  | "skipped";

// V9 Stripe Connect hero states (connect-your-bank is deferred to first payout).
export type StripeAccountStatus =
  | "not_connected"
  | "pending"
  | "connected"
  | "restricted";

// V9 payout pills.
export type PayoutStatus = "pending" | "in_transit" | "paid" | "failed";

// ============================================================================
// Shared consumer-side tables (crew-app owned)
// (supabase/migrations/20260626120050_shared_consumer.sql)
//
// CANONICAL-BUT-MINIMAL definitions owned and extended by the crew app. The
// venue side only carries the columns it needs to point at these via FK.
// ============================================================================

// One row per user (keyed to Supabase Auth). Venue screens read "Maya R." etc.
export interface Profile {
  id: ID;
  firstName: string | null;
  lastInitial: string | null;
  avatarUrl: string | null;
  // YYYY-MM-DD (Postgres date). Null until the details screen is completed;
  // the app treats null as onboarding incomplete (16+ age gate not yet applied).
  dateOfBirth: ISODateString | null;
  createdAt: ISODateString;
}

// A crew. Venue screens read the leader and group size off a booking snapshot.
export interface Crew {
  id: ID;
  name: string;
  leaderUserId: ID | null;
  createdAt: ISODateString;
}

// A crew's quest-match request. The AI fans this out into ranked booking_offers.
export interface CrewRequest {
  id: ID;
  crewId: ID;
  startsAt: ISODateString;
  partySize: number | null;
  status: string; // text, default 'matching' (crew-app owned, not an enum yet)
  createdAt: ISODateString;
}

// ============================================================================
// Crew membership + personality (supabase/migrations/20260722100000_crew_members.sql,
// 20260722100100_personality.sql)
// ============================================================================

// text with a CHECK constraint, not a native Postgres enum (same reasoning as
// CrewRequest.status above), but the value set is fixed and already exhaustive.
export type CrewMemberRole = "leader" | "member";

// Join table for crew membership. crews.leaderUserId stays the singular
// source of truth for "who leads this crew"; crew_members.role is kept in
// sync with it by a DB trigger (sync_crew_leader_membership), not app code.
export interface CrewMember {
  id: ID;
  crewId: ID;
  memberId: ID; // -> Profile.id
  role: CrewMemberRole;
  joinedAt: ISODateString;
}

// Scored result of the personality test, one row per user. The matcher reads
// this; personality_answers (below) is the raw trace it's derived from.
export interface PersonalityProfile {
  userId: ID; // primary key, -> Profile.id
  socialEnergy: number; // smallint 0-100
  spontaneity: number; // smallint 0-100
  adventurousness: number; // smallint 0-100
  budgetComfort: number; // smallint 0-100
  pace: number; // smallint 0-100
  socialOpenness: number; // smallint 0-100
  version: number; // bumps on re-score
  scoredAt: ISODateString; // refreshed on every UPDATE by a DB trigger
}

// One row per user per question. questionId is text: survey-question.tsx
// identifies each question by a string slug ('evening', 'energy', ...), not
// an integer id.
export interface PersonalityAnswer {
  id: ID;
  userId: ID; // -> Profile.id
  questionId: string;
  selectedOption: string;
  answeredAt: ISODateString;
}

// ============================================================================
// Venues (supabase/migrations/20260626120100_venues.sql)
// ============================================================================

// The venue spine. One owner per venue at launch.
export interface Venue {
  id: ID;
  ownerUserId: ID;

  // V1 basics
  name: string;
  venueType: VenueType;
  venueTypeOther: string | null; // only when venueType = 'other'
  contactName: string;

  // The doorbell: where a booking request is delivered.
  //
  // Email, not SMS, since 2026-08-13. Buying a phone number requires government
  // ID verification, so delivery moved to Resend. doorbellPhone is kept because
  // the founding venues have numbers stored and it is the only phone contact we
  // hold for them, but nothing sends to it.
  doorbellEmail: string | null; // null falls back to the owner's login address
  doorbellPhone: string | null; // legacy, never sent to
  /** Only something that actually delivered may set this. Owners cannot. */
  doorbellVerified: boolean;
  doorbellVerifiedAt: ISODateString | null;
  /** Last test message the provider accepted. An attempt, not a delivery. */
  doorbellTestSentAt: ISODateString | null;

  // Address: raw typeahead string + structured fields from Places geocode.
  addressRaw: string | null;
  addressLine1: string | null;
  city: string | null;
  region: string | null;
  postalCode: string | null;
  lat: number | null; // numeric(9,6), feeds AI matching by location
  lng: number | null; // numeric(9,6)

  // IANA tz (e.g. America/New_York). Drives response window + availability logic.
  timezone: string;

  // Founding-cohort economics
  isFounding: boolean;
  commissionRate: number; // numeric(5,4), 0 for founding venues (rate, not cents)

  // V6/V10 "pause new bookings" toggle
  acceptingBookings: boolean;

  onboardingCompletedAt: ISODateString | null; // set at V4
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

// Founding-cohort invite links. Pre-signup data, managed by the service role.
export interface VenueInvite {
  id: ID;
  token: string;
  venueName: string; // pre-fills V0a / V1
  email: string | null;
  currentBookingSystem: string | null; // Ryan's recruitment note
  recruitedBy: string | null; // Ryan / Amogh
  status: InviteStatus;
  venueId: ID | null;
  createdAt: ISODateString;
  acceptedAt: ISODateString | null;
}

// ============================================================================
// Offerings (supabase/migrations/20260626120200_offerings.sql)
// ============================================================================

// The onboarding wizard's two-option vocabulary, and the RPC parameter type.
// Deliberately narrower than PricingBasis: signup asks for the venue's main
// price, and booking fees get added later in settings.
export type PricingMode = "per_person" | "per_group";

// How to read a line item's amount.
//   per_person  amount x party_size
//   per_group   amount x ceil(party_size / capacity)  -- the ROOM, lane, bay
//   flat        amount x 1                            -- booking fee, cleaning
//
// per_group is NOT "charge once". A party of 10 at a capacity-6 escape room
// books two rooms and pays twice.
export type PricingBasis = "per_person" | "per_group" | "flat";

// One component of an offering's price. A bouldering gym has a day pass AND a
// shoe rental; folding those into one number forces the venue to either
// overquote or ask for money at the door.
export interface OfferingPriceItem {
  id: ID;
  offeringId: ID;
  name: string; // "Day pass", "Shoe rental"
  amountCents: number;
  basis: PricingBasis;
  isRequired: boolean;
  /** Display only. Never read by the total; see compute_offering_total. */
  conditionNote: string | null;
  sortOrder: number;
  isActive: boolean;
}

// One experience a venue runs. Price lives in OfferingPriceItem, not here:
// public.compute_offering_total(offering_id, party_size) is the only thing
// allowed to add those up, because the answer depends on party size.
export interface Offering {
  id: ID;
  venueId: ID;
  name: string; // "The Lost Vault"
  capacity: number;
  durationMinutes: number; // drives V5 slot length and bookings.endsAt
  isActive: boolean; // soft delete: bookings keep history
  sortOrder: number;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

// Implied, dormant until slot-entry is designed. Slot-based venues book specific
// start times rather than free ranges.
export interface OfferingSlot {
  id: ID;
  offeringId: ID;
  dayOfWeek: number | null; // smallint 0..6; null = every open day; 0 = Monday
  startTime: string; // time
  createdAt: ISODateString;
}

// ============================================================================
// Availability (supabase/migrations/20260626120300_availability.sql)
// Day-of-week convention: 0 = Monday ... 6 = Sunday.
// ============================================================================

// Standard weekly hours. One row per open time-range (split shifts allowed).
// A day with zero rows = closed.
export interface AvailabilityHours {
  id: ID;
  venueId: ID;
  dayOfWeek: number; // smallint 0..6
  opensAt: string; // time
  closesAt: string; // time
  createdAt: ISODateString;
}

// Date overrides (V3) and calendar date-blocking (V6): a specific calendar date
// that beats the weekly hours. One row per date.
export interface AvailabilityOverride {
  id: ID;
  venueId: ID;
  date: ISODateString; // date (calendar day, no time component)
  isClosed: boolean;
  opensAt: string | null; // time, set only when not closed
  closesAt: string | null; // time
  reason: string | null; // holiday / private event (optional)
  createdAt: ISODateString;
}

// ============================================================================
// Bookings (supabase/migrations/20260626120400_bookings.sql)
// ============================================================================

export interface Booking {
  id: ID;
  venueId: ID;
  offeringId: ID;

  // Consumer-side references (snapshots below keep the venue's record stable).
  crewId: ID | null;
  crewLeaderUserId: ID | null;

  confirmationReference: string | null; // "AVN-7K2Q" (set on accept)
  status: BookingStatus;

  // Schedule (all timestamptz; rendered in venue-local on screen).
  startsAt: ISODateString; // "Thu Jun 25, 7:30 PM"
  endsAt: ISODateString | null; // from offering duration
  arrivalAt: ISODateString | null; // "15 min before" (V8)

  // Crew snapshot
  partySize: number;
  crewLeaderName: string; // "Marcus T."

  // Money (cents). Founding venues keep every dollar -> commission 0.
  amountCents: number;
  commissionCents: number;
  payoutAmountCents: number;

  // Response window (dynamic; scales to quest proximity).
  requestedAt: ISODateString; // doorbell fired / AI matched (default now())
  requestExpiresAt: ISODateString | null; // computed; NOT requestedAt + 10m
  notifyAfter: ISODateString | null; // earliest OK time to send the SMS
  respondedAt: ISODateString | null; // accept / decline moment

  // Fulfilment
  arrivedAt: ISODateString | null; // V8 mark-arrived
  completedAt: ISODateString | null; // "done" releases payout

  paymentIntentId: string | null; // Stripe escrow ref (consumer side)
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

// Icon-tagged crew notes (V7 accessibility/dietary, V8 occasion).
export interface BookingNote {
  id: ID;
  bookingId: ID;
  type: NoteType;
  body: string;
  createdAt: ISODateString;
}

// V8 crew roster: each attendee with a leader flag and an avatar swatch. Snapshot.
export interface BookingRoster {
  id: ID;
  bookingId: ID;
  userId: ID | null;
  displayName: string; // "Maya R." / "Theo" (snapshot)
  isLeader: boolean;
  avatarColor: string | null;
  sortOrder: number;
  createdAt: ISODateString;
}

// Backup-routing offers. One row per venue the matcher pings for a crew request,
// in rank order. The accepted offer materialises the confirmed booking.
export interface BookingOffer {
  id: ID;
  crewRequestId: ID;
  venueId: ID;
  offeringId: ID;
  questStartsAt: ISODateString; // the quest time being offered
  rank: number; // 1 = first choice, then backups
  status: OfferStatus;

  // Response window (dynamic; same model as bookings).
  offeredAt: ISODateString; // default now()
  expiresAt: ISODateString | null; // computed; scales to quest proximity
  notifyAfter: ISODateString | null; // earliest OK time to ping this venue
  respondedAt: ISODateString | null;

  createdAt: ISODateString;
}

// ============================================================================
// Payouts (supabase/migrations/20260626120500_payouts.sql)
// ============================================================================

// One Stripe Connect account per venue. Drives the V9 connect-your-bank hero.
export interface StripeAccount {
  id: ID;
  venueId: ID;
  stripeAccountId: string | null;
  status: StripeAccountStatus;
  payoutsEnabled: boolean; // gates the V9 "Pay out now" button
  connectedAt: ISODateString | null;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

// Each actual Stripe transfer. Payout is per booking, released on completion.
export interface Payout {
  id: ID;
  venueId: ID;
  stripeTransferId: string | null;
  amountCents: number;
  status: PayoutStatus;
  initiatedAt: ISODateString; // manual or auto 24h after booking (default now())
  paidAt: ISODateString | null;
  arrivesAt: ISODateString | null; // "2-3 business days"
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

// Which bookings a payout settled (line items). Composite PK (payoutId, bookingId).
export interface PayoutBooking {
  payoutId: ID;
  bookingId: ID;
  amountCents: number;
}

// ============================================================================
// API utilities
// ============================================================================

// Generic API response envelope used by the backend.
export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };
