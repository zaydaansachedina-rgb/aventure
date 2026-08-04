// The settings screen's write path (V10) and the doorbell phone constraint.
//
// Until 2026-08-06 useEditable.save() set a local baseline and flashed "Saved"
// without writing anything. Wiring it to real UPDATEs means the RLS and column
// grants become load-bearing for the first time: an owner is now sending
// `update venues set ...` from a browser, and what stops that statement from
// touching another venue's row, or their own commission rate, is a policy and a
// column grant rather than the absence of any code path.
//
// So this file proves the guard rails hold, including the cross-venue case,
// before anything relies on them:
//
//   1. An owner updates their own venue.
//   2. An owner updating ANOTHER venue silently affects zero rows.
//   3. Columns outside the grant list (commission_rate, is_founding) are 42501
//      even for your own venue. A venue must not set its own economics.
//   4. anon writes nothing.
//   5. availability_hours: own venue yes, another venue's no, in both
//      directions (insert and delete).
//   6. The E.164 constraint rejects what isLikelyPhone used to wave through.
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

async function expectError(fn, code, name) {
  try {
    await fn();
    check(name, false, "expected an error, none was thrown");
  } catch (e) {
    check(name, e?.code === code, `expected pg code ${code}, got ${e?.code}: ${e?.message}`);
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
for (const f of files) {
  await db.exec(readFileSync(join(migrationsDir, f), "utf8"));
}
console.log(`applied ${files.length} migrations`);

// Supabase supplies PostgREST's table grants out of band. Replay the ambient
// grant, then re-apply only the GRANT/REVOKE statements that narrow it. Comments
// are stripped before splitting: without that, each chunk starts with the "--"
// block above the statement and the filter below matches nothing, which fails
// silently and leaves every table wide open.
const GUARDED = /on\s+public\.(bookings|venues|stripe_accounts|offerings|offering_price_items|availability_hours)\b/i;

await db.exec(`grant all on all tables in schema public to anon, authenticated;`);
for (const f of files) {
  const sql = readFileSync(join(migrationsDir, f), "utf8");
  if (!GUARDED.test(sql)) continue;
  const statements = sql
    .replace(/\$\$[\s\S]*?\$\$/g, "''")
    .replace(/--[^\n]*/g, "")
    .split(";")
    .map((s) => s.trim())
    .filter((s) => /^(revoke|grant)\b/i.test(s))
    .filter((s) => !/on\s+function/i.test(s))
    .filter((s) => GUARDED.test(s));
  for (const stmt of statements) await db.exec(`${stmt};`);
}

const A = "aaaaaaaa-0000-4000-8000-000000000001";
const B = "bbbbbbbb-0000-4000-8000-000000000002";
await db.query(`insert into auth.users (id, email) values ($1,'a@t.invalid'),($2,'b@t.invalid')`, [A, B]);

const VENUE_A = "00000000-0000-4000-8000-00000000aaaa";
const VENUE_B = "00000000-0000-4000-8000-00000000bbbb";
await db.query(
  `insert into public.venues (id, owner_user_id, name, venue_type, contact_name, doorbell_phone, commission_rate)
   values ($1,$2,'Venue A','escape_room','Ana','+14165550101', 0.05),
          ($3,$4,'Venue B','arcade','Bo','+14165550102', 0.05)`,
  [VENUE_A, A, VENUE_B, B],
);

// --- 6. The constraint, before anything else --------------------------------
// These are the exact shapes isLikelyPhone() waved through. 437607178 is not
// hypothetical: it reached this project's live data.
for (const [bad, why] of [
  ["437607178", "nine digits, one short of a real number"],
  ["4376071789", "ten bare digits, no country code"],
  ["1234567", "seven digits"],
  ["(416) 555-0148", "formatted, not normalised"],
  ["+0416555014", "country code starting with zero"],
]) {
  await expectError(
    () =>
      db.query(
        `insert into public.venues (owner_user_id, name, venue_type, contact_name, doorbell_phone)
         values ($1,'Bad','arcade','X',$2)`,
        [A, bad],
      ),
    "23514",
    `rejects ${JSON.stringify(bad)} (${why})`,
  );
}
await db.query(
  `insert into public.venues (owner_user_id, name, venue_type, contact_name, doorbell_phone)
   values ($1,'Good','arcade','X','+14165550148')`,
  [A],
);
check("accepts a well-formed E.164 number", true);

// The constraint is NOT VALID, so it must still fire on UPDATE -- that is the
// whole reason NOT VALID is acceptable here.
await expectError(
  () => db.query(`update public.venues set doorbell_phone = '437607178' where id = $1`, [VENUE_A]),
  "23514",
  "NOT VALID still enforces on UPDATE (the bad row is frozen, not blessed)",
);

// --- 1-4. venues -------------------------------------------------------------
await db.exec(`set role authenticated`);
await db.query(`select set_config('app.test_uid', $1, false)`, [A]);

const { rows: own } = await db.query(
  `update public.venues set name = 'Venue A renamed', contact_name = 'Ana B',
          doorbell_phone = '+14165550999', address_raw = '55 Mill St, Toronto'
    where id = $1 returning id`,
  [VENUE_A],
);
check("1. an owner updates their own venue", own.length === 1, `${own.length} rows`);

const { rows: accepting } = await db.query(
  `update public.venues set accepting_bookings = false where id = $1 returning id`,
  [VENUE_A],
);
check("1b. an owner pauses their own bookings", accepting.length === 1);

const { rows: cross } = await db.query(
  `update public.venues set name = 'Hijacked' where id = $1 returning id`,
  [VENUE_B],
);
check("2. updating ANOTHER venue affects zero rows", cross.length === 0, `${cross.length} rows`);

await db.exec(`reset role`);
const { rows: intact } = await db.query(`select name from public.venues where id = $1`, [VENUE_B]);
check("2b. and Venue B's name is untouched", intact[0]?.name === "Venue B", intact[0]?.name);
await db.exec(`set role authenticated`);
await db.query(`select set_config('app.test_uid', $1, false)`, [A]);

await expectError(
  () => db.query(`update public.venues set commission_rate = 0 where id = $1`, [VENUE_A]),
  "42501",
  "3. an owner cannot zero their OWN commission_rate (outside the column grant)",
);
await expectError(
  () => db.query(`update public.venues set is_founding = true where id = $1`, [VENUE_A]),
  "42501",
  "3b. an owner cannot self-promote to founding",
);

// --- 5. availability_hours ----------------------------------------------------
const { rows: hoursOwn } = await db.query(
  `insert into public.availability_hours (venue_id, day_of_week, opens_at, closes_at)
   values ($1, 0, '11:00', '23:00') returning id`,
  [VENUE_A],
);
check("5. an owner opens a day on their own venue", hoursOwn.length === 1);

await expectError(
  () =>
    db.query(
      `insert into public.availability_hours (venue_id, day_of_week, opens_at, closes_at)
       values ($1, 0, '11:00', '23:00')`,
      [VENUE_B],
    ),
  "42501",
  "5b. an owner cannot open a day on ANOTHER venue",
);

await db.exec(`reset role`);
await db.query(
  `insert into public.availability_hours (venue_id, day_of_week, opens_at, closes_at)
   values ($1, 1, '09:00', '17:00')`,
  [VENUE_B],
);
await db.exec(`set role authenticated`);
await db.query(`select set_config('app.test_uid', $1, false)`, [A]);

const { rows: delCross } = await db.query(
  `delete from public.availability_hours where venue_id = $1 returning id`,
  [VENUE_B],
);
check("5c. an owner cannot close ANOTHER venue's day", delCross.length === 0, `${delCross.length} rows`);

const { rows: delOwn } = await db.query(
  `delete from public.availability_hours where venue_id = $1 and day_of_week = 0 returning id`,
  [VENUE_A],
);
check("5d. an owner closes their own day", delOwn.length === 1);

// --- 4. anon ------------------------------------------------------------------
await db.exec(`set role anon`);
await db.query(`select set_config('app.test_uid', '', false)`);
await expectError(
  () => db.query(`update public.venues set name = 'anon was here' where id = $1`, [VENUE_A]),
  "42501",
  "4. anon cannot update any venue",
);
await db.exec(`reset role`);

// --- 6. Calendar writes: weekly hours and blocked dates ------------------------
// The calendar screen edited both of these in React state only and said so in
// small print. Now it writes, which puts two new surfaces under RLS.
await db.exec(`set role authenticated`);
await db.query(`select set_config('app.test_uid', $1, false)`, [A]);

const { rows: mine } = await db.query(
  `insert into public.availability_hours (venue_id, day_of_week, opens_at, closes_at)
   values ($1, 1, '11:00', '23:00') returning id`,
  [VENUE_A],
);
const hoursId = mine[0]?.id;
check("6. an owner opens a day on their own venue", !!hoursId);

await db.query(
  `update public.availability_hours set opens_at = '09:30', closes_at = '22:00' where id = $1`,
  [hoursId],
);
await db.exec(`reset role`);
const { rows: edited } = await db.query(
  `select opens_at::text as o, closes_at::text as c from public.availability_hours where id = $1`,
  [hoursId],
);
check(
  "6a. the time edit persisted",
  edited[0]?.o?.startsWith("09:30") && edited[0]?.c?.startsWith("22:00"),
  JSON.stringify(edited[0]),
);

// closes_at <= opens_at is rejected by availability_hours_order. repo.ts checks
// it first so the owner reads a sentence, but the database is the guarantee.
await db.exec(`set role authenticated`);
await db.query(`select set_config('app.test_uid', $1, false)`, [A]);
await expectError(
  () => db.query(`update public.availability_hours set closes_at = '08:00' where id = $1`, [hoursId]),
  "23514",
  "6b. closing before opening is rejected by the constraint",
);

// Another venue's hours: RLS filters rather than raising, so the tell is zero
// rows affected, not an error.
const { rows: theirs } = await db.query(
  `insert into public.availability_hours (venue_id, day_of_week, opens_at, closes_at)
   values ($1, 2, '10:00', '20:00') returning id`,
  [VENUE_A],
);
await db.exec(`reset role`);
await db.query(`update public.availability_hours set venue_id = $1 where id = $2`, [
  VENUE_B,
  theirs[0].id,
]);

await db.exec(`set role authenticated`);
await db.query(`select set_config('app.test_uid', $1, false)`, [A]);
const crossHours = await db.query(
  `update public.availability_hours set opens_at = '04:00' where id = $1`,
  [theirs[0].id],
);
check(
  "6c. editing another venue's hours updates zero rows",
  (crossHours.affectedRows ?? 0) === 0,
  `affectedRows=${crossHours.affectedRows}`,
);

// Blocked dates land in availability_overrides. Only the closed case is written
// by the calendar; an override that OPENS a normally-closed date needs times,
// which the constraint enforces and no UI produces yet.
const { rows: block } = await db.query(
  `insert into public.availability_overrides (venue_id, date, is_closed)
   values ($1, '2026-12-25', true) returning id`,
  [VENUE_A],
);
check("6d. an owner blocks a date on their own venue", !!block[0]?.id);

await expectError(
  () =>
    db.query(
      `insert into public.availability_overrides (venue_id, date, is_closed)
       values ($1, '2026-12-26', true)`,
      [VENUE_B],
    ),
  "42501",
  "6e. an owner cannot block a date on ANOTHER venue",
);

// An override that is not closed must carry both times, or the calendar could
// write a row that opens a date to nothing.
await expectError(
  () =>
    db.query(
      `insert into public.availability_overrides (venue_id, date, is_closed)
       values ($1, '2026-12-27', false)`,
      [VENUE_A],
    ),
  "23514",
  "6f. a non-closed override without hours is rejected",
);

const removed = await db.query(`delete from public.availability_overrides where id = $1`, [
  block[0].id,
]);
check("6g. an owner unblocks their own date", (removed.affectedRows ?? 0) === 1);
await db.exec(`reset role`);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
