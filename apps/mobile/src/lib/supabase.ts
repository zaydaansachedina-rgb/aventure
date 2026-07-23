/**
 * Supabase client for the crew app — real project, no mock data underneath.
 *
 * Deliberately minimal: no session-persistence storage adapter (AsyncStorage /
 * SecureStore) yet. Wiring a real signed-in session is the auth-screens task
 * (a separate, larger piece of work), not this one. Until that lands, every
 * query here runs unauthenticated (anon role) — which is the correct, safe
 * default: RLS returns zero rows to anon rather than erroring or leaking.
 *
 * autoRefreshToken stays TRUE even though persistSession is false: they're
 * independent settings, not a pair. persistSession only controls whether a
 * session survives an app restart; autoRefreshToken controls whether an
 * in-memory session's JWT (~1h expiry) renews itself while the app is open.
 * Leaving it off would work fine today (no session exists yet) but would
 * silently break every screen using this client ~1h after the auth-screens
 * task adds real sign-in, with nothing here to explain why. It's a no-op
 * until a session exists, so there's no reason to defer it.
 *
 * react-native-url-polyfill/auto is required for @supabase/supabase-js to
 * work in React Native/Hermes at all (its own current setup docs call this
 * out) — without it, requests fail on URL parsing, not on auth or RLS.
 */
import "react-native-url-polyfill/auto";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    "Missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY — copy apps/mobile/.env.example to .env and fill in the real values."
  );
}

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});
