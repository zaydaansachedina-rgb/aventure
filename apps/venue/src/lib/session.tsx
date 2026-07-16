import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import type { Venue } from "@aventure/shared";

// Session + current-venue context. The venue app is single-venue-per-owner, so
// once a venue owner signs in, we resolve their one venue (RLS returns only theirs)
// and hand it to every screen. Everything below the router reads from here.
interface SessionCtx {
  session: Session | null;
  venue: Venue | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const Ctx = createContext<SessionCtx>({ session: null, venue: null, loading: true, signOut: async () => {} });

// Maps the snake_case venues row to the camelCase shared Venue type.
function mapVenue(r: Record<string, unknown>): Venue {
  return {
    id: r.id as string,
    ownerUserId: r.owner_user_id as string,
    name: r.name as string,
    venueType: r.venue_type as Venue["venueType"],
    venueTypeOther: (r.venue_type_other as string) ?? null,
    contactName: r.contact_name as string,
    doorbellPhone: r.doorbell_phone as string,
    doorbellVerified: r.doorbell_verified as boolean,
    doorbellVerifiedAt: (r.doorbell_verified_at as string) ?? null,
    addressRaw: (r.address_raw as string) ?? null,
    addressLine1: (r.address_line1 as string) ?? null,
    city: (r.city as string) ?? null,
    region: (r.region as string) ?? null,
    postalCode: (r.postal_code as string) ?? null,
    lat: (r.lat as number) ?? null,
    lng: (r.lng as number) ?? null,
    timezone: r.timezone as string,
    isFounding: r.is_founding as boolean,
    commissionRate: Number(r.commission_rate ?? 0),
    acceptingBookings: r.accepting_bookings as boolean,
    onboardingCompletedAt: (r.onboarding_completed_at as string) ?? null,
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string,
  };
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [venue, setVenue] = useState<Venue | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // Whenever we have a session, resolve the owner's venue (RLS scopes it).
  useEffect(() => {
    if (!session) {
      setVenue(null);
      return;
    }
    supabase
      .from("venues")
      .select("*")
      .limit(1)
      .maybeSingle()
      .then(({ data }) => setVenue(data ? mapVenue(data) : null));
  }, [session]);

  const signOut = async () => {
    await supabase.auth.signOut();
    setVenue(null);
  };

  return <Ctx.Provider value={{ session, venue, loading, signOut }}>{children}</Ctx.Provider>;
}

export const useSession = () => useContext(Ctx);
