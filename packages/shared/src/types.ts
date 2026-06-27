// Shared domain types for the Aventure platform.
// Consumed by apps/crew, apps/venue, and the api backend.
//
// ⚠️ STALE — these types mirror the retired wrong-domain scaffold
// (event-production staffing: CrewSkill = audio/lighting/stage, hourlyRate,
// etc.), NOT the actual Aventure product. The real data model now lives in
// supabase/migrations/2026*.sql (venues, offerings, availability, bookings,
// payouts, response windows). Rewrite this file to match those migrations
// before building against it. See supabase/README.md.

export type ID = string;
export type ISODateString = string;

export type UserRole = "crew" | "venue" | "admin";

export interface User {
  id: ID;
  email: string;
  fullName: string;
  role: UserRole;
  createdAt: ISODateString;
}

export interface Venue {
  id: ID;
  ownerId: ID;
  name: string;
  description: string | null;
  address: string;
  city: string;
  capacity: number;
  createdAt: ISODateString;
}

export type CrewSkill =
  | "audio"
  | "lighting"
  | "stage"
  | "security"
  | "bar"
  | "front_of_house";

export interface CrewMember {
  id: ID;
  userId: ID;
  displayName: string;
  skills: CrewSkill[];
  hourlyRate: number;
  bio: string | null;
}

export type BookingStatus =
  | "draft"
  | "requested"
  | "confirmed"
  | "in_progress"
  | "completed"
  | "cancelled";

export interface Booking {
  id: ID;
  venueId: ID;
  crewId: ID;
  status: BookingStatus;
  startsAt: ISODateString;
  endsAt: ISODateString;
  notes: string | null;
  createdAt: ISODateString;
}

// Generic API response envelope used by the backend.
export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };
