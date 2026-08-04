// PGlite verification of the venue-side RLS write surface.
//
// Why this exists: `apps/venue` currently has no Supabase client, so its RLS
// policies have never been exercised by a real authenticated role. The moment a
// session lands in that browser (the venue auth work), every policy below is
// reachable from the devtools console via PostREST. This harness proves what a
// venue owner can and cannot write BEFORE that happens.
//
// The four holes this pins, all present in 20260626120800_rls.sql:
//
//   S1  bookings_update has no column list, so an owner can rewrite
//       amount_cents / payout_amount_cents / commission_cents on their own
//       booking. completed_at is documented (20260626120500_payouts.sql) as the
//       trigger that releases that booking's payout, so this is self-service
//       payout at an attacker-chosen amount.
//   S2  stripe_accounts_all is FOR ALL, so an owner can set their own
//       status = 'connected' and payouts_enabled = true, which is the gate on
//       the V9 "Pay out now" button.
//   S3  venues_update has no column list, so an owner can zero their own
//       commission_rate and flip is_founding / doorbell_verified.
//   S4  bookings exposes crew_id. crew_members_insert (20260722100200) lets any
//       authenticated user self-join a crew they know the id of, which then
//       satisfies profiles_select_crewmates (20260722235000) and exposes crew
//       members' first_name / last_initial / avatar_url / date_of_birth. The
//       TODO in crew_rls.sql says to fix this before any discoverable-crew-id
//       feature ships; the venue app is the first surface that hands a crew id
//       to a party outside the crew.
//
// What must stay ALLOWED is asserted too — a fix that locks the table so hard
// the venue can no longer accept a booking is not a fix.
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

// A write that RLS or a column grant should reject. Postgres answers a missing
// column privilege with 42501; a policy that filters the row instead reports
// success with zero rows affected, so both shapes count as "blocked".
async function expectBlocked(name, sql, params = []) {
  try {
    const res = await db.query(sql, params);
    check(name, (res.affectedRows ?? 0) === 0, `write succeeded, ${res.affectedRows} row(s) affected`);
  } catch (e) {
    check(name, e?.code === "42501", `expected 42501 or zero rows, got ${e?.code}: ${e?.message}`);
  }
}

async function expectAllowed(name, sql, params = []) {
  try {
    const res = await db.query(sql, params);
    check(name, (res.affectedRows ?? 0) > 0, "write was blocked or matched zero rows");
  } catch (e) {
    check(name, false, `${e?.code}: ${e?.message}`);
  }
}

const db = new PGlite({ extensions: { pgcrypto } });

// --- Supabase environment stub ----------------------------------------------
// Mirrors supabase/tests/auth-bootstrap.test.mjs: PGlite is vanilla Postgres,
// so the auth schema GoTrue owns, the PostgREST API roles, and auth.uid() are
// stubbed here.
await db.exec(`
  create schema auth;
  create table auth.users (
    id    uuid primary key default gen_random_uuid(),
    email text
  );
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create function auth.uid() returns uuid
    language sql stable
  as $$ select nullif(current_setting('app.test_uid', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated, service_role;
`);

// --- Apply every migration in order ------------------------------------------
// pglite:skip marks migrations that need server extensions this in-process
// Postgres does not ship (pg_cron, pg_net). They carry no schema or behaviour a
// test could assert; applying them just aborts the run on "extension not
// available", which is how the whole suite broke once already.
const files = readdirSync(migrationsDir)
  .filter((f) => f.endsWith(".sql"))
  .filter((f) => !readFileSync(join(migrationsDir, f), "utf8").startsWith("-- pglite:skip"))
  .sort();
for (const f of files) {
  await db.exec(readFileSync(join(migrationsDir, f), "utf8"));
}
console.log(`applied ${files.length} migrations`);

// --- Supabase's ambient table grants -----------------------------------------
// CRITICAL to the honesty of this harness. No migration in this repo grants
// table privileges to anon/authenticated; Supabase supplies them out of band
// (the comment at 20260722100200_crew_rls.sql:14 calls them "default PostgREST
// grants"). Without replicating them here, every attack below would fail with
// 42501 for the wrong reason -- missing GRANT rather than the policy under test
// -- and this file would report a false pass.
//
// This runs AFTER the migrations so a hardening migration that revokes a
// privilege would be undone. So it is re-applied per-table only where the
// migration chain has not deliberately narrowed it: see the re-grant note
// below. Keep this block in sync with what Supabase actually does.
await db.exec(`
  grant all on all tables in schema public to anon, authenticated;
`);

// A venue-hardening migration is expected to revoke and re-grant specific
// columns on bookings / venues / stripe_accounts. The blanket grant above would
// silently undo that, so replay only the hardening portion of the chain, if any
// migration declares one, by re-running the migrations that mention a revoke on
// those tables.
// Replays the privilege STATEMENTS rather than the files that contain them.
// Whole-file replay put migration order backwards (an early revoke undoing a
// later column grant) and re-ran superseded function bodies that reference
// dropped columns. See venue-onboarding.test.mjs for the full account.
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

