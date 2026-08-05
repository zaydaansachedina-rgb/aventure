// The failures /review found in the matcher (20260811000000_matcher_hardening).
//
// Every one of these describes something a venue or a crew would have lived
// through. None of them were caught by the original matcher tests, because
// those tests only ever did one thing at a time to a fresh fixture.
//
//   1. A venue already booked at that hour is not a candidate, and is not
//      pinged even if the ladder was built before it got booked.
//   2. max_groups_per_day is honoured. Onboarding has collected it since July
//      and nothing has ever read it.
//   3. A failed send rolls the ping back so the venue is retried, instead of
//      being burned by an outage it never heard about.
//   4. Accepting marks the request matched, so the dispatcher stops carrying it
//      forever and starving newer requests out of its oldest-50 batch.
//   5. An exhausted ladder marks the request unmatched rather than looking
//      indistinguishable from one still working.
//   6. An expired window reports 'expired', not 'already_answered'.
//   7. An active offering cannot be stripped of its last price, which would make
//      it total zero and therefore outrank every priced venue.
//   8. A zero-total offering is not put on a ladder even when one exists.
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
await db.query(`insert into public.crews (id, name, leader_user_id) values ($1,'Crew',$2)`, [CREW, LEADER]);

let seq = 0;
async function venue({ name, price, maxPerDay = null }) {
  seq += 1;
  const owner = `10000000-0000-4000-8000-0000000000${String(seq).padStart(2, "0")}`;
  await db.query(`insert into auth.users (id, email) values ($1,$2)`, [owner, `o${seq}@t.invalid`]);
  const { rows: v } = await db.query(
    `insert into public.venues (id, owner_user_id, name, venue_type, contact_name, doorbell_phone,
                                timezone, max_groups_per_day, accepting_bookings, onboarding_completed_at)
     values (gen_random_uuid(),$1,$2,'escape_room','O','+1416555' || lpad($3::text,4,'0'),
             'America/Toronto',$4,true,now()) returning id`,
    [owner, name, String(seq), maxPerDay],
  );
  const venueId = v[0].id;
  await db.query(
    `insert into public.availability_hours (venue_id, day_of_week, opens_at, closes_at)
     select $1, d, time '00:00', time '23:59' from generate_series(0,6) d`,
    [venueId],
  );
  const { rows: o } = await db.query(
    `insert into public.offerings (venue_id, name, capacity, duration_minutes)
     values ($1,'Room',8,60) returning id`,
    [venueId],
  );
  await db.query(
    `insert into public.offering_price_items (offering_id, name, amount_cents, basis)
     values ($1,'Room',$2,'per_group')`,
    [o[0].id, price],
  );
  return { venueId, offeringId: o[0].id };
}

const A = await venue({ name: "Cheapest", price: 10000 });
const B = await venue({ name: "Second", price: 20000 });
const C = await venue({ name: "Third", price: 30000 });

// Pinned to a venue-local wall-clock time, not "now + N hours".
//
// The daily-cap check groups by VENUE-LOCAL date, so a fixture built from UTC
// offsets silently lands its two bookings on different Toronto days whenever the
// suite happens to run late enough in the afternoon. That looks exactly like the
// cap being ignored, and it is the test lying, not the code.
const LOCAL_DAY = "(date_trunc('day', (now() at time zone 'America/Toronto')) + interval '1 day')";
const QUEST = `((${LOCAL_DAY} + interval '19 hours') at time zone 'America/Toronto')`;
const SAME_DAY_EARLIER = `((${LOCAL_DAY} + interval '11 hours') at time zone 'America/Toronto')`;
async function newRequest(size = 4) {
  const { rows } = await db.query(
    `insert into public.crew_requests (crew_id, starts_at, party_size)
     values ($1, ${QUEST}, $2) returning id`,
    [CREW, size],
  );
  return rows[0].id;
}

