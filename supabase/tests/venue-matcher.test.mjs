// The matcher: fan-out, ping, expire (20260808000000_matcher.sql).
//
// This is the piece that was missing. Every other part of the doorbell -- the
// response window, the closed-hours guard, the tokenised answer screen, the
// ladder resolution on accept -- was built and tested against a booking that
// nothing ever created.
//
// What matters here is mostly what the matcher REFUSES to do:
//
//   1. A paused venue, a half-onboarded venue, a venue too small for the party
//      and a venue closed at that hour are all not candidates. Each of those is
//      a booking request arriving somewhere it cannot be served.
//   2. One rung per venue, not one per room.
//   3. Ranking is by what the crew actually pays, so a cheap admission hiding a
//      mandatory rental does not outrank an honest all-in price.
//   4. Exactly one live ping at a time. Two is a crew with two venues expecting
//      them, which is the failure the whole ladder exists to prevent.
//   5. A stale ping expires and frees the ladder to advance.
//   6. Re-matching does not duplicate rungs.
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

const LEADER = "99999999-0000-4000-8000-000000000099";
const CREW = "88888888-0000-4000-8000-000000000088";
await db.query(`insert into auth.users (id, email) values ($1,'leader@t.invalid')`, [LEADER]);
await db.query(
  `insert into public.profiles (id, first_name, last_initial) values ($1,'Marcus','T')
   on conflict (id) do update set first_name = excluded.first_name`,
  [LEADER],
);
await db.query(`insert into public.crews (id, name, leader_user_id) values ($1,'The Usual Suspects',$2)`, [CREW, LEADER]);

let seq = 0;
async function venue(opts) {
  seq += 1;
  const owner = `10000000-0000-4000-8000-0000000000${String(seq).padStart(2, "0")}`;
  await db.query(`insert into auth.users (id, email) values ($1,$2)`, [owner, `owner${seq}@t.invalid`]);
  const { rows: v } = await db.query(
    `insert into public.venues (id, owner_user_id, name, venue_type, contact_name, doorbell_phone,
                                doorbell_email, accepting_bookings, onboarding_completed_at)
     values (gen_random_uuid(),$1,$2,'escape_room','Owner','+1416555' || lpad($3::text,4,'0'),
             $4,$5,$6) returning id`,
    [owner, opts.name, String(seq), opts.doorbellEmail ?? null,
     opts.accepting ?? true, opts.onboarded === false ? null : new Date().toISOString()],
  );
  const venueId = v[0].id;

  if (opts.openAllWeek !== false) {
    await db.query(
      `insert into public.availability_hours (venue_id, day_of_week, opens_at, closes_at)
       select $1, d, time '00:00', time '23:59' from generate_series(0,6) d`,
      [venueId],
    );
  }

  for (const off of opts.offerings ?? []) {
    const { rows: o } = await db.query(
      `insert into public.offerings (venue_id, name, capacity, duration_minutes)
       values ($1,$2,$3,60) returning id`,
      [venueId, off.name, off.capacity],
    );
    for (const item of off.items) {
      await db.query(
        `insert into public.offering_price_items (offering_id, name, amount_cents, basis, is_required)
         values ($1,$2,$3,$4,$5)`,
        [o[0].id, item.name, item.cents, item.basis, item.required ?? true],
      );
    }
  }
  return venueId;
}

// Party of 6. Quest 30 hours out, so the window is the 12h-48h tier.
const CHEAP = await venue({
  name: "Cheap All-In",
  offerings: [{ name: "Room", capacity: 8, items: [{ name: "Room", cents: 12000, basis: "per_group" }] }],
});
const HIDDEN = await venue({
  name: "Cheap Headline Pricey Total",
  // 1000/head looks cheapest, but the mandatory 9000 gear fee makes it 15000.
  offerings: [{
    name: "Room",
    capacity: 8,
    items: [
      { name: "Admission", cents: 1000, basis: "per_person" },
      { name: "Gear", cents: 9000, basis: "flat" },
    ],
  }],
});
const MULTI = await venue({
  name: "Three Rooms",
  offerings: [
    { name: "Big Room", capacity: 8, items: [{ name: "Room", cents: 20000, basis: "per_group" }] },
    { name: "Mid Room", capacity: 8, items: [{ name: "Room", cents: 14000, basis: "per_group" }] },
    { name: "Small Room", capacity: 4, items: [{ name: "Room", cents: 5000, basis: "per_group" }] },
  ],
  doorbellEmail: "frontdesk@threerooms.test",
});
await venue({ name: "Paused", accepting: false,
  offerings: [{ name: "Room", capacity: 8, items: [{ name: "Room", cents: 100, basis: "per_group" }] }] });