let replayed = 0;
for (const f of files) {
  for (const stmt of privilegeStatements(readFileSync(join(migrationsDir, f), "utf8"))) {
    await db.exec(`${stmt};`);
    replayed++;
  }
}
check("privilege statements were replayed", replayed > 0, `replayed ${replayed}`);

// --- Fixture: two venue owners, each with a venue, booking, payout -----------
const A = "aaaaaaaa-0000-4000-8000-000000000001"; // owner A, the attacker
const B = "bbbbbbbb-0000-4000-8000-000000000002"; // owner B, the victim
const CREW_LEADER = "cccccccc-0000-4000-8000-000000000003";
const VENUE_A = "aaaaaaaa-0000-4000-8000-00000000000a";
const VENUE_B = "bbbbbbbb-0000-4000-8000-00000000000b";
const OFFERING_A = "aaaaaaaa-0000-4000-8000-00000000000f";
const BOOKING_A = "aaaaaaaa-0000-4000-8000-000000000010";
const BOOKING_B = "bbbbbbbb-0000-4000-8000-000000000011";
const CREW = "cccccccc-0000-4000-8000-00000000000e";
const PAYOUT_A = "aaaaaaaa-0000-4000-8000-000000000020";

await db.query(`insert into auth.users (id, email) values ($1,$2),($3,$4),($5,$6)`, [
  A, "owner-a@test.invalid", B, "owner-b@test.invalid", CREW_LEADER, "leader@test.invalid",
]);

await db.query(
  `insert into public.venues (id, owner_user_id, name, venue_type, contact_name, doorbell_phone, commission_rate, is_founding)
   values ($1,$2,'Venue A','escape_room','Ada','+15550000001', 0.05, false),
          ($3,$4,'Venue B','arcade','Bo','+15550000002', 0.05, false)`,
  [VENUE_A, A, VENUE_B, B],
);

await db.query(
  `insert into public.offerings (id, venue_id, name, capacity, duration_minutes)
   values ($1,$2,'Room One', 6, 60)`,
  [OFFERING_A, VENUE_A],
);

await db.query(`insert into public.crews (id, name, leader_user_id) values ($1,'Victim Crew',$2)`, [CREW, CREW_LEADER]);

// starts_at far enough out that the availability guard and response-window
// trigger both behave; hours cover it via the insert below.
await db.query(
  `insert into public.availability_hours (venue_id, day_of_week, opens_at, closes_at)
   select $1, d, time '00:00', time '23:59' from generate_series(0,6) d`,
  [VENUE_A],
);
await db.query(
  `insert into public.availability_hours (venue_id, day_of_week, opens_at, closes_at)
   select $1, d, time '00:00', time '23:59' from generate_series(0,6) d`,
  [VENUE_B],
);

await db.query(
  `insert into public.bookings
     (id, venue_id, offering_id, crew_id, status, starts_at, ends_at, party_size,
      crew_leader_name, amount_cents, commission_cents, payout_amount_cents)
   values ($1,$2,$3,$4,'pending', now() + interval '3 days', now() + interval '3 days 1 hour',
           4, 'Marcus T.', 9000, 450, 8550)`,
  [BOOKING_A, VENUE_A, OFFERING_A, CREW],
);
await db.query(
  `insert into public.bookings
     (id, venue_id, offering_id, status, starts_at, ends_at, party_size,
      crew_leader_name, amount_cents, commission_cents, payout_amount_cents)
   values ($1,$2,$3,'confirmed', now() + interval '4 days', now() + interval '4 days 1 hour',
           4, 'Priya N.', 8000, 400, 7600)`,
  [BOOKING_B, VENUE_B, OFFERING_A],
);

await db.query(
  `insert into public.payouts (id, venue_id, amount_cents, status) values ($1,$2,8550,'pending')`,
  [PAYOUT_A, VENUE_A],
);
await db.query(
  `insert into public.stripe_accounts (venue_id, status, payouts_enabled) values ($1,'not_connected',false)`,
  [VENUE_A],
);

console.log("\n--- acting as venue owner A (real authenticated role, auth.uid() = A) ---");
await db.exec(`set role authenticated`);
await db.query(`select set_config('app.test_uid', $1, false)`, [A]);

// --- Cross-tenant isolation (expected to already hold) -----------------------
const { rows: otherBookings } = await db.query(`select id from public.bookings where venue_id = $1`, [VENUE_B]);
check("A cannot read B's bookings", otherBookings.length === 0);

const { rows: otherVenues } = await db.query(`select id from public.venues where id = $1`, [VENUE_B]);
check("A cannot read B's venue row", otherVenues.length === 0);

