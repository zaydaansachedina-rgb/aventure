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
// Supabase renamed the browser-safe key from "anon" to "publishable", and both
// names are in circulation: .env.local files predating the rename still say
// ANON_KEY. Accepting either avoids the worst possible failure here, which is
// not a helpful error but a BLANK PAGE: this module throws during import, so
// React never mounts and there is no error boundary to catch it.
const publishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !publishableKey) {
  // Logged as well as thrown, because the throw is invisible in a browser: the
  // page renders white and devtools is the only place the reason appears.
  const missing = [
    !url && "VITE_SUPABASE_URL",
    !publishableKey && "VITE_SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_ANON_KEY)",
  ]
    .filter(Boolean)
    .join(" and ");
  const message = `Missing ${missing}. Copy apps/venue/.env.example to .env.local and fill in the real values, then restart the dev server (Vite reads env at startup).`;
  console.error(`[aventure/venue] ${message}`);
  throw new Error(message);
}

export const supabase = createClient(url, publishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: "pkce",
  },
});
