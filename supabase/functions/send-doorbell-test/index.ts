// "Send a test to my doorbell" — the only honest way to prove the address works.
//
// Onboarding used to claim verification without sending anything: a button set a
// boolean, a second button confirmed a message that never existed, and the
// result was stored where settings read it back as proof. This replaces the
// pretend round trip with a real one.
//
// THE DESTINATION IS NEVER TAKEN FROM THE REQUEST BODY.
//
// That is the whole security design. This endpoint is callable by any signed-in
// account, and an endpoint that sends attacker-chosen content to an
// attacker-chosen address, from a domain we have spent DKIM reputation on, is an
// open relay. So: the caller supplies nothing. Their user id comes from the JWT,
// their venue is looked up by that id, and the message goes to that venue's
// stored doorbell_email or nowhere at all.
//
// verify_jwt is left ON (unlike dispatch-pings, which is called by pg_cron with
// a shared secret). Supabase rejects an unauthenticated call before this code
// runs; getUser below re-derives the id rather than trusting a claim in the body.
import { createClient } from "jsr:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const FROM = Deno.env.get("PING_FROM") ?? "Aventure <noreply@send.aventure.world>";

// Long enough that a jammed button cannot be used to mail-bomb the front desk,
// short enough that an owner fixing a typo is not locked out of retrying.
const COOLDOWN_SECONDS = 60;

// CORS, which this function needs and dispatch-pings does not.
//
// dispatch-pings is called by pg_cron, server to server, where no preflight
// exists. This one is called from the browser at aventure-venue.vercel.app
// against supabase.co, which is cross-origin, and supabase-js sends an
// Authorization header -- a non-simple header, so Chrome sends an OPTIONS
// preflight first. Without these the preflight fell through to the method check
// below and got a 405 with no CORS headers, the browser refused the request, and
// supabase-js surfaced it as a fetch error with no body. On screen that was "The
// message could not be sent", the generic branch, which is exactly the wrong
// story: nothing was wrong with the mail, the request never left the page.
//
// Allow-Origin * is safe here specifically because authorisation is a bearer
// token in a header, never a cookie. There are no ambient credentials for a
// hostile origin to ride on: without a valid JWT it gets a 401, and with one it
// is already the owner. Do not add Allow-Credentials.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS },
  });

function emailBody(venueName: string): string {
  // Golden Hour, inline styles only: mail clients strip <style> blocks and
  // almost none of them load remote fonts. Ink on orange, never white.
  return `<div style="margin:0;padding:32px 16px;background:#FBF6EE;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
  <div style="max-width:480px;margin:0 auto;background:#FFFFFF;border:1px solid #ECE4D8;border-radius:12px;padding:32px;">
    <div style="font-size:20px;font-weight:700;color:#2A2521;">Aventure</div>
    <h1 style="font-size:22px;font-weight:700;color:#2A2521;margin:24px 0 8px;">Your doorbell works</h1>
    <p style="font-size:15px;line-height:1.5;color:#7A6E68;margin:0 0 20px;">${venueName}</p>
    <p style="font-size:15px;line-height:1.6;color:#2A2521;margin:0;">
      This is a test. Nobody is trying to book you right now.
    </p>
    <p style="font-size:15px;line-height:1.6;color:#2A2521;margin:16px 0 0;">
      A real booking request looks like this one, with the date, the party size
      and what you would be paid, plus a button to accept or decline. You get a
      set window to answer before it moves to another venue. No login needed, the
      link works on any phone.
    </p>
    <p style="font-size:13px;line-height:1.5;color:#7A6E68;margin:24px 0 0;border-top:1px solid #ECE4D8;padding-top:18px;">
      If this landed somewhere nobody watches during opening hours, change the
      doorbell address in Settings. A missed request goes to the next venue.
    </p>
  </div>
</div>`;
}

Deno.serve(async (req) => {
  // Before the method check, not after: the preflight IS an OPTIONS request, so
  // a method guard placed first rejects the very handshake that permits the POST.
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });

  if (req.method !== "POST") return json({ error: "method-not-allowed" }, 405);

  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) return json({ error: "unauthorized" }, 401);

  // Identity comes from the token, never from the body.
  const asUser = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userErr } = await asUser.auth.getUser();
  const user = userData?.user;
  if (userErr || !user) return json({ error: "unauthorized" }, 401);

  const db = createClient(SUPABASE_URL, SERVICE_ROLE, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: venue, error: venueErr } = await db
    .from("venues")
    .select("id, name, doorbell_email, doorbell_test_sent_at")
    .eq("owner_user_id", user.id)
    .maybeSingle();

  if (venueErr) return json({ error: "lookup-failed", detail: venueErr.message }, 500);
  if (!venue) return json({ error: "no-venue" }, 404);

  // An empty doorbell_email is not an empty state. doorbell_recipient() falls
  // back to the owner's login, so a test would "work" while proving nothing
  // about the address the venue thinks it configured. Refuse instead.
  if (!venue.doorbell_email) {
    return json({ error: "no-doorbell-email" }, 400);
  }

  if (venue.doorbell_test_sent_at) {
    const elapsed = (Date.now() - new Date(venue.doorbell_test_sent_at).getTime()) / 1000;
    if (elapsed < COOLDOWN_SECONDS) {
      return json({ error: "too-soon", retry_after: Math.ceil(COOLDOWN_SECONDS - elapsed) }, 429);
    }
  }

  if (!RESEND_API_KEY) return json({ error: "no-resend-key" }, 500);

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: FROM,
      to: [venue.doorbell_email],
      subject: "Test: your Aventure doorbell",
      html: emailBody(venue.name),
    }),
  });

  if (!res.ok) {
    // Reported, not swallowed, and the timestamp is NOT stamped: a failed send
    // must not start a cooldown, or one provider hiccup locks the owner out of
    // retrying for a minute with no idea why.
    const detail = (await res.text()).slice(0, 200);
    return json({ error: `resend-${res.status}`, detail }, 502);
  }

  // Stamped only after Resend accepted it. Records an attempt, not a delivery:
  // doorbell_verified is untouched here on purpose.
  const { error: stampErr } = await db
    .from("venues")
    .update({ doorbell_test_sent_at: new Date().toISOString() })
    .eq("id", venue.id);

  return json({
    ok: true,
    to: venue.doorbell_email,
    ...(stampErr ? { warning: `not-stamped: ${stampErr.message}` } : {}),
  });
});
