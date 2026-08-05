// PGlite verification of the tokenized doorbell
// (20260731020000_doorbell_token.sql).
//
// This is the path a venue actually uses: an SMS link, no session, a short
// window. The failure modes that matter are not "does accept work" but:
//
//   1. Does a bad or absent token get nothing?
//   2. Is the second accept a no-op, or does it mutate again? (Two people on a
//      shared front-desk phone, or one person double-tapping.)
//   3. Does an expired window actually block the write, or only grey out a
//      button in the browser? The client countdown runs on the client clock;
//      a slow clock must not be able to accept past the deadline.
//   4. Can anon read the token hash back out and forge links?
//   5. Does the read path leak crew identifiers to a bearer token?
//
// Every assertion checks the ROW STATE afterwards, not just the return value:
// a function that reports 'expired' while still flipping the status would pass
// a return-value-only test and lose a booking in production.
//
// Run from the repo root: bun run test:db
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const migrationsDir = fileURLToPath(new URL("../migrations/", import.meta.url));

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

const db = new PGlite({ extensions: { pgcrypto } });

await db.exec(`
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text);
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create function auth.uid() returns uuid language sql stable
  as $$ select nullif(current_setting('app.test_uid', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated, service_role;
`);

// pglite:skip marks migrations that need server extensions this in-process
// Postgres does not ship (pg_cron, pg_net). They carry no schema or behaviour a
// test could assert; applying them just aborts the run on "extension not
// available", which is how the whole suite broke once already.
const files = readdirSync(migrationsDir)
  .filter((f) => f.endsWith(".sql"))
  .filter((f) => !readFileSync(join(migrationsDir, f), "utf8").startsWith("-- pglite:skip"))
  .sort();
for (const f of files) await db.exec(readFileSync(join(migrationsDir, f), "utf8"));
console.log(`applied ${files.length} migrations`);

// Supabase's ambient PostgREST grants, then replay the hardening migrations
// that deliberately narrow them. See venue-rls.test.mjs for why this matters.
await db.exec(`grant all on all tables in schema public to anon, authenticated;`);
// Replays the privilege STATEMENTS rather than the files that contain them.
// See venue-onboarding.test.mjs for why whole-file replay was wrong twice over.
function privilegeStatements(sql) {
  return sql
    .replace(/--[^\n]*/g, "")
    .split(";")
    .map((s) => s.trim())
    .filter(
      (s) =>
        /^(grant|revoke)\b/i.test(s) &&
        /\bon\s+public\.(bookings|venues|stripe_accounts)\b/i.test(s),
    );
}

for (const f of files) {
  for (const stmt of privilegeStatements(readFileSync(join(migrationsDir, f), "utf8"))) {
    await db.exec(`${stmt};`);
  }
}

// --- Fixture ------------------------------------------------------------------
const OWNER = "aaaaaaaa-0000-4000-8000-000000000001";
const VENUE = "aaaaaaaa-0000-4000-8000-00000000000a";
const OFFERING = "aaaaaaaa-0000-4000-8000-00000000000f";

await db.query(`insert into auth.users (id, email) values ($1,$2)`, [OWNER, "owner@test.invalid"]);
await db.query(
  `insert into public.venues (id, owner_user_id, name, venue_type, contact_name, doorbell_phone, timezone)
   values ($1,$2,'The Vault','escape_room','Dana','+14165550148','America/Toronto')`,
  [VENUE, OWNER],
);
await db.query(
  `insert into public.offerings (id, venue_id, name, capacity, duration_minutes)
   values ($1,$2,'The Lost Vault',6,60)`,
  [OFFERING, VENUE],
);
await db.query(
  `insert into public.availability_hours (venue_id, day_of_week, opens_at, closes_at)
   select $1, d, time '00:00', time '23:59' from generate_series(0,6) d`,
  [VENUE],
);

let seq = 0;
async function newBooking({ hoursOut = 72, status = "pending" } = {}) {
  seq += 1;
  const id = `dddddddd-0000-4000-8000-${String(seq).padStart(12, "0")}`;
  await db.query(
    `insert into public.bookings
       (id, venue_id, offering_id, status, starts_at, ends_at, party_size,
        crew_leader_name, amount_cents, commission_cents, payout_amount_cents, crew_id)
     values ($1,$2,$3,$4::public.booking_status,
             now() + ($5 || ' hours')::interval,
             now() + ($5 || ' hours')::interval + interval '1 hour',
             4,'Marcus T.',9000,450,8550,null)`,
    [id, VENUE, OFFERING, status, String(hoursOut)],
  );
  await db.query(
    `insert into public.booking_notes (booking_id, type, body)
     values ($1,'accessibility','One guest uses a wheelchair, so step-free entry is needed.')`,
    [id],
  );
  const { rows } = await db.query(`select public.mint_doorbell_token($1) as token`, [id]);
  return { id, token: rows[0].token };
}