// --- 1. A venue already booked at that hour is not a candidate ----------------
const REQ1 = await newRequest();
await db.query(
  `insert into public.bookings (venue_id, offering_id, crew_leader_name, starts_at, ends_at,
                                party_size, amount_cents, payout_amount_cents, status)
   values ($1,$2,'Existing', ${QUEST}, ${QUEST} + interval '1 hour', 4, 10000, 10000, 'confirmed')`,
  [A.venueId, A.offeringId],
);
const { rows: m1 } = await db.query(`select public.match_crew_request($1) as n`, [REQ1]);
check("1. a venue with a confirmed booking in that slot is excluded", m1[0].n === 2, `${m1[0].n} rungs`);

const { rows: lad1 } = await db.query(
  `select v.name from public.booking_offers bo join public.venues v on v.id = bo.venue_id
    where bo.crew_request_id = $1 order by bo.rank`,
  [REQ1],
);
check("1b. and the cheapest venue is the one excluded, not just any",
  JSON.stringify(lad1.map((r) => r.name)) === JSON.stringify(["Second", "Third"]),
  JSON.stringify(lad1.map((r) => r.name)));

// A booking that ENDS when the quest starts must not block it.
const REQ_ADJ = await newRequest();
await db.query(
  `insert into public.bookings (venue_id, offering_id, crew_leader_name, starts_at, ends_at,
                                party_size, amount_cents, payout_amount_cents, status)
   values ($1,$2,'Earlier', ${QUEST} - interval '1 hour', ${QUEST}, 4, 10000, 10000, 'confirmed')`,
  [B.venueId, B.offeringId],
);
const { rows: adj } = await db.query(
  `select public.venue_slot_is_free($1, ${QUEST}, ${QUEST} + interval '1 hour') as free`,
  [B.venueId],
);
check("1c. back-to-back is allowed, only true overlap blocks", adj[0].free === true);

// --- 2. max_groups_per_day -----------------------------------------------------
const D = await venue({ name: "OneADay", price: 5000, maxPerDay: 1 });
const { rows: capBefore } = await db.query(
  `select public.venue_has_day_capacity($1, ${QUEST}) as ok`, [D.venueId],
);
check("2. a venue under its daily cap has capacity", capBefore[0].ok === true);

await db.query(
  `insert into public.bookings (venue_id, offering_id, crew_leader_name, starts_at, ends_at,
                                party_size, amount_cents, payout_amount_cents, status)
   values ($1,$2,'Filled', ${SAME_DAY_EARLIER}, ${SAME_DAY_EARLIER} + interval '1 hour',
           4, 5000, 5000, 'confirmed')`,
  [D.venueId, D.offeringId],
);
const { rows: capAfter } = await db.query(
  `select public.venue_has_day_capacity($1, ${QUEST}) as ok`, [D.venueId],
);
check("2b. a venue at its daily cap is out, even at a different hour", capAfter[0].ok === false);

const REQ2 = await newRequest();
const { rows: lad2 } = await db.query(
  `select public.match_crew_request($1) as n`, [REQ2],
);
const { rows: names2 } = await db.query(
  `select v.name from public.booking_offers bo join public.venues v on v.id = bo.venue_id
    where bo.crew_request_id = $1`,
  [REQ2],
);
check("2c. the capped venue never reaches the ladder",
  !names2.map((r) => r.name).includes("OneADay"),
  JSON.stringify(names2.map((r) => r.name)));

// --- 3. rollback_ping ----------------------------------------------------------
const REQ3 = await newRequest();
await db.query(`select public.match_crew_request($1)`, [REQ3]);
const { rows: p3 } = await db.query(`select * from public.ping_next_venue($1)`, [REQ3]);
check("3. ping produced a booking", !!p3[0]?.booking_id);
const pingedVenue = p3[0].venue_name;

const { rows: rb } = await db.query(`select public.rollback_ping($1) as done`, [p3[0].booking_id]);
check("3b. rollback reports it undid the ping", rb[0].done === true);

const { rows: gone } = await db.query(
  `select count(*)::int as n from public.bookings where id = $1`, [p3[0].booking_id],
);
check("3c. the booking is gone, not left pending to expire", gone[0].n === 0);