await venue({ name: "Half onboarded", onboarded: false,
  offerings: [{ name: "Room", capacity: 8, items: [{ name: "Room", cents: 100, basis: "per_group" }] }] });
await venue({ name: "Too small",
  offerings: [{ name: "Room", capacity: 4, items: [{ name: "Room", cents: 100, basis: "per_group" }] }] });
await venue({ name: "Closed", openAllWeek: false,
  offerings: [{ name: "Room", capacity: 8, items: [{ name: "Room", cents: 100, basis: "per_group" }] }] });
// A venue with hours that exclude the quest hour entirely.
const SHUT = await venue({ name: "Shut at that hour", openAllWeek: false,
  offerings: [{ name: "Room", capacity: 8, items: [{ name: "Room", cents: 100, basis: "per_group" }] }] });
await db.query(
  `insert into public.availability_hours (venue_id, day_of_week, opens_at, closes_at)
   select $1, d, time '03:00', time '04:00' from generate_series(0,6) d`,
  [SHUT],
);

// Pinned to a venue-local wall-clock hour, not "now + 30 hours". Same fix, and
// the same reason, as venue-matcher-hardening.test.mjs:107.
//
// A relative offset drifts with the time of day the suite happens to run. Late
// enough in the afternoon and `now() + 30 hours` lands near midnight local,
// where a 60-minute offering runs past the 23:59 close and the availability
// guard rejects the whole fan-out. The suite passed at 18:00 UTC and failed at
// 21:21 UTC on identical code, which is the test lying rather than the matcher
// breaking.
//
// Tomorrow at 19:00 local is 19h out at the latest and 43h at the earliest, so
// it sits inside the 12h-48h response-window tier this test asserts on no matter
// when it runs, and it is nowhere near the 03:00-04:00 hours SHUT opens for.
const LOCAL_DAY = "(date_trunc('day', (now() at time zone 'America/Toronto')) + interval '1 day')";
const QUEST = `((${LOCAL_DAY} + interval '19 hours') at time zone 'America/Toronto')`;

const { rows: req } = await db.query(
  `insert into public.crew_requests (crew_id, starts_at, party_size)
   values ($1, ${QUEST}, 6) returning id`,
  [CREW],
);
const REQ = req[0].id;

// --- 1 + 2 + 3. Fan out ---------------------------------------------------------
const { rows: matched } = await db.query(`select public.match_crew_request($1) as n`, [REQ]);
check("fan-out returns how many rungs it created", matched[0].n === 3, `${matched[0].n}`);

const ladder = await db.query(
  `select bo.rank, v.name, bo.offering_id, o.name as offering
     from public.booking_offers bo
     join public.venues v on v.id = bo.venue_id
     join public.offerings o on o.id = bo.offering_id
    where bo.crew_request_id = $1 order by bo.rank`,
  [REQ],
);
const names = ladder.rows.map((r) => r.name);
check("1. paused, half-onboarded, too-small and closed venues are not candidates",
  !names.includes("Paused") && !names.includes("Half onboarded") &&
  !names.includes("Too small") && !names.includes("Closed") && !names.includes("Shut at that hour"),
  JSON.stringify(names));

check("2. a venue with three rooms occupies ONE rung", names.filter((n) => n === "Three Rooms").length === 1);
check("2b. and it is offered on its cheapest room that fits the party",
  ladder.rows.find((r) => r.name === "Three Rooms")?.offering === "Mid Room",
  ladder.rows.find((r) => r.name === "Three Rooms")?.offering);

check("3. ranked by the real total, not the headline price",
  JSON.stringify(names) === JSON.stringify(["Cheap All-In", "Three Rooms", "Cheap Headline Pricey Total"]),
  JSON.stringify(names));

// --- 6. Re-matching does not duplicate -----------------------------------------
const { rows: again } = await db.query(`select public.match_crew_request($1) as n`, [REQ]);
check("6. re-matching adds no duplicate rungs", again[0].n === 0, `${again[0].n}`);

