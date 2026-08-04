// Resolving the offer ladder when a venue answers
// (20260807000000_booking_crew_request_link.sql).
//
// booking_offers is a ranked list of venues for one crew request, and a pending
// booking is the live ping at the front of it. Until this migration a booking
// had no way back to its crew_request, so accepting at rank 1 left rank 2 at
// status 'offered' and the sweeper would go on to ping the backup for a crew
// that was already booked. Two venues hold the same Friday night, both believe
// they have it, and one finds out when nobody walks in.
//
// The failure is invisible in any single-row test, so this file works the whole
// ladder:
//
//   1. Accept closes the ENTIRE ladder, in one transaction.
//   2. The accepting venue's own offer reads 'accepted', not 'skipped'.
//   3. Backups read 'skipped', NOT 'declined' -- a venue that was never asked
//      must not carry a decline against its name.
//   4. Decline closes only that venue's rung, leaving the ladder walkable.
//   5. A second live ping for the same request is expired by an accept, so a
//      crew can never hold two confirmed venues.
//   6. Another crew request's ladder is untouched.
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

// ---- A crew request with three ranked venues --------------------------------
const OWNERS = ["11111111-0000-4000-8000-000000000001",
                "22222222-0000-4000-8000-000000000002",
                "33333333-0000-4000-8000-000000000003"];
const VENUES = ["aaaaaaaa-0000-4000-8000-00000000000a",
                "bbbbbbbb-0000-4000-8000-00000000000b",
                "cccccccc-0000-4000-8000-00000000000c"];
const OFFERINGS = ["dddddddd-0000-4000-8000-00000000000d",
                   "eeeeeeee-0000-4000-8000-00000000000e",
                   "ffffffff-0000-4000-8000-00000000000f"];
const LEADER = "99999999-0000-4000-8000-000000000099";
const CREW = "88888888-0000-4000-8000-000000000088";
const REQ = "77777777-0000-4000-8000-000000000077";
const REQ2 = "66666666-0000-4000-8000-000000000066";

for (let i = 0; i < 3; i++) {
  await db.query(`insert into auth.users (id, email) values ($1,$2)`, [OWNERS[i], `o${i}@t.invalid`]);
  await db.query(
    `insert into public.venues (id, owner_user_id, name, venue_type, contact_name, doorbell_phone,
                                accepting_bookings, onboarding_completed_at)
     values ($1,$2,$3,'escape_room','Owner','+141655501' || $4, true, now())`,
    [VENUES[i], OWNERS[i], `Venue ${i}`, String(10 + i)],
  );
  await db.query(
    `insert into public.offerings (id, venue_id, name, capacity, duration_minutes)
     values ($1,$2,'Room',8,60)`,
    [OFFERINGS[i], VENUES[i]],
  );
  await db.query(
    `insert into public.offering_price_items (offering_id, name, amount_cents, basis)
     values ($1,'Room booking',9000,'per_group')`,
    [OFFERINGS[i]],
  );
  // Open all week so the availability guard lets offers and bookings through.
  await db.query(
    `insert into public.availability_hours (venue_id, day_of_week, opens_at, closes_at)
     select $1, d, time '00:00', time '23:59' from generate_series(0,6) d`,
    [VENUES[i]],
  );
}

await db.query(`insert into auth.users (id, email) values ($1,'leader@t.invalid')`, [LEADER]);
// trg_auth_users_create_profile already made this row when the auth.users insert
// above ran. Upsert rather than insert, same as seed.sql has to.
await db.query(
  `insert into public.profiles (id, first_name, last_initial) values ($1,'Marcus','T')
   on conflict (id) do update set first_name = excluded.first_name,
                                  last_initial = excluded.last_initial`,
  [LEADER],
);
await db.query(`insert into public.crews (id, name, leader_user_id) values ($1,'The Usual Suspects',$2)`, [CREW, LEADER]);

const QUEST = "now() + interval '30 hours'";
await db.query(
  `insert into public.crew_requests (id, crew_id, starts_at, party_size)
   values ($1,$2, ${QUEST}, 6), ($3,$2, ${QUEST}, 4)`,
  [REQ, CREW, REQ2],
);

// The ladder: three venues, ranked.
for (let i = 0; i < 3; i++) {
  await db.query(
    `insert into public.booking_offers (crew_request_id, venue_id, offering_id, quest_starts_at, rank)
     values ($1,$2,$3, ${QUEST}, $4)`,
    [REQ, VENUES[i], OFFERINGS[i], i + 1],
  );
}
// A second request with its own ladder, to prove blast radius.
await db.query(
  `insert into public.booking_offers (crew_request_id, venue_id, offering_id, quest_starts_at, rank)
   values ($1,$2,$3, ${QUEST}, 1)`,
  [REQ2, VENUES[0], OFFERINGS[0]],
);