await expectBlocked(
  "A cannot update B's booking",
  `update public.bookings set status = 'confirmed' where id = $1`,
  [BOOKING_B],
);

// --- S1: money columns on A's OWN booking ------------------------------------
await expectBlocked(
  "S1 A cannot raise payout_amount_cents on own booking",
  `update public.bookings set payout_amount_cents = 999900 where id = $1`,
  [BOOKING_A],
);
await expectBlocked(
  "S1 A cannot change amount_cents on own booking",
  `update public.bookings set amount_cents = 999900 where id = $1`,
  [BOOKING_A],
);
await expectBlocked(
  "S1 A cannot zero commission_cents on own booking",
  `update public.bookings set commission_cents = 0 where id = $1`,
  [BOOKING_A],
);
await expectBlocked(
  "S1 A cannot move own booking to another venue",
  `update public.bookings set venue_id = $1 where id = $2`,
  [VENUE_B, BOOKING_A],
);
await expectBlocked(
  "S1 A cannot extend own request_expires_at",
  `update public.bookings set request_expires_at = now() + interval '30 days' where id = $1`,
  [BOOKING_A],
);
await expectBlocked(
  "S1 A cannot forge confirmation_reference",
  `update public.bookings set confirmation_reference = 'AVN-FORGE' where id = $1`,
  [BOOKING_A],
);

// --- S1 counterpart: the venue must still be able to do its job --------------
await expectAllowed(
  "ALLOWED A can accept own booking (status + responded_at)",
  `update public.bookings set status = 'confirmed', responded_at = now() where id = $1`,
  [BOOKING_A],
);
await expectAllowed(
  "ALLOWED A can mark own booking arrived",
  `update public.bookings set status = 'arrived', arrived_at = now() where id = $1`,
  [BOOKING_A],
);
await expectAllowed(
  "ALLOWED A can mark own booking done",
  `update public.bookings set status = 'completed', completed_at = now() where id = $1`,
  [BOOKING_A],
);

// --- S2: Stripe connection state ---------------------------------------------
await expectBlocked(
  "S2 A cannot enable own payouts",
  `update public.stripe_accounts set payouts_enabled = true, status = 'connected' where venue_id = $1`,
  [VENUE_A],
);
await expectBlocked(
  "S2 A cannot insert a connected stripe_accounts row",
  `insert into public.stripe_accounts (venue_id, status, payouts_enabled)
   values ($1,'connected',true)
   on conflict (venue_id) do update set status = 'connected', payouts_enabled = true`,
  [VENUE_B],
);

// --- S3: venue economics -----------------------------------------------------
await expectBlocked(
  "S3 A cannot zero own commission_rate",
  `update public.venues set commission_rate = 0 where id = $1`,
  [VENUE_A],
);
await expectBlocked(
  "S3 A cannot self-promote to founding cohort",
  `update public.venues set is_founding = true where id = $1`,
  [VENUE_A],
);
await expectBlocked(
  "S3 A cannot self-verify the doorbell number",
  `update public.venues set doorbell_verified = true where id = $1`,
  [VENUE_A],
);

// --- S3 counterpart: normal settings edits must still work -------------------
await expectAllowed(
  "ALLOWED A can edit own venue contact details",
  `update public.venues set contact_name = 'Ada L.', doorbell_phone = '+15550009999' where id = $1`,
  [VENUE_A],
);
await expectAllowed(
  "ALLOWED A can pause own bookings",
  `update public.venues set accepting_bookings = false where id = $1`,
  [VENUE_A],
);

// --- S4: crew identifiers must not reach the venue client --------------------
let crewIdReadable = true;
try {
  await db.query(`select crew_id from public.bookings where id = $1`, [BOOKING_A]);
} catch (e) {
  crewIdReadable = e?.code !== "42501";
}
check("S4 A cannot read bookings.crew_id", !crewIdReadable);

let paymentIntentReadable = true;
try {
  await db.query(`select payment_intent_id from public.bookings where id = $1`, [BOOKING_A]);
} catch (e) {
  paymentIntentReadable = e?.code !== "42501";
}
check("S4 A cannot read bookings.payment_intent_id", !paymentIntentReadable);

// --- S4 counterpart: every column the venue app actually renders -------------
// BookingSummary / BookingDetail in apps/venue/src/data/repo.ts use only these.
try {
  await db.query(
    `select id, status, starts_at, ends_at, arrival_at, party_size, crew_leader_name,
            amount_cents, payout_amount_cents, confirmation_reference, request_expires_at
       from public.bookings where id = $1`,
    [BOOKING_A],
  );
  check("ALLOWED A can read every column the venue app renders", true);
} catch (e) {
  check("ALLOWED A can read every column the venue app renders", false, `${e?.code}: ${e?.message}`);
}

await db.exec(`reset role`);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
