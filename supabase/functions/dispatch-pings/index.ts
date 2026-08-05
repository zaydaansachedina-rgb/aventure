// The last inch of the doorbell: take what the matcher decided and actually
// deliver it.
//
// Everything upstream is in Postgres and tested there. This function does three
// things in order and nothing clever:
//
//   1. expire_due_pings   let stale pings die so ladders can advance
//   2. match_crew_request fan out any request that has no ladder yet
//   3. ping_next_venue    turn the top live rung into a booking, then email it
//
// Email rather than SMS because buying a phone number requires a government ID
// this project is not handing over. Resend is already verified on
// send.aventure.world and already sending auth mail. The day SMS becomes
// possible, the change is the sendPing function below and nothing else.
//
// Invoked on a schedule. verify_jwt is off because pg_cron calls this with a
// shared secret rather than a user JWT; the secret check below IS the auth, and
// the function refuses to run without it.
import { createClient } from "jsr:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const CRON_SECRET = Deno.env.get("CRON_SECRET");
const APP_URL = Deno.env.get("APP_URL") ?? "https://aventure-venue.vercel.app";
const FROM = Deno.env.get("PING_FROM") ?? "Aventure <noreply@send.aventure.world>";

type Ping = {
  booking_id: string;
  token: string;
  venue_id: string;
  venue_name: string;
  recipient: string | null;
  party_size: number;
  starts_at: string;
  expires_at: string | null;
  amount_cents: number;
};

const money = (cents: number) =>
  (cents / 100).toLocaleString("en-CA", { style: "currency", currency: "CAD" });

// venue_name is the only free-text field that reaches this template, and a venue
// owner types it. Today the mail goes to that same venue's own doorbell address,
// so an injected tag would only reach the person who wrote it. That is an
// accident of the current recipient, not a property of the template, and this is
// the obvious template to copy the first time a crew gets emailed.
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

// Compares in time proportional to the longer input rather than to the shared
// prefix. A `!==` on a secret leaks its length and, over enough samples, its
// bytes. Network jitter makes that a hard attack over HTTP, not an impossible
// one, and the constant-time version is four lines.
function secretMatches(given: string | null, expected: string): boolean {
  if (given === null) return false;
  const a = new TextEncoder().encode(given);
  const b = new TextEncoder().encode(expected);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return diff === 0;
}

function emailBody(p: Ping, link: string): string {
  // Golden Hour, inline styles only. Mail clients strip <style> blocks and
  // almost none of them load remote fonts.
  const when = new Date(p.starts_at).toLocaleString("en-CA", {
    weekday: "long", month: "long", day: "numeric",
    hour: "numeric", minute: "2-digit", timeZone: "America/Toronto",
  });
  const deadline = p.expires_at
    ? new Date(p.expires_at).toLocaleString("en-CA", {
        hour: "numeric", minute: "2-digit", timeZone: "America/Toronto",
      })
    : null;

  return `<div style="margin:0;padding:32px 16px;background:#FBF6EE;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
  <div style="max-width:480px;margin:0 auto;background:#FFFFFF;border:1px solid #ECE4D8;border-radius:12px;padding:32px;">
    <div style="font-size:20px;font-weight:700;color:#2A2521;">Aventure</div>
    <h1 style="font-size:22px;font-weight:700;color:#2A2521;margin:24px 0 8px;">A crew wants to book you</h1>
    <p style="font-size:15px;line-height:1.5;color:#7A6E68;margin:0 0 20px;">${esc(p.venue_name)}</p>

    <table style="width:100%;border-collapse:collapse;font-size:15px;color:#2A2521;">
      <tr><td style="padding:6px 0;color:#7A6E68;">When</td><td style="padding:6px 0;text-align:right;font-weight:600;">${when}</td></tr>
      <tr><td style="padding:6px 0;color:#7A6E68;">Party</td><td style="padding:6px 0;text-align:right;font-weight:600;">${p.party_size} people</td></tr>
      <tr><td style="padding:6px 0;color:#7A6E68;">Total</td><td style="padding:6px 0;text-align:right;font-weight:600;">${money(p.amount_cents)}</td></tr>
    </table>

    <a href="${link}" style="display:inline-block;margin-top:24px;background:#E2693E;color:#2A2521;font-size:16px;font-weight:600;text-decoration:none;padding:14px 26px;border-radius:8px;">Answer this request</a>

    <p style="font-size:13px;line-height:1.5;color:#7A6E68;margin:24px 0 0;border-top:1px solid #ECE4D8;padding-top:18px;">
      ${deadline ? `Please answer by ${deadline}. ` : ""}If we do not hear back we will offer it to another venue, and you keep your spot for the next one.
      No login needed, the link works on any phone.
    </p>
  </div>
</div>`;
}