const { rows: p3b } = await db.query(`select * from public.ping_next_venue($1)`, [REQ3]);
check("3d. the SAME venue is retried, not burned by a failed send",
  p3b[0]?.venue_name === pingedVenue, `${p3b[0]?.venue_name} vs ${pingedVenue}`);

// Rolling back an answered booking must not undo the answer.
const { rows: tok3 } = await db.query(
  `select public.mint_doorbell_token($1) as t`, [p3b[0].booking_id],
);
await db.query(`select * from public.respond_to_booking($1,$2,'accept')`, [p3b[0].booking_id, tok3[0].t]);
const { rows: rbLate } = await db.query(`select public.rollback_ping($1) as done`, [p3b[0].booking_id]);
check("3e. rolling back an already-answered booking is refused", rbLate[0].done === false);

// --- 4. Accepting marks the request matched ------------------------------------
const { rows: st4 } = await db.query(`select status from public.crew_requests where id = $1`, [REQ3]);
check("4. an accepted request is marked matched, not left matching forever",
  st4[0].status === "matched", st4[0].status);

// --- 5. An exhausted ladder marks the request unmatched -------------------------
const REQ5 = await newRequest(99); // party of 99: no venue has the capacity
const { rows: m5 } = await db.query(`select public.match_crew_request($1) as n`, [REQ5]);
check("5. no venue fits a party of 99", m5[0].n === 0);
await db.query(`select * from public.ping_next_venue($1)`, [REQ5]);
const { rows: st5 } = await db.query(`select status from public.crew_requests where id = $1`, [REQ5]);
check("5b. an unmatchable request is marked unmatched, not left matching",
  st5[0].status === "unmatched", st5[0].status);

// --- 6. Expired reports expired -------------------------------------------------
const REQ6 = await newRequest();
await db.query(`select public.match_crew_request($1)`, [REQ6]);
const { rows: p6 } = await db.query(`select * from public.ping_next_venue($1)`, [REQ6]);
await db.query(
  `update public.bookings set request_expires_at = now() - interval '1 minute' where id = $1`,
  [p6[0].booking_id],
);
const { rows: out6 } = await db.query(
  `select * from public.respond_to_booking($1,$2,'accept')`, [p6[0].booking_id, p6[0].token],
);
check("6. accepting past the window reports expired", out6[0]?.outcome === "expired", out6[0]?.outcome);

// And after the sweeper has already flipped it, it still says expired.
await db.query(`select public.expire_due_pings()`);
const { rows: out6b } = await db.query(
  `select * from public.respond_to_booking($1,$2,'accept')`, [p6[0].booking_id, p6[0].token],
);
check("6b. a swept booking still reports expired, not already_answered",
  out6b[0]?.outcome === "expired", out6b[0]?.outcome);

// --- 7. An active offering cannot lose its last price ---------------------------
// 20260814000000_create_offering_rpc closed the CREATE path into the unpriced
// state and left the EDIT path open. An offering with no active price items
// totals zero, and the matcher ranks cheapest first, so it would have outranked
// every honestly priced venue and taken bookings for nothing.
const G = await venue({ name: "Guarded", price: 15000 });

const { rows: gFirst } = await db.query(
  `select id from public.offering_price_items where offering_id = $1`,
  [G.offeringId],
);

let lastPriceRefused = false;
try {
  await db.query(`update public.offering_price_items set is_active = false where id = $1`, [
    gFirst[0].id,
  ]);
} catch (e) {
  lastPriceRefused = e?.code === "23514";
}
check("7. deactivating the only price on an active offering is refused", lastPriceRefused);

// A second line makes the first one removable again. Removing a price is normal
// venue work; only removing the LAST one is the hazard.
await db.query(
  `insert into public.offering_price_items (offering_id, name, amount_cents, basis)
   values ($1,'Shoe rental',500,'per_person')`,
  [G.offeringId],
);
const { rows: gExtra } = await db.query(
  `select id from public.offering_price_items where offering_id = $1 and name = 'Shoe rental'`,
  [G.offeringId],
);
let notLastComesOff = true;
try {
  await db.query(`update public.offering_price_items set is_active = false where id = $1`, [
    gExtra[0].id,
  ]);
} catch (e) {
  notLastComesOff = false;
  check("7b. a price that is not the last one still comes off", false, `${e?.code}`);
}
if (notLastComesOff) check("7b. a price that is not the last one still comes off", true);

