import { supabase } from "../lib/supabase";

// Data layer for the venue app. Every query runs under the signed-in owner's
// session, so RLS scopes results to their venue automatically. Rows come back
// snake_case from PostgREST; we shape them into the exact view-models the screens
// render. Money stays in integer cents until formatted for display.

export interface BookingRow {
  id: string;
  status: string;
  confirmation_reference: string | null;
  starts_at: string;
  ends_at: string | null;
  arrival_at: string | null;
  party_size: number;
  crew_leader_name: string;
  amount_cents: number;
  commission_cents: number;
  payout_amount_cents: number;
  requested_at: string;
  request_expires_at: string | null;
  offering: { name: string; group_price_cents: number; capacity: number; duration_minutes: number } | null;
}

export interface RosterRow { display_name: string; is_leader: boolean; avatar_color: string | null; sort_order: number; user_id: string | null; }
export interface NoteRow { type: string; body: string; }

const BOOKING_SELECT =
  "id,status,confirmation_reference,starts_at,ends_at,arrival_at,party_size,crew_leader_name,amount_cents,commission_cents,payout_amount_cents,requested_at,request_expires_at,offering:offerings(name,group_price_cents,capacity,duration_minutes)";

export async function listBookings(venueId: string): Promise<BookingRow[]> {
  const { data, error } = await supabase
    .from("bookings")
    .select(BOOKING_SELECT)
    .eq("venue_id", venueId)
    .order("starts_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as unknown as BookingRow[];
}

export interface FullBooking { booking: BookingRow; roster: RosterRow[]; notes: NoteRow[]; }

async function bookingWithChildren(row: BookingRow | null): Promise<FullBooking | null> {
  if (!row) return null;
  const [roster, notes] = await Promise.all([
    supabase.from("booking_roster").select("display_name,is_leader,avatar_color,sort_order,user_id").eq("booking_id", row.id).order("sort_order"),
    supabase.from("booking_notes").select("type,body").eq("booking_id", row.id),
  ]);
  return {
    booking: row,
    roster: (roster.data ?? []) as RosterRow[],
    notes: (notes.data ?? []) as NoteRow[],
  };
}

// The live doorbell (V7). Pass an id to fetch a specific one, else the newest pending.
export async function getRequest(id?: string): Promise<FullBooking | null> {
  let q = supabase.from("bookings").select(BOOKING_SELECT);
  q = id ? q.eq("id", id) : q.eq("status", "pending").order("requested_at", { ascending: false }).limit(1);
  const { data, error } = await q.maybeSingle();
  if (error) throw error;
  return bookingWithChildren(data as unknown as BookingRow | null);
}

// A booking detail (V8). Pass an id, else the newest confirmed/arrived/completed.
export async function getBookingDetail(id?: string): Promise<FullBooking | null> {
  let q = supabase.from("bookings").select(BOOKING_SELECT);
  q = id
    ? q.eq("id", id)
    : q.in("status", ["confirmed", "arrived", "completed"]).order("starts_at", { ascending: false }).limit(1);
  const { data, error } = await q.maybeSingle();
  if (error) throw error;
  return bookingWithChildren(data as unknown as BookingRow | null);
}

export interface OfferingRow { id: string; name: string; group_price_cents: number; capacity: number; duration_minutes: number; sort_order: number; }

export async function listOfferings(venueId: string): Promise<OfferingRow[]> {
  const { data, error } = await supabase
    .from("offerings")
    .select("id,name,group_price_cents,capacity,duration_minutes,sort_order")
    .eq("venue_id", venueId)
    .eq("is_active", true)
    .order("sort_order");
  if (error) throw error;
  return (data ?? []) as OfferingRow[];
}

export interface HoursRow { day_of_week: number; opens_at: string; closes_at: string; }
export interface OverrideRow { id: string; date: string; is_closed: boolean; opens_at: string | null; closes_at: string | null; reason: string | null; }

export async function getAvailability(venueId: string): Promise<{ hours: HoursRow[]; overrides: OverrideRow[] }> {
  const [hours, overrides] = await Promise.all([
    supabase.from("availability_hours").select("day_of_week,opens_at,closes_at").eq("venue_id", venueId).order("day_of_week"),
    supabase.from("availability_overrides").select("id,date,is_closed,opens_at,closes_at,reason").eq("venue_id", venueId).order("date"),
  ]);
  if (hours.error) throw hours.error;
  if (overrides.error) throw overrides.error;
  return { hours: (hours.data ?? []) as HoursRow[], overrides: (overrides.data ?? []) as OverrideRow[] };
}

export interface StripeRow { status: string; payouts_enabled: boolean; }
export interface PayoutRow { id: string; amount_cents: number; status: string; paid_at: string | null; initiated_at: string; }

export async function getEarnings(venueId: string): Promise<{ stripe: StripeRow | null; payouts: PayoutRow[]; bookings: BookingRow[] }> {
  const [stripe, payouts, bookings] = await Promise.all([
    supabase.from("stripe_accounts").select("status,payouts_enabled").eq("venue_id", venueId).maybeSingle(),
    supabase.from("payouts").select("id,amount_cents,status,paid_at,initiated_at").eq("venue_id", venueId).order("initiated_at", { ascending: false }),
    listBookings(venueId),
  ]);
  if (stripe.error) throw stripe.error;
  if (payouts.error) throw payouts.error;
  return {
    stripe: (stripe.data as StripeRow | null) ?? null,
    payouts: (payouts.data ?? []) as PayoutRow[],
    bookings,
  };
}
