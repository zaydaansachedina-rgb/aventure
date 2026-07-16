import { createClient } from "@supabase/supabase-js";

// Browser Supabase client for the venue app. Uses the publishable (anon) key —
// safe to ship to the client because Row-Level Security gates every venue table
// on auth.uid() = owner_user_id. Real data only flows after a venue owner signs in.
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !key) {
  throw new Error(
    "Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY. Copy apps/venue/.env.example to .env.local and fill them in.",
  );
}

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true },
});
