// Item 10 of the auth plan: RLS re-verification under REAL auth sessions,
// replacing the earlier SET LOCAL ROLE simulation with real JWTs.
//
// Creates three real email accounts through the GoTrue admin API (real
// identities, not the seed.sql raw-insert pattern), signs each in through
// the exact client path the app uses (generateLink -> email_otp ->
// verifyOtp), joins two of them to the seeded crew through the client
// (exercising crew_members_insert), and proves:
//
//   1. the signup trigger created a profiles row for each (migration live)
//   2. A and B see each other's profile via profiles_select_crewmates
//   3. C, outside the crew, sees neither (crew query empty, direct profile
//      probe empty)
//   4. the profiles_age_16_plus check rejects an under-16 birthdate with
//      23514 on a real write, and accepts a valid one
//
// Every test account is deleted with auth.admin.deleteUser afterward (which
// cascades profiles -> crew_members), pass or fail. Runs against the only
// project (fekzpwzyheonjvzlhdoz); the skipped native-SDK force-kill cases
// need Apple and Google and are out of this script's scope.
//
// Requires SUPABASE_SERVICE_ROLE_KEY in apps/mobile/.env (gitignored),
// alongside the existing EXPO_PUBLIC_SUPABASE_URL /
// EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Never prints credential values.
//
// Usage (from apps/mobile):
//   node --env-file=.env scripts/verify-auth-rls.mjs
import { createClient } from "@supabase/supabase-js";

const URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const ANON = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!URL || !ANON || !SERVICE) {
  console.error("missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY / SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

// The seeded "Weekend Warriors" crew (supabase/seed.sql), the one real crew
// id the app already queries. crew_members_insert lets any authenticated
// user self-join as 'member', which is the client path under test.
const CREW_ID = "00000000-0000-0000-0000-0000000000e1";

const admin = createClient(URL, SERVICE, {
  auth: { persistSession: false, autoRefreshToken: false },
});

let passed = 0;
let failed = 0;
function check(name, cond, detail = "") {
  if (cond) {
    passed++;
    console.log(`  ok   ${name}`);
  } else {
    failed++;
    console.error(`  FAIL ${name}${detail ? ` -- ${detail}` : ""}`);
  }
}

const stamp = Date.now();
const USERS = [
  { key: "A", email: `kimi-auth-probe-${stamp}-a@aventure-test.invalid`, firstName: "Probe Alpha" },
  { key: "B", email: `kimi-auth-probe-${stamp}-b@aventure-test.invalid`, firstName: "Probe Beta" },
  { key: "C", email: `kimi-auth-probe-${stamp}-c@aventure-test.invalid`, firstName: "Probe Gamma" },
];

const ids = {};
const clients = {};

async function cleanup() {
  for (const u of USERS) {
    if (!ids[u.key]) continue;
    const { error } = await admin.auth.admin.deleteUser(ids[u.key]);
    console.log(`cleanup ${u.key}: ${error ? `FAILED (${error.message})` : "deleted"}`);
    if (error) failed++;
  }
}

try {
  // --- Create real accounts and sign each in via the app's OTP path --------
  for (const u of USERS) {
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email: u.email,
      email_confirm: true,
    });
    check(`createUser ${u.key}`, !createErr && !!created.user, createErr?.message);
    if (createErr) continue;
    ids[u.key] = created.user.id;

    const { data: link, error: linkErr } = await admin.auth.admin.generateLink({
      type: "magiclink",
      email: u.email,
    });
    check(`generateLink ${u.key}`, !linkErr && !!link?.properties?.email_otp, linkErr?.message);
    if (linkErr) continue;

    const client = createClient(URL, ANON, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: verified, error: verifyErr } = await client.auth.verifyOtp({
      email: u.email,
      token: link.properties.email_otp,
      type: "email",
    });
    check(`verifyOtp ${u.key} (real session)`, !verifyErr && !!verified.session, verifyErr?.message);
    clients[u.key] = client;
  }

  // --- 1. Signup trigger created profiles rows on the live project ---------
  for (const u of USERS) {
    if (!ids[u.key]) continue;
    const { data, error } = await admin.from("profiles").select("id, date_of_birth").eq("id", ids[u.key]);
    check(
      `trigger: profiles row exists for ${u.key}, dob null`,
      !error && data?.length === 1 && data[0].date_of_birth === null,
      error?.message ?? JSON.stringify(data),
    );
  }

  // Each user sets their own display name through profiles_update_self.
  for (const u of USERS) {
    if (!clients[u.key]) continue;
    const { error } = await clients[u.key].from("profiles").update({ first_name: u.firstName }).eq("id", ids[u.key]);
    check(`profiles_update_self ${u.key} sets first name`, !error, error?.message);
  }

  // --- 2. A and B join the seeded crew through the client path --------------
  for (const key of ["A", "B"]) {
    if (!clients[key]) continue;
    const { error } = await clients[key].from("crew_members").insert({
      crew_id: CREW_ID,
      member_id: ids[key],
      role: "member",
    });
    check(`crew_members_insert ${key} self-joins crew`, !error, error?.message);
  }

  const crewQuery = (client) =>
    client
      .from("crew_members")
      .select("id, role, joined_at, profiles!inner ( id, first_name, last_initial, avatar_url )")
      .eq("crew_id", CREW_ID);

  // --- 3. Crewmates see each other; the outsider sees neither ---------------
  if (clients.A && clients.B) {
    const { data: aView, error: aErr } = await crewQuery(clients.A);
    const bInA = (aView ?? []).find((r) => r.profiles?.id === ids.B);
    check(
      "A sees B via profiles_select_crewmates",
      !aErr && bInA?.profiles?.first_name === "Probe Beta",
      aErr?.message ?? JSON.stringify(bInA),
    );

    const { data: bView, error: bErr } = await crewQuery(clients.B);
    const aInB = (bView ?? []).find((r) => r.profiles?.id === ids.A);
    check(
      "B sees A via profiles_select_crewmates",
      !bErr && aInB?.profiles?.first_name === "Probe Alpha",
      bErr?.message ?? JSON.stringify(aInB),
    );
  }

  if (clients.C) {
    const { data: cView, error: cErr } = await crewQuery(clients.C);
    check("C (outside crew) sees zero crew rows", !cErr && (cView ?? []).length === 0, cErr?.message);

    const { data: cProbeA } = await clients.C.from("profiles").select("id").eq("id", ids.A);
    const { data: cProbeB } = await clients.C.from("profiles").select("id").eq("id", ids.B);
    check(
      "C cannot read A's or B's profile directly",
      (cProbeA ?? []).length === 0 && (cProbeB ?? []).length === 0,
    );
  }

  // --- 4. Age gate on a real write -------------------------------------------
  if (clients.A) {
    const under16 = new Date();
    under16.setFullYear(under16.getFullYear() - 10);
    const { error: youngErr } = await clients.A
      .from("profiles")
      .update({ date_of_birth: under16.toISOString().slice(0, 10) })
      .eq("id", ids.A);
    check("under-16 birthdate rejected with 23514", youngErr?.code === "23514", youngErr?.code ?? "no error");

    const valid = new Date();
    valid.setFullYear(valid.getFullYear() - 20);
    const { error: okErr } = await clients.A
      .from("profiles")
      .update({ date_of_birth: valid.toISOString().slice(0, 10) })
      .eq("id", ids.A);
    check("20-year-old birthdate accepted", !okErr, okErr?.message);
  }
} finally {
  await cleanup();
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
