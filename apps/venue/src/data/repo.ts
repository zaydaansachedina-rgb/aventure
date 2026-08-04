// ============================================================================
// Venue data layer.
//
// View models composed from the @aventure/shared domain types, backed by real
// Supabase queries.
//
// The view-model shapes below are the seam, and they survived the swap from
// mock to live intact. What did NOT survive was the claim in the old header
// that "nothing in the screens changes": mocks resolved instantly, never
// failed, and never returned nothing, so every screen was written as
// loading-then-data with no third branch. Real queries have latency, failure,
// and legitimately empty results, and those are different states with
// different copy.
//
// Anything reachable without a session lives in doorbell.ts, not here.
// Everything in this file reads through the owner's session and is scoped by
// RLS to their own venue.
// ============================================================================

import type {
  BookingStatus,
  NoteType,
  PayoutStatus,
  PricingBasis,
  StripeAccountStatus,
  VenueType,
} from "@aventure/shared";
import { supabase } from "../lib/supabase.js";

// ---- View models -----------------------------------------------------------

export interface VenueSummary {
  id: string;
  name: string;
  venueType: VenueType;
  contactName: string;
  doorbellPhone: string;
  /** True once a real verification SMS has landed. False for every venue today. */
  doorbellVerified: boolean;
  /**
   * venues.address_raw, which is what onboarding writes. NOT venues.city: the
   * settings form used to bind to city, which onboarding never populates, so the
   * field rendered empty for every real venue and saving it would have written a
   * whole street address into a column named city.
   */
  address: string;
  timezone: string;
  isFounding: boolean;
  commissionRate: number;
  acceptingBookings: boolean;
  /** Null when onboarding never captured it. Render unavailable, never a guess. */
  maxGroupsPerDay: number | null;
}

export interface DashboardKpis {
  bookingsToday: number;
  seatsBookedToday: number;
  // Groups, not seats, and nullable. The mock reported an occupancy percentage
  // computed against a hardcoded 60; there is no seat-capacity column, and an
  // owner who knows their own capacity would spot the invented denominator at
  // a glance. This is the number they typed at onboarding, or null.
  groupsCapacity: number | null;
  revenuePendingCents: number; // confirmed or arrived, not yet released
  noShowsThisWeek: number;
  pendingRequests: number;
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
  // availability_hours allows several rows per day (split shifts are the
  // documented reason for the shape). Without an id, consumers .find() the
  // first match and silently drop the rest, and an editor can never write back
  // to a specific row.
  id: string;
  dayOfWeek: number; // 0 = Monday ... 6 = Sunday
  opensAt: string; // "11:00"
  closesAt: string; // "23:00"
}

export interface PriceItemView {
  id: string;
  name: string;
  amountCents: number;
  basis: PricingBasis;
  isRequired: boolean;
  conditionNote: string | null;
}