async function sendPing(p: Ping, link: string): Promise<string> {
  if (!p.recipient) return "no-recipient";
  if (!RESEND_API_KEY) return "no-resend-key";

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: FROM,
      to: [p.recipient],
      subject: `Booking request: ${p.party_size} people, ${new Date(p.starts_at).toLocaleDateString("en-CA", { weekday: "short", month: "short", day: "numeric", timeZone: "America/Toronto" })}`,
      html: emailBody(p, link),
    }),
  });

  if (!res.ok) return `resend-${res.status}: ${(await res.text()).slice(0, 200)}`;
  return "sent";
}

Deno.serve(async (req) => {
  // A scheduled function is still an HTTP endpoint. Without this, anyone who
  // learns the URL can drive the matcher and mail every venue in the GTA.
  // Fails CLOSED: no secret configured means nothing runs, rather than an
  // unauthenticated endpoint that drives the matcher for anyone who finds it.
  if (!CRON_SECRET || !secretMatches(req.headers.get("x-cron-secret"), CRON_SECRET)) {
    return new Response(JSON.stringify({ error: "forbidden" }), {
      status: 403,
      headers: { "Content-Type": "application/json" },
    });
  }

  const db = createClient(SUPABASE_URL, SERVICE_ROLE, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const report: Record<string, unknown> = {};

  // 1. Stale pings first, so a request whose venue went quiet is eligible to
  //    advance within this same run rather than waiting for the next one.
  const { data: expired, error: expireErr } = await db.rpc("expire_due_pings");
  if (expireErr) {
    return new Response(JSON.stringify({ step: "expire", error: expireErr.message }), {
      status: 500, headers: { "Content-Type": "application/json" },
    });
  }
  report.expired = expired ?? 0;

  // 2. Requests still looking for a venue, oldest first. Anything in the past is
  //    skipped: a quest whose start time has gone is not a booking anyone wants.
  const { data: open, error: openErr } = await db
    .from("crew_requests")
    .select("id")
    .eq("status", "matching")
    .gt("starts_at", new Date().toISOString())
    .order("created_at", { ascending: true })
    .limit(50);
  if (openErr) {
    return new Response(JSON.stringify({ step: "load", error: openErr.message }), {
      status: 500, headers: { "Content-Type": "application/json" },
    });
  }

  const results: unknown[] = [];
  for (const request of open ?? []) {
    // Idempotent: match_crew_request skips venues already on this ladder, so a
    // re-run adds nothing. It returns >0 only when a genuinely new venue has
    // become eligible since last time.
    const { data: added, error: matchErr } = await db.rpc("match_crew_request", {
      p_crew_request_id: request.id,
    });
    if (matchErr) {
      results.push({ request: request.id, error: `match: ${matchErr.message}` });
      continue;
    }

    // ping_next_venue returns nothing when a ping is already live, when the
    // ladder is exhausted, or when the next rung is not due yet (quiet hours).
    // All three are ordinary, not failures.
    const { data: pings, error: pingErr } = await db.rpc("ping_next_venue", {
      p_crew_request_id: request.id,
    });
    if (pingErr) {
      results.push({ request: request.id, error: `ping: ${pingErr.message}` });
      continue;
    }

    const ping = (pings as Ping[] | null)?.[0];
    if (!ping) {
      results.push({ request: request.id, matched: added ?? 0, ping: "none-due" });
      continue;
    }

    const link = `${APP_URL}/requests/${ping.booking_id}?t=${encodeURIComponent(ping.token)}`;
    const outcome = await sendPing(ping, link);

    // A failed send must UNDO the ping, not just report it.
    //
    // The booking is created before the email is attempted, so a Resend outage
    // used to leave a pending booking holding that venue's rung until it expired
    // -- and the ladder then walked past a venue that was never contacted. The
    // outage did not delay bookings, it silently consumed every venue on every
    // ladder. rollback_ping deletes the booking and returns the rung to
    // 'offered' so the same venue is tried again next tick.
    let rolledBack = false;
    if (outcome !== "sent") {
      const { data, error: rbErr } = await db.rpc("rollback_ping", {
        p_booking_id: ping.booking_id,
      });
      // A false return means the venue answered between the failed send and
      // now, which happens when the mail actually went out and Resend merely
      // reported badly. Leaving their answer alone is correct.
      rolledBack = data === true && !rbErr;
    }

    // The recipient address is deliberately NOT reported. pg_net persists every
    // response body it receives into net._http_response, so echoing it here
    // would accumulate venue contact addresses in a table that exists to hold
    // HTTP debugging output. venue and booking are enough to trace a delivery,
    // and doorbell_recipient() resolves the address again on demand.
    results.push({
      request: request.id,
      matched: added ?? 0,
      venue: ping.venue_name,
      booking: ping.booking_id,
      delivery: outcome,
      ...(outcome !== "sent" ? { rolled_back: rolledBack } : {}),
    });
  }

  report.requests = results;
  return new Response(JSON.stringify(report, null, 2), {
    headers: { "Content-Type": "application/json" },
  });
});
