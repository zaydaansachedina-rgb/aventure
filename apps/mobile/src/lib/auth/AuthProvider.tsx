/**
 * App-wide auth state, and the route guard that enforces it. Nothing above
 * screen level owned this before: a dead session used to just make every
 * downstream RLS query return zero rows, which screens rendered as an
 * ambiguous empty state indistinguishable from "signed out".
 *
 * Status model:
 *   loading       session not yet read from storage (cold start)
 *   signed_out    no session -> forced to /auth
 *   needs_details session exists but profiles.date_of_birth IS NULL -> forced
 *                 to /your-details. date_of_birth is nullable by design (the
 *                 signup trigger creates the row before age is collected), so
 *                 an account can exist with the 16+ gate never applied. The
 *                 app is 16+ and the audience includes minors: NULL means
 *                 onboarding incomplete, full stop, and no other screen is
 *                 reachable until a birthdate is written.
 *   ready         session + completed details -> auth screens bounce to the
 *                 app
 *
 * A session that dies later (refresh token revoked, account deleted) emits
 * SIGNED_OUT from supabase-js and lands in the signed_out branch, which owns
 * the redirect. Screens never handle that themselves.
 */
import type { Session, User } from "@supabase/supabase-js";
import { useRootNavigationState, useRouter, useSegments } from "expo-router";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Profile } from "../../../../../packages/shared/src/types";
import { fetchOwnProfile } from "@/data/profiles";
import { supabase } from "@/lib/supabase";

export type AuthStatus = "loading" | "signed_out" | "needs_details" | "ready";

type AuthContextValue = {
  status: AuthStatus;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  /** Re-reads the caller's profile row. Screens await this after writing it. */
  refreshProfile: () => Promise<void>;
  /** Ends the session (clears persisted storage) and lets the guard route to /auth. */
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

// Reachable without a session. Everything else bounces to /auth.
const PUBLIC_ROUTES = new Set([
  "/splash",
  "/welcome-panel-1",
  "/welcome-panel-2",
  "/welcome-panel-3",
  "/welcome-panel-4",
  "/auth",
  "/auth-email",
  "/auth-otp",
  "/invite-link-landing-web",
]);

// Only makes sense without a completed session; a ready user landing here is
// sent into the app. (Signed-out funnel screens; splash is transient and
// routes itself, so it is not listed.)
const AUTH_ONLY_ROUTES = new Set([
  "/welcome-panel-1",
  "/welcome-panel-2",
  "/welcome-panel-3",
  "/welcome-panel-4",
  "/auth",
  "/auth-email",
  "/auth-otp",
]);

const DETAILS_ROUTE = "/your-details";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const segments = useSegments();
  const navigationState = useRootNavigationState();

  // session undefined = still reading persisted storage; null = signed out.
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);

  const loadProfile = useCallback(async (userId: string) => {
    try {
      setProfile(await fetchOwnProfile(userId));
    } catch {
      // A failed profile read must not sign the user out or wedge the app on
      // 'loading': treat as an incomplete profile, which routes to the
      // details screen, the one place equipped to surface a write failure.
      setProfile(null);
    } finally {
      setProfileLoaded(true);
    }
  }, []);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setProfile(null);
        setProfileLoaded(true);
        return;
      }
      if (event === "TOKEN_REFRESHED") return; // profile cannot change on a refresh
      setProfileLoaded(false);
      // Defer out of the auth callback: calling back into supabase-js from
      // inside onAuthStateChange can deadlock on the client's internal lock.
      const userId = nextSession.user.id;
      setTimeout(() => {
        void loadProfile(userId);
      }, 0);
    });
    return () => subscription.unsubscribe();
  }, [loadProfile]);

  const status: AuthStatus =
    session === undefined
      ? "loading"
      : session === null
        ? "signed_out"
        : !profileLoaded
          ? "loading"
          : profile === null || profile.dateOfBirth === null
            ? "needs_details"
            : "ready";

  useEffect(() => {
    // Wait until the navigator is mounted, otherwise replace() is dropped.
    if (!navigationState?.key) return;
    if (status === "loading") return;

    const current = `/${segments.join("/")}`;
    if (status === "signed_out" && !PUBLIC_ROUTES.has(current)) {
      router.replace("/auth");
    } else if (status === "needs_details" && current !== DETAILS_ROUTE) {
      router.replace(DETAILS_ROUTE);
    } else if (status === "ready" && AUTH_ONLY_ROUTES.has(current)) {
      router.replace("/");
    }
  }, [status, segments, navigationState?.key, router]);

  const refreshProfile = useCallback(async () => {
    if (!session) return;
    await loadProfile(session.user.id);
  }, [session, loadProfile]);

  const signOut = useCallback(async () => {
    // supabase-js removes the persisted session from storage here (verified
    // against auth-js: signOut -> _removeSession -> storage.removeItem), and
    // the SIGNED_OUT event then drives the guard's redirect to /auth.
    await supabase.auth.signOut();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      session: session ?? null,
      user: session?.user ?? null,
      profile,
      refreshProfile,
      signOut,
    }),
    [status, session, profile, refreshProfile, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
