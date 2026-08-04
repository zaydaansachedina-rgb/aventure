// Draft -> canonical promotion.
//
// The wizard collects strings from a form; the database wants an enum, integer
// cents, minutes, and a smallint[] of day numbers. This module owns that
// translation and nothing else, so the wizard stays a form and the RPC stays a
// transaction.
//
// One call, not three inserts: venues + offerings + availability_hours must
// appear together or not at all, and PostgREST has no client-side transaction.
// See supabase/migrations/20260731010000_venue_onboarding_rpc.sql.
import { supabase } from "../lib/supabase.js";
import { DAY_OF_WEEK, resolveVenueType, type OnboardingDraft } from "./types.js";

export type SubmitResult =
  | { ok: true; venueId: string }
  | { ok: false; message: string; alreadyExists?: boolean };

// Currency comes off the form as "199.50" or "200". Rounding rather than
// truncating: parseInt("199.99" * 100) can land on 19998 through float error.
function toCents(value: string): number {
  return Math.round(Number(value.trim()) * 100);
}

export async function submitOnboarding(draft: OnboardingDraft): Promise<SubmitResult> {
  const { venueType, venueTypeOther } = resolveVenueType(draft);
  if (!venueType) {
    return { ok: false, message: "Pick what kind of place this is before finishing." };
  }

  // Sorted so availability_hours rows land in day order, which is how V3 and
  // the settings screen read them back.
  const openDays = draft.openDays
    .map((d) => DAY_OF_WEEK[d])
    .sort((a, b) => a - b);

  const { data, error } = await supabase.rpc("create_venue_from_onboarding", {
    p_name: draft.venueName.trim(),
    p_venue_type: venueType,
    p_venue_type_other: venueTypeOther,
    p_contact_name: draft.contactName.trim(),
    // The RPC raises 22023 on a malformed or blank address rather than storing
    // it, because a null doorbell_email is not an empty state: doorbell_recipient()
    // silently falls back to the owner's login and every future booking request
    // goes to the wrong inbox looking perfectly healthy. Validation blocks the
    // doorbell step on the same shape, so this is belt and braces.
    p_doorbell_email: draft.doorbellEmail.trim(),
    p_offering_name: draft.offeringName.trim(),
    p_price_cents: toCents(draft.price),
    p_pricing_mode: draft.pricingMode,
    p_capacity: Number(draft.capacity.trim()),
    p_duration_minutes: Number(draft.durationMinutes.trim()),
    p_open_days: openDays,
    p_opens_at: draft.openTime,
    p_closes_at: draft.closeTime,
    p_address_raw: draft.address.trim() || null,
    // Venue-local time is load-bearing for the response window and the
    // calendar. Read it from the browser rather than defaulting to the
    // company's own zone; the RPC falls back to America/Toronto.
    p_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Toronto",
    p_max_groups_per_day: draft.maxGroupsPerNight.trim()
      ? Number(draft.maxGroupsPerNight.trim())
      : null,
  });

  if (error) {
    // 23505 is the RPC's own guard: this account already has a venue. It is the
    // expected outcome of a double-submit or a stale localStorage draft
    // replayed after a successful one, so it is not an error the owner caused
    // and should not be shown as a failure.
    if (error.code === "23505") {
      return { ok: false, alreadyExists: true, message: "This account already has a venue set up." };
    }
    if (error.code === "28000") {
      return { ok: false, message: "Your session expired. Sign in again to finish setup." };
    }
    return {
      ok: false,
      message: "We could not save your setup. Check your connection and try again.",
    };
  }

  return { ok: true, venueId: data as string };
}