// Role bookkeeping. The assertions below run as anon (that is the doorbell's
// real caller), but anon deliberately cannot SELECT bookings -- the Step 1
// hardening migration revoked it. So inspecting row state has to drop to the
// owner role and come back, rather than the test quietly granting itself
// access it is meant to be proving anon does not have.
let currentRole = null; // null = table owner / superuser
async function asRole(role) {
  currentRole = role;
  await db.exec(role ? `set role ${role}` : `reset role`);
}

async function statusOf(id) {
  const prev = currentRole;
  await asRole(null);
  const { rows } = await db.query(
    `select status, confirmation_reference, responded_at from public.bookings where id = $1`,
    [id],
  );
  await asRole(prev);
  return rows[0];
}

// --- Minting -------------------------------------------------------------------
const a = await newBooking();
check("mint returns a token", typeof a.token === "string" && a.token.length === 48);

const { rows: hashRow } = await db.query(
  `select doorbell_token_hash from public.bookings where id = $1`,
  [a.id],
);
check("plaintext token is not stored", hashRow[0].doorbell_token_hash !== a.token);
check("hash is stored", /^[0-9a-f]{64}$/.test(hashRow[0].doorbell_token_hash));

const b = await newBooking();
check("tokens differ per booking", a.token !== b.token);

// --- Acting as anon, exactly like the SMS link ---------------------------------
await asRole("anon");
await db.query(`select set_config('app.test_uid', '', false)`);

// --- 4. anon cannot read the hash back out ------------------------------------
let hashReadable = true;
try {
  await db.query(`select doorbell_token_hash from public.bookings where id = $1`, [a.id]);
} catch (e) {
  hashReadable = e?.code !== "42501";
}
check("anon cannot read doorbell_token_hash", !hashReadable);

// --- 1. Bad token gets nothing -------------------------------------------------
const { rows: badRead } = await db.query(
  `select * from public.get_booking_by_token($1, $2)`,
  [a.id, "not-the-token"],
);
check("get_booking_by_token with a wrong token returns nothing", badRead.length === 0);

const { rows: badResp } = await db.query(
  `select * from public.respond_to_booking($1, $2, 'accept')`,
  [a.id, "not-the-token"],
);
check("respond with a wrong token returns not_found", badResp[0]?.outcome === "not_found");
check("...and does not mutate the booking", (await statusOf(a.id)).status === "pending");

// Right token, wrong booking id: both must match.
const { rows: mismatched } = await db.query(
  `select * from public.get_booking_by_token($1, $2)`,
  [b.id, a.token],
);
check("a valid token for a different booking returns nothing", mismatched.length === 0);

// --- 5. Read path shape + no crew identifiers ---------------------------------
const { rows: read } = await db.query(`select * from public.get_booking_by_token($1, $2)`, [a.id, a.token]);
check("get_booking_by_token returns the request", read.length === 1);
check("offering name is joined in", read[0]?.offering_name === "The Lost Vault");
check("venue timezone is returned for local rendering", read[0]?.venue_timezone === "America/Toronto");
check("notes are returned", Array.isArray(read[0]?.notes) && read[0].notes.length === 1);
check(
  "no crew identifiers in the payload",
  !("crew_id" in read[0]) &&
    !("crew_leader_user_id" in read[0]) &&
    !("payment_intent_id" in read[0]) &&
    !("commission_cents" in read[0]),
  Object.keys(read[0] ?? {}).join(","),
);

// --- Accept --------------------------------------------------------------------
const { rows: accepted } = await db.query(
  `select * from public.respond_to_booking($1, $2, 'accept')`,
  [a.id, a.token],
);
check("accept returns accepted", accepted[0]?.outcome === "accepted");
check("accept mints a confirmation reference", /^AVN-[0-9A-F]{6}$/.test(accepted[0]?.confirmation_reference ?? ""));

const afterAccept = await statusOf(a.id);
check("row is confirmed", afterAccept.status === "confirmed");
check("responded_at is set", afterAccept.responded_at !== null);
check("reference persisted matches the one returned", afterAccept.confirmation_reference === accepted[0].confirmation_reference);

// --- 2. Second accept is a no-op ----------------------------------------------
const { rows: again } = await db.query(
  `select * from public.respond_to_booking($1, $2, 'accept')`,
  [a.id, a.token],
);
check("second accept returns already_answered", again[0]?.outcome === "already_answered");
check(
  "already_answered hands back the existing reference",
  again[0]?.confirmation_reference === accepted[0].confirmation_reference,
);
const afterSecond = await statusOf(a.id);
check(
  "second accept did not re-mint the reference",
  afterSecond.confirmation_reference === accepted[0].confirmation_reference,
);
check("second accept did not move responded_at", String(afterSecond.responded_at) === String(afterAccept.responded_at));