// The guard has to be statement-level. A per-row version counts the OTHER rows,
// and Postgres does not show a statement its own in-progress changes, so every
// row in a bulk update sees all its siblings still active and lets itself
// through. This is the one PostgREST call that walks around a row-level guard.
await db.query(
  `insert into public.offering_price_items (offering_id, name, amount_cents, basis)
   values ($1,'Locker',300,'per_person')`,
  [G.offeringId],
);
let bulkRefused = false;
try {
  await db.query(`update public.offering_price_items set is_active = false where offering_id = $1`, [
    G.offeringId,
  ]);
} catch (e) {
  bulkRefused = e?.code === "23514";
}
check("7c. one bulk update cannot strip every price at once", bulkRefused);

// Moving the last line to another offering strips the one it left, which a
// guard keyed only on the new offering_id never looks at.
const H = await venue({ name: "Donor", price: 9000 });
const { rows: hOnly } = await db.query(
  `select id from public.offering_price_items where offering_id = $1 and is_active`,
  [H.offeringId],
);
let moveRefused = false;
try {
  await db.query(`update public.offering_price_items set offering_id = $1 where id = $2`, [
    G.offeringId,
    hOnly[0].id,
  ]);
} catch (e) {
  moveRefused = e?.code === "23514";
}
check("7d. moving the last price to another offering is refused too", moveRefused);

// --- 8. A zero-total offering is never put on a ladder --------------------------
// The trigger deliberately lets an INACTIVE offering be stripped: it cannot be
// matched, so unpricing it is not a booking hazard, and refusing would leave the
// owner unable to tidy something they have retired. That makes
// "deactivate, unprice, reactivate" a legal sequence that still lands on an
// active offering totalling zero. The matcher filter is what makes it harmless,
// which is why both guards exist.
await db.query(`update public.offerings set is_active = false where id = $1`, [G.offeringId]);
await db.query(`update public.offering_price_items set is_active = false where offering_id = $1`, [
  G.offeringId,
]);
await db.query(`update public.offerings set is_active = true where id = $1`, [G.offeringId]);

const { rows: gTotal } = await db.query(
  `select (public.compute_offering_total($1, 4)).total_cents as t`,
  [G.offeringId],
);
check("8. the stripped offering really does total zero", gTotal[0].t === 0, `${gTotal[0].t}`);

const REQ8 = await newRequest(4);
await db.query(`select public.match_crew_request($1)`, [REQ8]);
const { rows: onLadder8 } = await db.query(
  `select count(*)::int as n from public.booking_offers
    where crew_request_id = $1 and venue_id = $2`,
  [REQ8, G.venueId],
);
check(
  "8b. a zero-total offering is not put on the ladder, cheapest or not",
  onLadder8[0].n === 0,
  `${onLadder8[0].n} rungs`,
);

// --- Roles ----------------------------------------------------------------------
await db.exec(`set role service_role`);
for (const [sql, args, name] of [
  [`select public.venue_slot_is_free($1, now(), now() + interval '1 hour')`, [A.venueId], "venue_slot_is_free"],
  [`select public.venue_has_day_capacity($1, now())`, [A.venueId], "venue_has_day_capacity"],
]) {
  let ok = true;
  try { await db.query(sql, args); } catch (e) { ok = false; check(`service_role can execute ${name}`, false, `${e?.code}`); }
  if (ok) check(`service_role can execute ${name}`, true);
}
await db.exec(`reset role`);

await db.exec(`set role authenticated`);
let denied = false;
try {
  await db.query(`select public.rollback_ping($1)`, [p6[0].booking_id]);
} catch (e) { denied = e?.code === "42501"; }
check("authenticated cannot roll back a ping", denied);
await db.exec(`reset role`);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