// The live ping: a pending booking at rank 1.
async function ping(venueIdx, requestId) {
  const { rows } = await db.query(
    `insert into public.bookings
       (crew_request_id, venue_id, offering_id, crew_id, crew_leader_user_id, crew_leader_name,
        starts_at, party_size, amount_cents, payout_amount_cents)
     values ($1,$2,$3,$4,$5,'Marcus T.', ${QUEST}, 6, 9000, 9000)
     returning id`,
    [requestId, VENUES[venueIdx], OFFERINGS[venueIdx], CREW, LEADER],
  );
  const { rows: tok } = await db.query(`select public.mint_doorbell_token($1) as t`, [rows[0].id]);
  return { id: rows[0].id, token: tok[0].t };
}

const rank1 = await ping(0, REQ);

// --- 4. Decline first: only that rung closes ---------------------------------
const { rows: declined } = await db.query(
  `select * from public.respond_to_booking($1,$2,'decline')`,
  [rank1.id, rank1.token],
);
check("decline returns declined", declined[0]?.outcome === "declined");

const ladderAfterDecline = await db.query(
  `select venue_id, rank, status from public.booking_offers
    where crew_request_id = $1 order by rank`,
  [REQ],
);
check(
  "4. decline closes only the declining venue's rung",
  ladderAfterDecline.rows[0].status === "declined" &&
    ladderAfterDecline.rows[1].status === "offered" &&
    ladderAfterDecline.rows[2].status === "offered",
  JSON.stringify(ladderAfterDecline.rows.map((r) => r.status)),
);

// --- The sweeper moves to rank 2, which accepts ------------------------------
const rank2 = await ping(1, REQ);

// --- 5. A stray second live ping for the same request ------------------------
const stray = await ping(2, REQ);

const { rows: accepted } = await db.query(
  `select * from public.respond_to_booking($1,$2,'accept')`,
  [rank2.id, rank2.token],
);
check("accept returns accepted with a reference", accepted[0]?.outcome === "accepted");
check("the reference looks like AVN-XXXXXX", /^AVN-[0-9A-F]{6}$/.test(accepted[0]?.confirmation_reference ?? ""));

const ladder = await db.query(
  `select venue_id, rank, status from public.booking_offers
    where crew_request_id = $1 order by rank`,
  [REQ],
);
check("1. accept closes the whole ladder (nothing left offered)",
  ladder.rows.every((r) => r.status !== "offered"),
  JSON.stringify(ladder.rows.map((r) => `${r.rank}:${r.status}`)));
check("2. the accepting venue's own offer reads accepted",
  ladder.rows.find((r) => r.venue_id === VENUES[1])?.status === "accepted",
  JSON.stringify(ladder.rows.map((r) => `${r.rank}:${r.status}`)));
check("3. an un-pinged backup reads skipped, not declined",
  ladder.rows.find((r) => r.venue_id === VENUES[2])?.status === "skipped",
  ladder.rows.find((r) => r.venue_id === VENUES[2])?.status);
check("3b. and the venue that actually declined still reads declined",
  ladder.rows.find((r) => r.venue_id === VENUES[0])?.status === "declined");

const { rows: strayRow } = await db.query(`select status from public.bookings where id = $1`, [stray.id]);
check("5. the stray second live ping was expired by the accept",
  strayRow[0]?.status === "expired", strayRow[0]?.status);

const { rows: confirmedCount } = await db.query(
  `select count(*)::int as n from public.bookings
    where crew_request_id = $1 and status = 'confirmed'`,
  [REQ],
);
check("5b. exactly one confirmed booking for the request", confirmedCount[0].n === 1, `${confirmedCount[0].n}`);

// --- 6. The other request's ladder is untouched -------------------------------
const { rows: other } = await db.query(
  `select status from public.booking_offers where crew_request_id = $1`,
  [REQ2],
);
check("6. another crew request's ladder is untouched", other[0]?.status === "offered", other[0]?.status);

// --- A booking with no crew_request still answers ------------------------------
// Concierge-created bookings have no request behind them; the null branch must
// not throw on the way past.
const { rows: solo } = await db.query(
  `insert into public.bookings
     (venue_id, offering_id, crew_leader_name, starts_at, party_size, amount_cents, payout_amount_cents)
   values ($1,$2,'Walk-in', ${QUEST}, 4, 9000, 9000) returning id`,
  [VENUES[0], OFFERINGS[0]],
);
const { rows: soloTok } = await db.query(`select public.mint_doorbell_token($1) as t`, [solo[0].id]);
const { rows: soloOut } = await db.query(
  `select * from public.respond_to_booking($1,$2,'accept')`,
  [solo[0].id, soloTok[0].t],
);
check("a booking with no crew_request accepts without error", soloOut[0]?.outcome === "accepted");

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