export interface OfferingView {
  id: string;
  name: string;
  capacity: number;
  durationMinutes: number;
  isActive: boolean;
  /** Ordered by sort_order. Empty is possible: an offering can outlive its prices. */
  priceItems: PriceItemView[];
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

// ---- Live queries ------------------------------------------------------------

// Columns are listed explicitly rather than with "*". 20260731000000 revoked
// blanket SELECT on bookings and granted a column list, so "*" would request
// columns this role cannot read and fail the whole query.
const BOOKING_COLUMNS =
  "id, status, starts_at, ends_at, arrival_at, party_size, crew_leader_name, " +
  "amount_cents, payout_amount_cents, confirmation_reference, request_expires_at, " +
  "offerings(name)";

// The states a venue is actually working against. declined and expired never
// happened for them and cancelled was called off upstream. Leaving those in is
// how a declined booking gets rendered with a green "Confirmed" pill.
const ACTIVE_STATUSES = ["pending", "confirmed", "arrived", "completed"];

type VenueRow = {
  id: string;
  name: string;
  venue_type: VenueType;
  contact_name: string;
  doorbell_phone: string;
  doorbell_verified: boolean;
  address_raw: string | null;
  timezone: string;
  is_founding: boolean;
  commission_rate: number | string;
  accepting_bookings: boolean;
  max_groups_per_day: number | null;
};

type BookingRow = {
  id: string;
  status: BookingStatus;
  starts_at: string;
  ends_at: string | null;
  arrival_at: string | null;
  party_size: number;
  crew_leader_name: string;
  amount_cents: number;
  payout_amount_cents: number;
  confirmation_reference: string | null;
  request_expires_at: string | null;
  offerings: { name: string } | { name: string }[] | null;
};

// PostgREST returns an embedded to-one relation as an object, though some
// client versions type it as an array. Normalising here keeps that detail out
// of six screens.
function offeringName(row: BookingRow): string {
  const o = row.offerings;
  if (!o) return "Booking";
  return Array.isArray(o) ? (o[0]?.name ?? "Booking") : o.name;
}

function toSummary(row: BookingRow): BookingSummary {
  return {
    id: row.id,
    status: row.status,
    offeringName: offeringName(row),
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    partySize: row.party_size,
    crewLeaderName: row.crew_leader_name,
    amountCents: row.amount_cents,
    payoutAmountCents: row.payout_amount_cents,
    confirmationReference: row.confirmation_reference,
  };
}

export async function getVenue(): Promise<VenueSummary | null> {
  // maybeSingle, not single: an owner who signed up but has not finished
  // onboarding legitimately has no row, and single() reports that as a PGRST116
  // error rather than null. The route guard depends on telling those apart.
  const { data, error } = await supabase
    .from("venues")
    .select(
      "id, name, venue_type, contact_name, doorbell_phone, doorbell_verified, " +
        "address_raw, timezone, is_founding, commission_rate, accepting_bookings, " +
        "max_groups_per_day",
    )
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  // Cast because the client has no generated Database types yet, so a string
  // select() cannot be inferred. Generating them (supabase gen types
  // typescript) would delete every cast in this file and check the mappers
  // against the real schema, which is where the column-name bugs hide. Logged
  // as follow-up rather than done here.
  const v = data as unknown as VenueRow;

  return {
    id: v.id,
    name: v.name,
    venueType: v.venue_type,
    contactName: v.contact_name,
    doorbellPhone: v.doorbell_phone,
    doorbellVerified: v.doorbell_verified,
    // Nullable in the schema, but the settings form binds it to a controlled
    // input and null would flip that input to uncontrolled mid-render.
    address: v.address_raw ?? "",
    timezone: v.timezone,
    isFounding: v.is_founding,
    commissionRate: Number(v.commission_rate),
    acceptingBookings: v.accepting_bookings,
    maxGroupsPerDay: v.max_groups_per_day,
  };
}

// ---- Writes -----------------------------------------------------------------
//
// Every one of these throws on failure rather than returning a result. The
// settings screen's save path depends on that: it only advances its baseline
// when the promise resolves, so a swallowed error would put the old lie back --
// "Saved" over a write that never happened.
//
// None of them takes a venue id from the caller for authorisation. RLS scopes
// the statement to venues the signed-in owner owns, and supabase-js reports a
// zero-row update as success, so a client-supplied id would buy nothing except a
// second place for the check to be wrong. Ids are passed only where a statement
// genuinely needs one to address a row.

export type VenueBasicsPatch = {
  name: string;
  contactName: string;
  /** Must already be E.164. Normalise with lib/phone.toE164 before calling. */
  doorbellPhone: string;
  address: string;
};

export async function updateVenueBasics(venueId: string, patch: VenueBasicsPatch): Promise<void> {
  const { error } = await supabase
    .from("venues")
    .update({
      name: patch.name.trim(),
      contact_name: patch.contactName.trim(),
      doorbell_phone: patch.doorbellPhone,
      address_raw: patch.address.trim() || null,
    })
    .eq("id", venueId);

  if (error) throw new Error(error.message);
}

export async function setAcceptingBookings(venueId: string, accepting: boolean): Promise<void> {
  const { error } = await supabase
    .from("venues")
    .update({ accepting_bookings: accepting })
    .eq("id", venueId);

  if (error) throw new Error(error.message);
}

/**
 * Open or close one weekday.
 *
 * Closing deletes every range on that day. Opening inserts a single default
 * range, which is why the settings screen refuses to toggle a day that already
 * has more than one: availability_hours exists to support split shifts, and a
 * venue running 11:00-14:00 and 17:00-23:00 would have the evening silently
 * deleted by a round trip through a control that can only express one range.
 * Anything beyond on/off belongs on the calendar screen.
 */
export async function setDayOpen(
  venueId: string,
  dayOfWeek: number,
  open: boolean,
  defaults: { opensAt: string; closesAt: string } = { opensAt: "11:00", closesAt: "23:00" },
): Promise<void> {
  if (!open) {
    const { error } = await supabase
      .from("availability_hours")
      .delete()
      .eq("venue_id", venueId)
      .eq("day_of_week", dayOfWeek);
    if (error) throw new Error(error.message);
    return;
  }

  const { error } = await supabase.from("availability_hours").insert({
    venue_id: venueId,
    day_of_week: dayOfWeek,
    opens_at: defaults.opensAt,
    closes_at: defaults.closesAt,
  });
  if (error) throw new Error(error.message);
}

// ---- Offerings and their price items ----------------------------------------
//
// RLS scopes every one of these to the caller's own venue through
// offering_price_items_owner and offerings_all, and none of them takes a venue
// id: a caller who supplies someone else's offering id gets zero rows rather
// than an error, which is the same shape as every other write here.

export type PriceItemPatch = {
  name: string;
  amountCents: number;
  basis: PricingBasis;
  isRequired: boolean;
  conditionNote: string | null;
};

function assertPriceItem(patch: PriceItemPatch): void {
  // Checked here as well as by the CHECK constraint, because a constraint
  // violation surfaces as a Postgres error string that means nothing to a venue
  // owner. The database is the guarantee; this is the sentence they read.
  if (!patch.name.trim()) throw new Error("Give this line item a name, like Day pass or Shoe rental.");
  if (!Number.isFinite(patch.amountCents) || patch.amountCents <= 0) {
    throw new Error("Enter an amount greater than zero.");
  }
}

export async function createPriceItem(offeringId: string, patch: PriceItemPatch): Promise<void> {
  assertPriceItem(patch);
  const { error } = await supabase.from("offering_price_items").insert({
    offering_id: offeringId,
    name: patch.name.trim(),
    amount_cents: patch.amountCents,
    basis: patch.basis,
    is_required: patch.isRequired,
    condition_note: patch.conditionNote?.trim() || null,
    // Appended, not inserted at the top. A venue reading their own price list
    // expects the thing they just added at the bottom of it.
    sort_order: Math.floor(Date.now() / 1000),
  });
  if (error) throw new Error(error.message);
}

export async function updatePriceItem(id: string, patch: PriceItemPatch): Promise<void> {
  assertPriceItem(patch);
  const { error } = await supabase
    .from("offering_price_items")
    .update({
      name: patch.name.trim(),
      amount_cents: patch.amountCents,
      basis: patch.basis,
      is_required: patch.isRequired,
      condition_note: patch.conditionNote?.trim() || null,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

/**
 * Deactivates rather than deletes.
 *
 * compute_offering_total already ignores inactive items, so this removes it from
 * every price the crew sees. Keeping the row means a booking taken last week can
 * still be explained by the prices that were live when it was taken.
 */
export async function removePriceItem(id: string): Promise<void> {
  const { error } = await supabase
    .from("offering_price_items")
    .update({ is_active: false })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

/**
 * Same soft delete for a whole offering. offerings.is_active is what the matcher
 * filters on, so this takes it out of circulation immediately while leaving
 * historic bookings able to name what was booked.
 */
export async function removeOffering(id: string): Promise<void> {
  const { error } = await supabase.from("offerings").update({ is_active: false }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function getDashboardKpis(): Promise<DashboardKpis | null> {
  // A function rather than an aggregate query: PostgREST aggregates are gated
  // behind a server setting, and the day and week boundaries have to be
  // computed in the venue's own timezone.
  const { data, error } = await supabase.rpc("venue_dashboard_kpis").maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;

  const row = data as Record<string, number | null>;
  return {
    bookingsToday: row.bookings_today ?? 0,
    seatsBookedToday: row.seats_booked_today ?? 0,
    groupsCapacity: row.groups_capacity ?? null,
    revenuePendingCents: Number(row.revenue_pending_cents ?? 0),
    noShowsThisWeek: row.no_shows_this_week ?? 0,
    pendingRequests: row.pending_requests ?? 0,
  };
}

/** Venue-local midnight boundaries for the day N days from today. */
function venueDayBounds(timezone: string, dayOffset = 0): [string, string] {
  const now = new Date();
  const local = new Date(now.toLocaleString("en-US", { timeZone: timezone }));
  local.setDate(local.getDate() + dayOffset);
  local.setHours(0, 0, 0, 0);
  const start = new Date(local);
  const end = new Date(local);
  end.setDate(end.getDate() + 1);
  return [start.toISOString(), end.toISOString()];
}

export async function getTodaysBookings(timezone: string): Promise<BookingSummary[]> {
  const [from, to] = venueDayBounds(timezone, 0);
  const { data, error } = await supabase
    .from("bookings")
    .select(BOOKING_COLUMNS)
    .gte("starts_at", from)
    .lt("starts_at", to)
    .in("status", ACTIVE_STATUSES)
    .order("starts_at", { ascending: true });

  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as BookingRow[]).map(toSummary);
}

export async function getUpcomingBookings(): Promise<BookingSummary[]> {
  // A pending booking IS a bookings row, so this one query already contains it.
  // The mock had to synthesise it from a separate object and splice it in;
  // porting that would have yielded the same id twice and duplicate React keys
  // on the week grid.
  const from = new Date(Date.now() - 12 * 3600_000).toISOString();
  const { data, error } = await supabase
    .from("bookings")
    .select(BOOKING_COLUMNS)
    .gte("starts_at", from)
    .in("status", ACTIVE_STATUSES)
    .order("starts_at", { ascending: true });

  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as BookingRow[]).map(toSummary);
}

export async function getBooking(id: string): Promise<BookingDetail | null> {
  const { data, error } = await supabase
    .from("bookings")
    .select(
      BOOKING_COLUMNS +
        ", booking_notes(type, body)" +
        ", booking_roster(display_name, is_leader, avatar_color, sort_order)",
    )
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  const row = data as unknown as BookingRow & {
    booking_notes: BookingNoteView[] | null;
    booking_roster:
      | {
          display_name: string;
          is_leader: boolean;
          avatar_color: string | null;
          sort_order: number;
        }[]
      | null;
  };

  return {
    ...toSummary(row),
    arrivalAt: row.arrival_at,
    notes: row.booking_notes ?? [],
    roster: (row.booking_roster ?? [])
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((m) => ({
        displayName: m.display_name,
        isLeader: m.is_leader,
        avatarColor: m.avatar_color,
      })),
  };
}

/** The soonest still-open request, for the nav badge. */
export async function getLiveRequest(): Promise<BookingSummary | null> {
  const { data, error } = await supabase
    .from("bookings")
    .select(BOOKING_COLUMNS)
    .eq("status", "pending")
    .gt("request_expires_at", new Date().toISOString())
    .order("request_expires_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? toSummary(data as unknown as BookingRow) : null;
}

export async function getAvailability(): Promise<AvailabilityRange[]> {
  const { data, error } = await supabase
    .from("availability_hours")
    .select("id, day_of_week, opens_at, closes_at")
    .order("day_of_week", { ascending: true })
    .order("opens_at", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({
    id: r.id,
    dayOfWeek: r.day_of_week,
    // Postgres serialises `time` as "11:00:00" but the view model and the
    // <input type="time"> bindings expect "11:00". Without the trim, the
    // settings form's dirty check fires on load with no user edit.
    opensAt: String(r.opens_at).slice(0, 5),
    closesAt: String(r.closes_at).slice(0, 5),
  }));
}

/**
 * Takes a venueId and filters on it. That is not redundant with RLS, it is the
 * scoping.
 *
 * This used to select every row and let RLS narrow it to the owner's venue,
 * which worked for exactly as long as `offerings_all` was the only policy on the
 * table. 20260805000000 added `offerings_crew_read` so a crew could see
 * published pricing, scoped `to authenticated`. RLS policies are PERMISSIVE and
 * OR'd together, and a venue owner is also `authenticated`, so the owner started
 * matching the crew policy as well: their settings screen listed every published
 * venue's offerings, including other real users'.
 *
 * A second permissive policy can only ever widen what a query returns. Anything
 * that must be one venue's data says so in the query.
 */
export async function getOfferings(venueId: string): Promise<OfferingView[]> {
  const { data, error } = await supabase
    .from("offerings")
    // One round trip, not N+1. PostgREST embeds the child rows through the
    // foreign key, and the inner order() sorts them rather than leaving the
    // display order to whatever the planner returns.
    .select(
      `id, name, capacity, duration_minutes, is_active,
       offering_price_items (id, name, amount_cents, basis, is_required, condition_note, sort_order, is_active)`,
    )
    .eq("venue_id", venueId)
    .eq("is_active", true)
    .eq("offering_price_items.is_active", true)
    .order("sort_order", { ascending: true })
    .order("sort_order", { referencedTable: "offering_price_items", ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []).map((o) => ({
    id: o.id,
    name: o.name,
    capacity: o.capacity,
    durationMinutes: o.duration_minutes,
    isActive: o.is_active,
    priceItems: ((o.offering_price_items ?? []) as PriceItemRow[]).map((i) => ({
      id: i.id,
      name: i.name,
      amountCents: i.amount_cents,
      basis: i.basis as PricingBasis,
      isRequired: i.is_required,
      conditionNote: i.condition_note,
    })),
  }));
}

// No generated Database types in this repo yet, so the embedded rows come back
// untyped and need a shape to land in.
type PriceItemRow = {
  id: string;
  name: string;
  amount_cents: number;
  basis: string;
  is_required: boolean;
  condition_note: string | null;
};

// getEarnings is deliberately NOT wired to live data yet.
//
// It maps to payouts + stripe_accounts, and there is no Stripe integration in
// this repo: StripeConnectStub.tsx is a stub and no SDK is a dependency. A live
// V9 would therefore read "payouts disabled, $0" permanently, on the exact
// screen where the founding-venue pitch ("you pay nothing until we bring you a
// paying group") is supposed to pay off. docs/venue-workflow.md already says
// Stripe appears at the first real payout, not at onboarding. Returning null
// lets the screen render its own not-yet state honestly. Wire this when there
// is a payout to show.
export async function getEarnings(): Promise<EarningsSummary | null> {
  return null;
}

