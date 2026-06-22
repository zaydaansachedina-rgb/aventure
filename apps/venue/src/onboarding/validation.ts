import type { OnboardingDraft, StepKey } from "./types.js";

export type Errors = Partial<Record<keyof OnboardingDraft, string>>;

// Loose phone check. A real build swaps this for libphonenumber and stores E.164.
export function isLikelyPhone(value: string): boolean {
  const digits = value.replace(/[^\d]/g, "");
  return digits.length >= 7 && digits.length <= 15;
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
    if (!d.venueType) e.venueType = "Pick what kind of place this is.";
    if (!d.address.trim()) e.address = "Add your address.";
    if (!d.contactName.trim()) e.contactName = "Add a contact name.";
    if (!d.contactIdentifier.trim()) {
      e.contactIdentifier = "Add an email or mobile so you can pick up where you left off.";
    } else if (!isContactIdentifier(d.contactIdentifier)) {
      e.contactIdentifier = "Enter a valid email or mobile number.";
    }
  }

  if (step === "doorbell") {
    if (!d.doorbellPhone.trim()) {
      e.doorbellPhone = "Add the number that should get booking texts.";
    } else if (!isLikelyPhone(d.doorbellPhone)) {
      e.doorbellPhone = "That does not look like a phone number.";
    } else if (!d.doorbellVerified) {
      // Verification is mandatory: an unverified number means a silent dead
      // doorbell, so the step cannot pass until it is confirmed.
      e.doorbellVerified = "Send a test text and confirm it so the doorbell works.";
    }
  }

  if (step === "offering") {
    if (!d.offeringName.trim()) e.offeringName = "Name one experience to start.";
    if (!d.groupPrice.trim()) {
      e.groupPrice = "Add the price for a whole group.";
    } else if (!isPositiveMoney(d.groupPrice)) {
      e.groupPrice = "Enter a price like 200 or 199.50.";
    }
    if (!d.capacity.trim()) {
      e.capacity = "How many people fit in one booking?";
    } else if (!isPositiveInt(d.capacity)) {
      e.capacity = "Enter a whole number.";
    }
  }

  if (step === "availability") {
    if (!d.bookingMode) {
      e.bookingMode = "Pick how you take bookings.";
    } else if (d.bookingMode === "hours") {
      if (!d.openTime) e.openTime = "Add an opening time.";
      if (!d.closeTime) e.closeTime = "Add a closing time.";
      if (!d.maxGroupsPerNight.trim()) {
        e.maxGroupsPerNight = "How many groups can you take a night?";
      } else if (!isPositiveInt(d.maxGroupsPerNight)) {
        e.maxGroupsPerNight = "Enter a whole number.";
      }
    } else if (d.bookingMode === "slots") {
      const filled = d.slotStartTimes.filter((s) => s.trim());
      if (filled.length === 0) e.slotStartTimes = "Add at least one start time.";
      if (!d.slotLengthMinutes.trim()) {
        e.slotLengthMinutes = "How long is each slot, in minutes?";
      } else if (!isPositiveInt(d.slotLengthMinutes)) {
        e.slotLengthMinutes = "Enter a whole number of minutes.";
      }
    }
  }

  return e;
}

export function stepIsValid(step: StepKey, d: OnboardingDraft): boolean {
  return Object.keys(validateStep(step, d)).length === 0;
}
