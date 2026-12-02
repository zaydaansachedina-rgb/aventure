/**
 * Supabase client for the crew app: real project, no mock data underneath.
 *
 * Sessions are persisted through the hybrid storage adapter in
 * lib/secureStorage.ts (AES ciphertext in AsyncStorage, key in SecureStore),
 * so a sign-in survives app restarts. AsyncStorage alone would be plaintext
 * at rest; SecureStore alone tops out around 2KB per item, under a full
 * session object. See that file for the reasoning.
 *
 * autoRefreshToken stays TRUE: a persisted session's JWT (~1h expiry) renews
 * itself while the app is open. detectSessionInUrl stays FALSE: sign-in is
 * OTP + native SDK flows, not web-redirect OAuth, so there is never an auth
 * token in the URL to pick up.
 *
 * react-native-url-polyfill/auto is required for @supabase/supabase-js to
 * work in React Native/Hermes at all (its own current setup docs call this
 * out): without it, requests fail on URL parsing, not on auth or RLS.
 */
import "react-native-url-polyfill/auto";
import { createClient } from "@supabase/supabase-js";
import { validatePublicEnv } from "@/lib/env";
import { sessionStorage } from "@/lib/secureStorage";

// Must reference process.env.EXPO_PUBLIC_* directly: Expo inlines them by
// static name at build time, so they cannot be read through a variable key.
const { supabaseUrl, supabasePublishableKey } = validatePublicEnv({
  url: process.env.EXPO_PUBLIC_SUPABASE_URL,
  key: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
});

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    storage: sessionStorage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});
