import { needsVenueTypeOther } from "./types.js";
import type { OnboardingDraft, StepKey } from "./types.js";
import { toE164 } from "../lib/phone.js";

/**
 * Upper bound on venues.max_groups_per_day accepted at onboarding. Groups, not
 * guests: a busy escape room runs a dozen sessions on a Saturday. The column
 * itself only has a >= 1 CHECK; tightening it needs a migration that handles
 * the live rows already above this (see TODOS.md).
 */
export const MAX_GROUPS_PER_NIGHT = 40;

export type Errors = Partial<Record<keyof OnboardingDraft, string>>;

// Was a loose 7-to-15-digit count, which accepted 437607178 -- nine digits, one
// short of a real Toronto number -- into this project's live data. Now it is the
// same rule the database enforces: normalisable to E.164 or rejected.
export function isLikelyPhone(value: string): boolean {
  return toE164(value) !== null;
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function isContactIdentifier(value: string): boolean {
  return isEmail(value) || isLikelyPhone(value);
}

export function isPositiveMoney(value: string): boolean {
  return /^\d+(\.\d{1,2})?$/.test(value.trim()) && Number(value) > 0;
}

export function isPositiveInt(value: string): boolean {
  return /^\d+$/.test(value.trim()) && Number(value) > 0;
}

// Returns the errors for a single step. An empty object means the step is valid.
export function validateStep(step: StepKey, d: OnboardingDraft): Errors {
  const e: Errors = {};

  if (step === "basics") {
    if (!d.venueName.trim()) e.venueName = "Add your venue name.";
    if (!d.venueTypeId) {
      e.venueTypeId = "Pick what kind of place this is.";
    } else if (needsVenueTypeOther(d) && !d.venueTypeOther.trim()) {
      // venue_type_other_present (20260626120100_venues.sql) makes this a hard
      // requirement, not a nicety: 'other' with a null label fails the insert.
      e.venueTypeOther = "Tell us what kind of place this is.";
    }
    if (!d.address.trim()) e.address = "Add your address.";
    if (!d.contactName.trim()) e.contactName = "Add a contact name.";
    if (!d.contactIdentifier.trim()) {
      e.contactIdentifier = "Add an email or mobile so you can pick up where you left off.";
    } else if (!isContactIdentifier(d.contactIdentifier)) {
      e.contactIdentifier = "Enter a valid email or mobile number.";
    }
  }

  if (step === "doorbell") {
    // No doorbellVerified gate any more. The step used to require it, and the
    // only thing that could set it was a button that sent nothing and a "Yes, it
    // works" the owner clicked about a text that never existed. A required
    // checkbox asserting a fact nobody checked is worse than no check at all: it
    // reads as proof on the settings screen afterwards.
    //
    // The address shape is still enforced, because a typo here is unrecoverable
    // in the specific way that matters: onboarding succeeds, pings send, and
    // they arrive nowhere.
    if (!d.doorbellEmail.trim()) {
      e.doorbellEmail = "Add the address that should get booking requests.";
    } else if (!isEmail(d.doorbellEmail)) {
      e.doorbellEmail = "That does not look like an email address.";
    }
  }

  if (step === "offering") {
    if (!d.offeringName.trim()) e.offeringName = "Name one experience to start.";
    if (!d.price.trim()) {
      // The prompt has to name the mode. "Add a price" leaves an owner who
      // charges per head guessing whether the box wants 25 or 150.
      e.price =
        d.pricingMode === "per_person"
          ? "Add the price for one person."
          : "Add the price for a whole group.";
    } else if (!isPositiveMoney(d.price)) {
      e.price = "Enter a price like 200 or 199.50.";
    }
    if (!d.capacity.trim()) {
      e.capacity = "How many people fit in one booking?";
    } else if (!isPositiveInt(d.capacity)) {
      e.capacity = "Enter a whole number.";
    }
    // offerings.duration_minutes is NOT NULL and drives bookings.ends_at, which
    // drives the calendar block height. It was never collected before.
    if (!d.durationMinutes.trim()) {
      e.durationMinutes = "How long does it run, in minutes?";
    } else if (!isPositiveInt(d.durationMinutes)) {
      e.durationMinutes = "Enter a whole number of minutes.";
    }
  }

  if (step === "availability") {
    if (!d.bookingMode) {
      e.bookingMode = "Pick how you take bookings.";
    } else {
      // Both modes need open days and an open/close range: availability_hours
      // is the Layer 1 baseline the matcher books against regardless of whether
      // the venue runs fixed slots inside those hours.
      if (d.openDays.length === 0) e.openDays = "Pick at least one day you are open.";
      if (!d.openTime) e.openTime = "Add an opening time.";
      if (!d.closeTime) e.closeTime = "Add a closing time.";
      if (d.openTime && d.closeTime && d.closeTime <= d.openTime) {
        e.closeTime = "Closing time has to be after opening time.";
      }

      if (d.bookingMode === "hours") {
        if (!d.maxGroupsPerNight.trim()) {
          e.maxGroupsPerNight = "How many groups can you take a night?";
        } else if (!isPositiveInt(d.maxGroupsPerNight)) {
          e.maxGroupsPerNight = "Enter a whole number.";
        } else if (Number(d.maxGroupsPerNight) > MAX_GROUPS_PER_NIGHT) {
          // Live data has a 123 in it. That is almost always guests, not groups,
          // and it turns the dashboard's "0 of 123" KPI into noise.
          e.maxGroupsPerNight = `That's a lot of separate groups for one night. Count bookings, not guests (up to ${MAX_GROUPS_PER_NIGHT}).`;
        }
      } else if (d.bookingMode === "slots") {
        const filled = d.slotStartTimes.filter((s) => s.trim());
        if (filled.length === 0) e.slotStartTimes = "Add at least one start time.";
      }
    }
  }

  return e;
}

export function stepIsValid(step: StepKey, d: OnboardingDraft): boolean {
  return Object.keys(validateStep(step, d)).length === 0;
}
