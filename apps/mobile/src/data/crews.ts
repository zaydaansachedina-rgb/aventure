/**
 * Crew model + demo data. Crew names line up with the quest crews in quests.ts
 * so byCrew(name) links a crew to its quests. Local demo data only for now.
 * TODO: replace `crews` and `messages` with Supabase queries — `crew_members`
 * is done (see fetchCrewMembers below), the other two are still local mock.
 */
import type { CrewMember, Profile } from "../../../../packages/shared/src/types";
import { supabase } from "@/lib/supabase";

// UI-view-model shape (initials, "you") — not a duplicate of the shared
// CrewMember/Profile schema types, which have no such concept. crew.members
// below stays this shape for the two mock-only consumers (crew-profile.tsx's
// avatar cluster, the crews tab list); fetchCrewMembers() below returns the
// real, shared-typed shape for the one screen that's actually wired.
export type CrewMemberInfo = { initials: string; name: string; you?: boolean; leader?: boolean };

// What the crew-members screen actually needs per row: the membership fact
// (role) plus the profile fields it displays. Built from the shared types
// rather than redeclaring the same fields locally.
export type CrewMemberWithProfile = Pick<CrewMember, "id" | "role" | "joinedAt"> & {
  profile: Pick<Profile, "id" | "firstName" | "lastInitial" | "avatarUrl">;
};

// Raw shape of one row as Postgres/PostgREST actually returns it (snake_case,
// the embedded relation named after the target table). Not the shared type —
// this is the wire shape before mapping to it below.
type CrewMemberJoinRow = {
  id: string;
  role: CrewMember["role"];
  joined_at: string;
  profiles: {
    id: string;
    first_name: string | null;
    last_initial: string | null;
    avatar_url: string | null;
  };
};

// Only one of the three mock CREWS below (the one deliberately repurposed to
// point at the real seeded "Weekend Warriors" crew_id) has a real backing row.
// The other two still carry the pre-existing slug-style mock ids
// ('frosh-forever', 'sunday-run'). crew_members.crew_id is a uuid column, so
// querying it with a non-UUID string doesn't return zero rows — it throws a
// Postgres 22P02 cast error. Callers MUST check this before calling
// fetchCrewMembers, or a raw DB error surfaces straight into the UI for two
// of the three crews (caught in review before this shipped).
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function hasRealBackingData(crewId: string): boolean {
  return UUID_RE.test(crewId);
}

// The one real query this migration wires up: every member of a crew, joined
// to their profile for name/avatar. profiles!inner (not the default embed) is
// deliberate — crew_members.member_id is NOT NULL with ON DELETE CASCADE, so a
// matching profile always exists; !inner asserts that instead of leaving a
// defensive-but-wrong "profiles could be null" in the type.
//
// Runs under whatever session is currently signed in (or none — anon, until
// the auth screens are wired). RLS decides what comes back: a real member of
// this crew gets every row; anyone else gets an empty array, never an error
// and never another crew's data. Verified directly against the live project
// (fekzpwzyheonjvzlhdoz) as both a real member and a real non-member before
// this shipped — see the migration profiles_crewmate_select for why the
// profiles half of this join needed its own RLS policy to not silently
// return blank names for everyone but the caller.
//
// Callers should guard with hasRealBackingData(crewId) first — this function
// doesn't check it itself, since a caller passing a non-UUID id here is a
// programmer error worth surfacing, not something to quietly swallow.
export async function fetchCrewMembers(crewId: string): Promise<CrewMemberWithProfile[]> {
  const { data, error } = await supabase
    .from("crew_members")
    .select("id, role, joined_at, profiles!inner ( id, first_name, last_initial, avatar_url )")
    .eq("crew_id", crewId)
    .returns<CrewMemberJoinRow[]>();

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id,
    role: row.role,
    joinedAt: row.joined_at,
    profile: {
      id: row.profiles.id,
      firstName: row.profiles.first_name,
      lastInitial: row.profiles.last_initial,
      avatarUrl: row.profiles.avatar_url,
    },
  }));
}

export type ChatMsg = {
  id: string;
  initials: string; // author avatar; '' for system
  name: string;
  text: string;
  at: string; // display label, e.g. "2:14 PM"
  you?: boolean;
  system?: boolean;
};

export type Crew = {
  id: string;
  name: string;
  formed: string;
  memberCount: number;
  capacity: number;
  blurb: string;
  members: CrewMemberInfo[];
  history: string[];
  chat: ChatMsg[];
};

