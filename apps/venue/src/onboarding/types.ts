// Wizard-local draft shape. This is the UI draft that maps to the
// venue_onboarding_draft row in the backend (not yet wired). Domain types in
// @aventure/shared describe the canonical records this promotes to on submit.

export type VenueType =
  | "escape_room"
  | "axe_throwing"
  | "climbing"
  | "arcade"
  | "event_organizer"
  | "other";

export const VENUE_TYPE_OPTIONS: { value: VenueType; label: string }[] = [
  { value: "escape_room", label: "Escape room" },
  { value: "axe_throwing", label: "Axe throwing" },
  { value: "climbing", label: "Climbing or bouldering" },
  { value: "arcade", label: "Arcade or games" },
  { value: "event_organizer", label: "Event or experience organizer" },
  { value: "other", label: "Something else" },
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

export interface OnboardingDraft {
  // Step 1 - basics (V1)
  venueName: string;
  venueType: VenueType | "";
  address: string;
  contactName: string;
  contactIdentifier: string; // email or mobile, keys the account + resume link

  // Step 2 - doorbell (V2)
  doorbellPhone: string;
  doorbellVerified: boolean;

  // Step 3 - offering + price (V3)
  offeringName: string;
  groupPrice: string; // kept as string in the form, validated as currency
  capacity: string; // integer as string in the form

  // Step 4 - availability (V4)
  bookingMode: BookingMode | "";
  openTime: string; // hours mode
  closeTime: string; // hours mode
  maxGroupsPerNight: string; // hours mode
  slotStartTimes: string[]; // slots mode
  slotLengthMinutes: string; // slots mode
}

export const EMPTY_DRAFT: OnboardingDraft = {
  venueName: "",
  venueType: "",
  address: "",
  contactName: "",
  contactIdentifier: "",
  doorbellPhone: "",
  doorbellVerified: false,
  offeringName: "",
  groupPrice: "",
  capacity: "",
  bookingMode: "",
  openTime: "",
  closeTime: "",
  maxGroupsPerNight: "",
  slotStartTimes: [""],
  slotLengthMinutes: "",
};

// The four numbered wizard steps (welcome and all-set are bookends).
export const STEP_KEYS = ["basics", "doorbell", "offering", "availability"] as const;
export type StepKey = (typeof STEP_KEYS)[number];
