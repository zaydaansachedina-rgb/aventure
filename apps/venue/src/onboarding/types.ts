// Wizard-local draft shape. This is the UI draft that maps to the
// venue_onboarding_draft row in the backend (not yet wired). Domain types in
// @aventure/shared describe the canonical records this promotes to on submit.

// Canonical, not local. This used to be a hand-written union that had drifted
// from the database: "climbing" and "event_organizer" are not members of the
// public.venue_type enum (20260626120000_enums.sql), so picking either of them
// failed the insert with 22P02, and "bouldering_gym" -- which the enum does
// have, and the seed uses -- was unreachable from the wizard.
import type { PricingMode, VenueType } from "@aventure/shared";

export type { PricingMode, VenueType };

// The label a venue owner recognises is not always the enum member. Options
// that carry `otherLabel` resolve to 'other' plus a prefilled venue_type_other,
// which satisfies the venue_type_other_present CHECK without making the owner
// type their own category out.
export const VENUE_TYPE_OPTIONS: {
  id: string;
  value: VenueType;
  label: string;
  otherLabel?: string;
}[] = [
  { id: "escape_room", value: "escape_room", label: "Escape room" },
  { id: "axe_throwing", value: "axe_throwing", label: "Axe throwing" },
  { id: "bouldering_gym", value: "bouldering_gym", label: "Climbing or bouldering" },
  { id: "arcade", value: "arcade", label: "Arcade or games" },
  {
    id: "event_organizer",
    value: "other",
    label: "Event or experience organizer",
    otherLabel: "Event or experience organizer",
  },
  { id: "other", value: "other", label: "Something else" },
];

export type BookingMode = "hours" | "slots";

export type DayKey = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export const DAYS: { key: DayKey; label: string }[] = [
  { key: "mon", label: "Mon" },
  { key: "tue", label: "Tue" },
  { key: "wed", label: "Wed" },
  { key: "thu", label: "Thu" },
  { key: "fri", label: "Fri" },
  { key: "sat", label: "Sat" },
  { key: "sun", label: "Sun" },
];

// 0 = Monday .. 6 = Sunday, matching availability_hours.day_of_week
// (20260626120300_availability.sql) and the V3 row order.
export const DAY_OF_WEEK: Record<DayKey, number> = {
  mon: 0, tue: 1, wed: 2, thu: 3, fri: 4, sat: 5, sun: 6,
};

export interface OnboardingDraft {
  // Step 1 - basics (V1)
  venueName: string;
  venueTypeId: string; // id from VENUE_TYPE_OPTIONS, not the enum value
  venueTypeOther: string; // free text, required when the resolved type is 'other'
  address: string;
  contactName: string;
  contactIdentifier: string; // email or mobile, keys the account + resume link

  // Step 2 - doorbell (V2). An email address since 2026-08-13: buying an SMS
  // number needs government ID verification, so delivery moved to Resend.
  doorbellEmail: string;

  // Step 3 - offering + price (V3)
  offeringName: string;
  // What `price` means. Asked before the amount, because the answer changes what
  // number the owner should type. Defaults to per_person: most venue types in the
  // founding cohort charge per head, and an escape room owner switching to
  // per_group is a deliberate click rather than a silent mismatch.
  pricingMode: PricingMode;
  price: string; // kept as string in the form, validated as currency
  capacity: string; // integer as string in the form
  durationMinutes: string; // offerings.duration_minutes is NOT NULL

  // Step 4 - availability (V4)
  bookingMode: BookingMode | "";
  openDays: DayKey[]; // a day with no entry is closed (no availability_hours row)
  openTime: string;
  closeTime: string;
  maxGroupsPerNight: string; // hours mode -> venues.max_groups_per_day
  slotStartTimes: string[]; // slots mode
}

// Resolve the picked option back to the enum value plus its free-text partner.
export function resolveVenueType(d: OnboardingDraft): {
  venueType: VenueType | "";
  venueTypeOther: string | null;
} {
  const opt = VENUE_TYPE_OPTIONS.find((o) => o.id === d.venueTypeId);
  if (!opt) return { venueType: "", venueTypeOther: null };
  if (opt.value !== "other") return { venueType: opt.value, venueTypeOther: null };
  return {
    venueType: "other",
    venueTypeOther: (opt.otherLabel ?? d.venueTypeOther).trim() || null,
  };
}

// True when the picked option resolves to 'other' AND has no prefilled label,
// i.e. the owner has to say what they are.
export function needsVenueTypeOther(d: OnboardingDraft): boolean {
  const opt = VENUE_TYPE_OPTIONS.find((o) => o.id === d.venueTypeId);
  return !!opt && opt.value === "other" && !opt.otherLabel;
}

export const EMPTY_DRAFT: OnboardingDraft = {
  venueName: "",
  venueTypeId: "",
  venueTypeOther: "",
  address: "",
  contactName: "",
  contactIdentifier: "",
  doorbellEmail: "",
  offeringName: "",
  pricingMode: "per_person",
  price: "",
  capacity: "",
  durationMinutes: "",
  bookingMode: "",
  // Most venues open most days; deselecting is fewer clicks than selecting.
  openDays: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"],
  openTime: "",
  closeTime: "",
  maxGroupsPerNight: "",
  slotStartTimes: [""],
};

// The four numbered wizard steps (welcome and all-set are bookends).
export const STEP_KEYS = ["basics", "doorbell", "offering", "availability"] as const;
export type StepKey = (typeof STEP_KEYS)[number];
