// The SMS doorbell's data layer.
//
// Deliberately separate from repo.ts. Everything in there is venue-scoped and
// reads through the owner's session; this reads through a bearer token in the
// URL with no session at all, because the link opens on a front-desk phone
// inside a window that can be as short as 10 minutes. Different credential,
// different trust model, different file.
//
// Both calls are RPCs rather than table reads: the token check, the pending
// check, and the expiry check all have to happen in Postgres. See
// supabase/migrations/20260731020000_doorbell_token.sql.
import { supabase } from "../lib/supabase.js";
import type { BookingNoteView } from "./repo.js";

export interface DoorbellRequest {
  id: string;
  offeringName: string;
  startsAt: string;
  endsAt: string | null;
  partySize: number;
  crewLeaderName: string;
  amountCents: number;
  payoutAmountCents: number;
  requestExpiresAt: string | null;
  status: string;
  venueName: string;
  venueTimezone: string;
  notes: BookingNoteView[];
}

/** What the server says happened. The client never decides these. */
export type RespondOutcome =
  | "accepted"
  | "declined"
  | "already_answered"
  | "expired"
  | "not_found"
  | "error";

export async function getRequestByToken(
  bookingId: string,
  token: string,
): Promise<DoorbellRequest | null> {
  const { data, error } = await supabase
    .rpc("get_booking_by_token", { p_booking_id: bookingId, p_token: token })
    .maybeSingle();

  if (error || !data) return null;

  const row = data as Record<string, unknown>;
  return {
    id: row.id as string,
    offeringName: row.offering_name as string,
    startsAt: row.starts_at as string,
    endsAt: (row.ends_at as string) ?? null,
    partySize: row.party_size as number,
    crewLeaderName: row.crew_leader_name as string,
    amountCents: row.amount_cents as number,
    payoutAmountCents: row.payout_amount_cents as number,
    requestExpiresAt: (row.request_expires_at as string) ?? null,
    status: row.status as string,
    venueName: row.venue_name as string,
    venueTimezone: row.venue_timezone as string,
    notes: (row.notes as BookingNoteView[]) ?? [],
  };
}

export async function respondToBooking(
  bookingId: string,
  token: string,
  action: "accept" | "decline",
): Promise<{ outcome: RespondOutcome; confirmationReference: string | null }> {
  const { data, error } = await supabase
    .rpc("respond_to_booking", {
      p_booking_id: bookingId,
      p_token: token,
      p_action: action,
    })
    .maybeSingle();

  // A transport failure is not an outcome the server reported, so it must not
  // be rendered as one. "error" keeps the venue on the screen with the buttons
  // live, because the booking may well still be answerable.
  if (error || !data) return { outcome: "error", confirmationReference: null };

  const row = data as Record<string, unknown>;
  return {
    outcome: row.outcome as RespondOutcome,
    confirmationReference: (row.confirmation_reference as string) ?? null,
  };
}