// --- 4. Ping ---------------------------------------------------------------------
const { rows: ping1 } = await db.query(`select * from public.ping_next_venue($1)`, [REQ]);
check("ping returns the top rung", ping1[0]?.venue_name === "Cheap All-In", ping1[0]?.venue_name);
check("ping returns a token", typeof ping1[0]?.token === "string" && ping1[0].token.length > 20);
check("ping falls back to the owner's account email when no doorbell_email is set",
  ping1[0]?.recipient === "owner1@t.invalid", ping1[0]?.recipient);
check("ping carries the real total (12000 for the group)", ping1[0]?.amount_cents === 12000, `${ping1[0]?.amount_cents}`);
check("ping sets a response window", ping1[0]?.expires_at !== null);

const { rows: ping2 } = await db.query(`select * from public.ping_next_venue($1)`, [REQ]);
check("4. a second ping while one is live returns nothing", ping2.length === 0, `${ping2.length} rows`);

// --- 5. Expire and advance --------------------------------------------------------
const { rows: notYet } = await db.query(`select public.expire_due_pings() as n`);
check("5. a ping inside its window is not expired", notYet[0].n === 0, `${notYet[0].n}`);

await db.query(
  `update public.bookings set request_expires_at = now() - interval '1 minute'
    where crew_request_id = $1 and status = 'pending'`,
  [REQ],
);
const { rows: swept } = await db.query(`select public.expire_due_pings() as n`);
check("5b. a ping past its window expires", swept[0].n === 1, `${swept[0].n}`);

const { rows: rung1 } = await db.query(
  `select bo.status from public.booking_offers bo
     join public.venues v on v.id = bo.venue_id
    where bo.crew_request_id = $1 and v.name = 'Cheap All-In'`,
  [REQ],
);
check("5c. and its rung is marked expired, not left offered", rung1[0]?.status === "expired", rung1[0]?.status);

const { rows: ping3 } = await db.query(`select * from public.ping_next_venue($1)`, [REQ]);
check("5d. the ladder advances to rank 2", ping3[0]?.venue_name === "Three Rooms", ping3[0]?.venue_name);
check("5e. which uses its own doorbell_email, not the owner's login",
  ping3[0]?.recipient === "frontdesk@threerooms.test", ping3[0]?.recipient);

// --- A confirmed booking stops the ladder dead -------------------------------------
const { rows: tok } = await db.query(
  `select doorbell_token_hash is not null as has from public.bookings where id = $1`,
  [ping3[0].booking_id],
);
check("the pinged booking carries a token hash", tok[0]?.has === true);

await db.query(`select * from public.respond_to_booking($1,$2,'accept')`, [ping3[0].booking_id, ping3[0].token]);
const { rows: ping4 } = await db.query(`select * from public.ping_next_venue($1)`, [REQ]);
check("once a venue accepts, the ladder stops", ping4.length === 0, `${ping4.length} rows`);

// --- Roles ------------------------------------------------------------------------
for (const role of ["anon", "authenticated"]) {
  await db.exec(`set role ${role}`);
  let denied = false;
  try {
    await db.query(`select public.match_crew_request($1)`, [REQ]);
  } catch (e) {
    denied = e?.code === "42501";
  }
  check(`${role} cannot run the matcher`, denied);
  await db.exec(`reset role`);
}

// service_role MUST be able to. `revoke execute ... from public` strips the
// implicit grant every role holds, service_role included, and SECURITY DEFINER
// does not rescue it -- that governs whose privileges apply inside the body, not
// who may call it. Without an explicit grant the Edge Function that drives all
// of this fails on its first RPC with 42501, and no negative test would notice.
await db.exec(`set role service_role`);
for (const [sql, args, name] of [
  [`select public.match_crew_request($1)`, [REQ], "match_crew_request"],
  [`select * from public.ping_next_venue($1)`, [REQ], "ping_next_venue"],
  [`select public.expire_due_pings()`, [], "expire_due_pings"],
  [`select public.doorbell_recipient($1)`, [CHEAP], "doorbell_recipient"],
]) {
  let ok = true;
  try {
    await db.query(sql, args);
  } catch (e) {
    ok = false;
    check(`service_role can execute ${name}`, false, `${e?.code}: ${e?.message}`);
  }
  if (ok) check(`service_role can execute ${name}`, true);
}
await db.exec(`reset role`);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
