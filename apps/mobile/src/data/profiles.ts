/**
 * Own-profile access for the signed-in user. Follows the same conventions
 * as fetchCrewMembers() in data/crews.ts: explicit wire shape (snake_case,
 * as PostgREST returns it), throw on error, map to the shared camelCase
 * type at the boundary.
 *
 * The only consumer today is AuthProvider, which needs date_of_birth to
 * decide whether onboarding is complete. RLS: profiles_select_self limits
 * this to the caller's own row.
 */
import type { Profile } from "../../../../packages/shared/src/types";
import { supabase } from "@/lib/supabase";

// Raw row as PostgREST returns it, before mapping to the shared type.
type ProfileRow = {
  id: string;
  first_name: string | null;
  last_initial: string | null;
  avatar_url: string | null;
  date_of_birth: string | null;
  created_at: string;
};

export async function fetchOwnProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, first_name, last_initial, avatar_url, date_of_birth, created_at")
    .eq("id", userId)
    .returns<ProfileRow[]>()
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return {
    id: data.id,
    firstName: data.first_name,
    lastInitial: data.last_initial,
    avatarUrl: data.avatar_url,
    dateOfBirth: data.date_of_birth,
    createdAt: data.created_at,
  };
}
