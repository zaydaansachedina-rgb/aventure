/**
 * Supabase client for the venue web app.
 *
 * Deliberately NOT a copy of apps/mobile/src/lib/supabase.ts. Two settings
 * differ, and both matter:
 *
 * - `detectSessionInUrl: true`. Mobile sets this false because its sign-in is
 *   native OTP, so there is never an auth token in the URL. On the web there
 *   is: a password-reset or magic link arrives as a URL fragment
 *   (`#access_token=...&type=recovery`) and supabase-js only consumes it when
 *   this is true. Copying the mobile value verbatim makes recovery links fail
 *   silently, with no error and no session.
 * - `flowType: 'pkce'`, the correct exchange for a browser client.
 *
 * Session storage is the browser default (localStorage). That is standard for
 * supabase-js on the web and acceptable here, but it does put a refresh token
 * within reach of any XSS, so the venue app must stay free of
 * dangerouslySetInnerHTML. Crew-controlled strings (booking notes, roster
 * display names, crew leader name) are rendered as React children and escaped;
 * keep it that way.
 */
import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !publishableKey) {
  throw new Error(
    "Missing VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY: copy apps/venue/.env.example to .env.local and fill in the real values.",
  );
}

export const supabase = createClient(url, publishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: "pkce",
  },
});