export const CREWS: Crew[] = [
  {
    // Real crew_id from supabase/seed.sql ("Weekend Warriors": Marcus/Maya/Theo),
    // deliberately — this is the one crew the members screen can actually
    // fetch real rows for via fetchCrewMembers(). The name/blurb/history/chat
    // below are still local mock (crews and messages aren't wired yet), so
    // the chat log's Zaydaan/Kira/Jude and the real members list (Marcus,
    // Maya, Theo) intentionally don't match right now — that mismatch is the
    // accurate state of a partially-wired screen, not a bug to paper over.
    id: '00000000-0000-0000-0000-0000000000e1',
    name: 'The Usual Suspects',
    formed: 'formed Jan 2025',
    memberCount: 6,
    capacity: 8,
    blurb: 'Quest live tonight',
    members: [
      { initials: 'ZM', name: 'Zaydaan', you: true, leader: true },
      { initials: 'KA', name: 'Kira' },
      { initials: 'JP', name: 'Jude' },
      { initials: 'RS', name: 'Remi' },
      { initials: 'MA', name: 'Mara' },
      { initials: 'DL', name: 'Dana' },
    ],
    history: ['Sunset Kayak & Tacos · May 24', 'Rooftop Cinema · May 3', 'Harbour Night Swim · Apr 15'],
    chat: [
      { id: 'm1', initials: '', name: 'Aventure', text: 'Speakeasy & Late-Night Eats is live. Meet at Balzac’s Coffee by 7:40 PM.', at: '7:12 PM', system: true },
      { id: 'm2', initials: 'JP', name: 'Jude', text: 'omw, grabbing Remi on the way', at: '7:15 PM' },
      { id: 'm3', initials: 'KA', name: 'Kira', text: 'already here ☕️', at: '7:18 PM' },
      { id: 'm4', initials: 'ZM', name: 'Zaydaan', text: 'legends. 2 mins out', at: '7:19 PM', you: true },
    ],
  },
  {
    id: 'frosh-forever',
    name: 'Frosh Week Forever',
    formed: 'formed Sept 2025',
    memberCount: 5,
    capacity: 8,
    blurb: 'Rooftop Mini-Golf scheduled',
    members: [
      { initials: 'ZM', name: 'Zaydaan', you: true, leader: true },
      { initials: 'KA', name: 'Kayla' },
      { initials: 'JP', name: 'Jordan' },
      { initials: 'MA', name: 'Maya' },
      { initials: 'TO', name: 'Theo' },
    ],
    history: ['Vintage Arcade Crawl · May 11', 'Ramen & Records · Apr 28', 'Sunset Kayak · Apr 9'],
    chat: [
      { id: 'm1', initials: '', name: 'Aventure', text: 'Rooftop Mini-Golf + Tacos is locked in for Saturday 8:00 PM 🎉', at: 'Tue', system: true },
      { id: 'm2', initials: 'MA', name: 'Maya', text: 'been waiting for this one', at: 'Tue' },
      { id: 'm3', initials: 'TO', name: 'Theo', text: 'who’s driving?', at: 'Wed' },
      { id: 'm4', initials: 'ZM', name: 'Zaydaan', text: 'I’ll grab a car, meet at Leslieville Pumps', at: 'Wed', you: true },
    ],
  },
  {
    id: 'sunday-run',
    name: 'Sunday Run Club',
    formed: 'formed Mar 2026',
    memberCount: 5,
    capacity: 6,
    blurb: 'Ramen & Records · waiting on payment',
    members: [
      { initials: 'ZM', name: 'Zaydaan', you: true },
      { initials: 'EC', name: 'Elle', leader: true },
      { initials: 'NV', name: 'Nia' },
      { initials: 'HK', name: 'Hana' },
      { initials: 'BR', name: 'Bo' },
    ],
    history: ['Waterfront 10K · Jun 1', 'Trail Brunch · May 18'],
    chat: [
      { id: 'm1', initials: '', name: 'Aventure', text: 'Ramen & Records needs everyone to pay in. 3 of 5 so far.', at: '1:02 PM', system: true },
      { id: 'm2', initials: 'NV', name: 'Nia', text: 'paying now!', at: '1:20 PM' },
      { id: 'm3', initials: 'EC', name: 'Elle', text: 'count me in for records after 🎶', at: '1:44 PM' },
    ],
  },
];

export const crewById = (id?: string) => CREWS.find((c) => c.id === id) ?? CREWS[0];
export const crewByName = (name: string) => CREWS.find((c) => c.name === name);
