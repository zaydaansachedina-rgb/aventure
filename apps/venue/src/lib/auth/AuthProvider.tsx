/**
 * App-wide auth state for the venue app, and the route guard that enforces it.
 *
 * Nothing above screen level owned this before, and the consequence was not a
 * missing feature but a lie. Every venue-side RLS policy is scoped to
 * `owner_user_id = auth.uid()`, so a dead session does not error: it makes
 * every query return zero rows. Two screens then render a confident falsehood.
 * BookingDetailScreen says "That booking isn't here ... may have been
 * cancelled." BookingRequestScreen says "This request is no longer open." A
 * venue reads that, closes the tab, never responds, and the crew is silently
 * routed to a backup venue.
 *
 * The sibling crew app hit this exact bug and fixed it the same way; see the
 * header of apps/mobile/src/lib/auth/AuthProvider.tsx.
 *
 * Status model:
 *   loading          session not yet read from storage (cold start)
 *   signed_out       no session -> forced to /login
 *   needs_onboarding session exists but this account has no venues row ->
 *                    forced to /onboarding. The row is created atomically at
 *                    the end of the wizard by create_venue_from_onboarding, so
 *                    "no row" is the honest signal for "onboarding incomplete".
 *                    Checking for the row rather than onboarding_completed_at
 *                    matters: the column cannot be read at all until a row
 *                    exists, so a rule written against it alone cannot
 *                    distinguish "no venue" from "venue mid-onboarding".
 *   ready            session + venue -> auth screens bounce into the app
 *
 * A session that dies later (refresh token revoked, account deleted) emits
 * SIGNED_OUT from supabase-js and lands in the signed_out branch, which owns
 * the redirect. Screens never handle that themselves.
 */
import type { Session, User } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { supabase } from "../supabase.js";

export type AuthStatus = "loading" | "signed_out" | "needs_onboarding" | "ready";

type AuthContextValue = {
  status: AuthStatus;
  session: Session | null;
  user: User | null;
  /** The signed-in owner's venue id, or null before onboarding completes. */
  venueId: string | null;
  /** Re-reads the caller's venue row. Call after finishing onboarding. */
  refreshVenue: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Reachable with no session.
 *
 * `/requests/` is the load-bearing entry. It is the SMS doorbell, opened on a
 * phone that has never visited the site, inside a response window that can be
 * as short as 10 minutes. It authenticates with a signed token in the URL, not
 * a session, precisely so a front-desk phone can answer without the owner's
 * credentials. Putting it behind this guard would mean every unanswered ping
 * routes the crew to a backup venue, and the venue looks unreliable when the
 * real cause is a login wall.
 */
const PUBLIC_PREFIXES = ["/login", "/requests/"];

/** Only meaningful without a session; a ready owner landing here goes to the app. */
const AUTH_ONLY = ["/login"];

const ONBOARDING = "/onboarding";
/** Where to send the owner back after a login they did not ask for. */
const RETURN_TO_KEY = "aventure.venue.returnTo";

function isPublic(path: string): boolean {
  return PUBLIC_PREFIXES.some((p) => path === p || path.startsWith(p));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();

  // undefined = still reading persisted storage; null = signed out.
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [venueId, setVenueId] = useState<string | null>(null);
  const [venueLoaded, setVenueLoaded] = useState(false);

  const loadVenue = useCallback(async () => {
    try {
      // maybeSingle, never single: an owner who has signed up but not finished
      // onboarding legitimately has no row, and .single() answers that with a
      // PGRST116 error rather than null.
      const { data, error } = await supabase
        .from("venues")
        .select("id")
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      setVenueId(data?.id ?? null);
    } catch {
      // A failed venue read must not sign the owner out or wedge the app on
      // 'loading'. Treat it as no venue, which routes to onboarding, the one
      // screen equipped to surface a write failure.
      setVenueId(null);
    } finally {
      setVenueLoaded(true);
    }
  }, []);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setVenueId(null);
        setVenueLoaded(true);
        return;
      }
      if (event === "TOKEN_REFRESHED") return; // the venue cannot change on a refresh
      setVenueLoaded(false);
      // Defer out of the auth callback: calling back into supabase-js from
      // inside onAuthStateChange can deadlock on the client's internal lock.
      setTimeout(() => {
        void loadVenue();
      }, 0);
    });
    return () => subscription.unsubscribe();
  }, [loadVenue]);

  const status: AuthStatus =
    session === undefined
      ? "loading"
      : session === null
        ? "signed_out"
        : !venueLoaded
          ? "loading"
          : venueId === null
            ? "needs_onboarding"
            : "ready";

  useEffect(() => {
    if (status === "loading") return;
    const path = location.pathname;

    if (status === "signed_out") {
      if (isPublic(path)) return;
      // Preserve where they were headed. The doorbell is public so it never
      // reaches here, but a bookmarked /bookings/:id should survive the login
      // rather than dumping the owner on the dashboard.
      try {
        sessionStorage.setItem(RETURN_TO_KEY, path + location.search);
      } catch {
        // Private browsing can throw on sessionStorage. Losing the return path
        // is a worse landing, not a broken one.
      }
      navigate("/login", { replace: true });
      return;
    }

    if (status === "needs_onboarding") {
      if (path === ONBOARDING) return;
      // isPublic covers the doorbell, which a signed-in owner may legitimately
      // be answering and must not be yanked out of. It ALSO covers /login,
      // which they must not be left sitting on.
      //
      // Getting this wrong made a correct sign-in look like a rejected code.
      // verifyOtp succeeds, venueLoaded flips false, status becomes 'loading',
      // and Routed swaps the whole tree for <Booting/>. That unmounts
      // LoginScreen. If the guard then declines to redirect because /login is
      // "public", the tree remounts a FRESH LoginScreen at the email step, and
      // the owner sees their code silently return them to square one. They had
      // typed it correctly; there was nowhere for them to go.
      //
      // AUTH_ONLY is the carve-out: pages that only make sense without a
      // session. The 'ready' branch below already treats them this way.
      if (isPublic(path) && !AUTH_ONLY.includes(path)) return;
      navigate(ONBOARDING, { replace: true });
      return;
    }

    // ready
    if (AUTH_ONLY.includes(path) || path === ONBOARDING) {
      let back: string | null = null;
      try {
        back = sessionStorage.getItem(RETURN_TO_KEY);
        sessionStorage.removeItem(RETURN_TO_KEY);
      } catch {
        back = null;
      }
      navigate(back && !isPublic(back) ? back : "/", { replace: true });
    }
  }, [status, location.pathname, location.search, navigate]);

  const refreshVenue = useCallback(async () => {
    if (!session) return;
    setVenueLoaded(false);
    await loadVenue();
  }, [session, loadVenue]);

  const signOut = useCallback(async () => {
    // supabase-js clears the persisted session here; the SIGNED_OUT event then
    // drives the guard's redirect to /login.
    await supabase.auth.signOut();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      session: session ?? null,
      user: session?.user ?? null,
      venueId,
      refreshVenue,
      signOut,
    }),
    [status, session, venueId, refreshVenue, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