// --- Decline -------------------------------------------------------------------
const { rows: declined } = await db.query(
  `select * from public.respond_to_booking($1, $2, 'decline')`,
  [b.id, b.token],
);
check("decline returns declined", declined[0]?.outcome === "declined");
check("declined row has no confirmation reference", (await statusOf(b.id)).confirmation_reference === null);
check("declined row status is declined", (await statusOf(b.id)).status === "declined");

// --- 3. Expiry is enforced server-side ----------------------------------------
await asRole(null);
const c = await newBooking();
// Force the window shut behind the client's back, which is exactly what a slow
// client clock or the expiry sweeper produces.
await db.query(`update public.bookings set request_expires_at = now() - interval '1 minute' where id = $1`, [c.id]);
await asRole("anon");

const { rows: expired } = await db.query(
  `select * from public.respond_to_booking($1, $2, 'accept')`,
  [c.id, c.token],
);
check("accept past request_expires_at returns expired", expired[0]?.outcome === "expired");
const afterExpired = await statusOf(c.id);
check("expired response left the row pending", afterExpired.status === "pending");
check("expired response did not mint a reference", afterExpired.confirmation_reference === null);

// --- Unknown action ------------------------------------------------------------
let rejectedAction = false;
try {
  await db.query(`select * from public.respond_to_booking($1, $2, 'maybe')`, [c.id, c.token]);
} catch (e) {
  rejectedAction = e?.code === "22023";
}
check("an unknown action is rejected", rejectedAction);

// --- anon cannot mint ----------------------------------------------------------
let mintBlocked = false;
try {
  await db.query(`select public.mint_doorbell_token($1)`, [c.id]);
} catch (e) {
  mintBlocked = e?.code === "42501";
}
check("anon cannot mint a doorbell token", mintBlocked);

await asRole(null);

// --- Function hardening ---------------------------------------------------------
const { rows: fns } = await db.query(`
  select p.proname, p.prosecdef, p.proconfig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.proname in ('mint_doorbell_token','get_booking_by_token','respond_to_booking')
   order by p.proname
`);
check("all three functions exist", fns.length === 3);
check("all are security definer", fns.every((f) => f.prosecdef === true));
check(
  "all pin search_path",
  fns.every((f) => (f.proconfig ?? []).some((c) => c.startsWith("search_path="))),
  JSON.stringify(fns.map((f) => f.proconfig)),
);

// --- 9. The read window ---------------------------------------------------------
// get_booking_by_token used to filter on id + token hash and nothing else, so a
// doorbell link kept rendering a crew's accessibility and dietary notes forever
// from whatever inbox it landed in. Two windows now close, at different times.
await asRole(null);

const ended = await newBooking({ hoursOut: -2, status: "confirmed" });      // session finished
const recent = await newBooking({ hoursOut: -24 * 29, status: "confirmed" }); // 29 days ago
const ancient = await newBooking({ hoursOut: -24 * 31, status: "confirmed" }); // 31 days ago
const stale = await newBooking({ hoursOut: -24 * 40 });                      // never answered

await asRole("anon");
await db.query(`select set_config('app.test_uid', '', false)`);

const readBy = async (b) =>
  (await db.query(`select * from public.get_booking_by_token($1,$2)`, [b.id, b.token])).rows;

const afterSession = await readBy(ended);
check("a finished booking still resolves for its confirmation reference", afterSession.length === 1);
check(
  "...but its notes are gone once the session has ended",
  Array.isArray(afterSession[0]?.notes) && afterSession[0].notes.length === 0,
  JSON.stringify(afterSession[0]?.notes),
);

check("29 days after the session the row still resolves", (await readBy(recent)).length === 1);
check("31 days after the session the link goes dark", (await readBy(ancient)).length === 0);
check(
  "a pending booking nobody ever answered also goes dark",
  (await readBy(stale)).length === 0,
);

// The window must not be keyed on request_expires_at. That is a minutes-long
// response deadline, so a booking accepted today for a session weeks out has one
// already in the past; bounding on it would blank the link before the session.
await asRole(null);
const future = await newBooking({ hoursOut: 24 * 35, status: "confirmed" });
await db.query(
  `update public.bookings set request_expires_at = now() - interval '20 days' where id = $1`,
  [future.id],
);
await asRole("anon");
await db.query(`select set_config('app.test_uid', '', false)`);
const far = await readBy(future);
check(
  "a far-future booking whose response deadline long passed still reads",
  far.length === 1,
  `rows=${far.length}`,
);
check(
  "...and still carries its notes, because the session has not happened",
  far[0]?.notes?.length === 1,
);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
