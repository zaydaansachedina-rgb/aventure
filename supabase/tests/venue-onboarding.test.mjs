// PGlite verification of create_venue_from_onboarding
// (20260731010000_venue_onboarding_rpc.sql).
//
// This function is the only path from the onboarding wizard to a real venue, and
// it writes three tables that must appear together or not at all. The failure
// modes that matter are not "does the happy path work" -- they are:
//
//   1. Does it actually create all three (venues + offerings + availability_hours)?
//   2. Does a double-submit create a second venue? (A double-clicked "Finish
//      setup", or a resumed localStorage draft after a successful submit.)
//   3. Can a caller create a venue owned by someone else?
//   4. Is it callable by anon?
//   5. Does a partial failure roll back, or leave a venue with no offering?
//   6. Do the day toggles map to the right day_of_week rows? (0 = Monday, and an
//      off day means NO row, not a zero-length row.)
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

// Supabase's ambient PostgREST grants (see venue-rls.test.mjs for why this is
// load-bearing), then replay the privilege statements the migrations use to
// narrow them, in filename order.
//
// Two bugs have lived in this block, and both made it report privileges the
// live database does not have:
//
//   1. It replayed only files containing a REVOKE, which inverted migration
//      order. 20260731000000 revokes UPDATE on venues and re-grants a fixed
//      column list, so replaying it last undid every column grant added by a
//      LATER migration. 20260813000000 grants doorbell_email; under that filter
//      the harness claimed an owner could not set their own doorbell address.
//   2. Widening the filter to match GRANT too replayed whole FILES, and
//      20260731010000 contains both a column grant and a since-superseded
//      function body referencing offerings.group_price_cents, a column that no
//      longer exists. The replay aborted the run.
//
// So: extract the grant and revoke statements themselves and replay those.
// Comments are stripped before splitting on ';' because a trailing `-- ...` line
// otherwise swallows the statement that follows it.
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

await db.exec(`grant all on all tables in schema public to anon, authenticated;`);
let replayed = 0;
for (const f of files) {
  for (const stmt of privilegeStatements(readFileSync(join(migrationsDir, f), "utf8"))) {
    await db.exec(`${stmt};`);
    replayed++;
  }
}
// A silent zero here means the filter stopped matching and every privilege
// assertion below is being made against Supabase's wide-open ambient grant.
check("privilege statements were replayed", replayed > 0, `replayed ${replayed}`);

const OWNER = "aaaaaaaa-0000-4000-8000-000000000001";
const OTHER = "bbbbbbbb-0000-4000-8000-000000000002";
await db.query(`insert into auth.users (id, email) values ($1,$2),($3,$4)`, [
  OWNER, "owner@test.invalid", OTHER, "other@test.invalid",
]);

// Mon, Wed, Fri, Sat -> deliberately NOT contiguous and NOT all seven, so an
// implementation that just writes 0..6 fails here.
const OPEN_DAYS = [0, 2, 4, 5];

const CALL = `
  select public.create_venue_from_onboarding(
    'The Vault'::text,
    'escape_room'::public.venue_type,
    'Dana Cole'::text,
    'frontdesk@thevault.test'::text,
    'The Lost Vault'::text,
    9000::integer,
    6::integer,
    60::integer,
    $1::smallint[],
    '11:00'::time,
    '23:00'::time,
    null::text,
    '55 Mill St, Toronto'::text,
    'America/Toronto'::text,
    8::integer
  ) as id`;

// --- 4. anon cannot call it (checked before granting ourselves a session) -----
await db.exec(`set role anon`);
await db.query(`select set_config('app.test_uid', '', false)`);
await expectError(
  () => db.query(CALL, [OPEN_DAYS]),
  "42501",
  "anon cannot execute create_venue_from_onboarding",
);
await db.exec(`reset role`);

// --- Unauthenticated authenticated-role call is rejected ---------------------
await db.exec(`set role authenticated`);
await db.query(`select set_config('app.test_uid', '', false)`);
await expectError(
  () => db.query(CALL, [OPEN_DAYS]),
  "28000",
  "call with no auth.uid() raises 28000",
);

// --- 1. Happy path creates all three tables ----------------------------------
await db.query(`select set_config('app.test_uid', $1, false)`, [OWNER]);
const { rows: created } = await db.query(CALL, [OPEN_DAYS]);
const venueId = created[0]?.id;
check("returns a venue id", !!venueId);

await db.exec(`reset role`);

const { rows: venue } = await db.query(
  `select owner_user_id, name, venue_type, timezone, max_groups_per_day,
          onboarding_completed_at, address_raw
     from public.venues where id = $1`,
  [venueId],
);
check("venues row created", venue.length === 1);
check("owner is auth.uid(), not caller-supplied", venue[0]?.owner_user_id === OWNER);
check("onboarding_completed_at is set", venue[0]?.onboarding_completed_at !== null);
check("max_groups_per_day persisted (no longer dropped on the floor)", venue[0]?.max_groups_per_day === 8);
check("timezone is Toronto, not the NY default", venue[0]?.timezone === "America/Toronto");

// --- The doorbell is an email now --------------------------------------------
// doorbell_recipient() coalesces to the owner's login when doorbell_email is
// null, so "did onboarding store it" and "will pings reach the front desk" are
// the same question. A null here does not fail loudly, it silently redirects
// every future booking request to whoever signed up.
const { rows: db1 } = await db.query(
  `select doorbell_email, doorbell_phone, doorbell_verified
     from public.venues where id = $1`,
  [venueId],
);
check("doorbell_email persisted", db1[0]?.doorbell_email === "frontdesk@thevault.test");
check("doorbell_phone is left null, not invented", db1[0]?.doorbell_phone === null);
check(
  "a brand new venue is NOT marked doorbell_verified",
  db1[0]?.doorbell_verified === false,
);
check(
  "doorbell_recipient prefers the front desk over the owner login",
  (
    await db.query(`select public.doorbell_recipient($1) as who`, [venueId])
  ).rows[0]?.who === "frontdesk@thevault.test",
);

const { rows: offering } = await db.query(
  `select name, capacity, duration_minutes
     from public.offerings where venue_id = $1`,
  [venueId],
);
check("offerings row created", offering.length === 1);
check(
  "duration_minutes persisted (the NOT NULL column onboarding never collected)",
  offering[0]?.duration_minutes === 60,
);

const { rows: hours } = await db.query(
  `select day_of_week, opens_at, closes_at from public.availability_hours
    where venue_id = $1 order by day_of_week`,
  [venueId],
);
check("one availability row per open day, closed days absent", hours.length === 4);
check(
  "day_of_week values match the selected days (0 = Monday)",
  JSON.stringify(hours.map((h) => h.day_of_week)) === JSON.stringify(OPEN_DAYS),
  JSON.stringify(hours.map((h) => h.day_of_week)),
);

// --- 2. Double-submit is rejected --------------------------------------------
await db.exec(`set role authenticated`);
await db.query(`select set_config('app.test_uid', $1, false)`, [OWNER]);
await expectError(
  () => db.query(CALL, [OPEN_DAYS]),
  "23505",
  "second submit for the same owner is rejected (no duplicate venue)",
);

// --- 3. A different account gets its own venue, not the first one ------------
await db.query(`select set_config('app.test_uid', $1, false)`, [OTHER]);
const { rows: second } = await db.query(CALL, [OPEN_DAYS]);
check("a different account can create its own venue", !!second[0]?.id && second[0].id !== venueId);

// --- 5. Validation failures leave nothing behind ------------------------------
await db.exec(`reset role`);
const { rows: beforeCounts } = await db.query(
  `select (select count(*) from public.venues) as v,
          (select count(*) from public.offerings) as o,
          (select count(*) from public.availability_hours) as a`,
);

const THIRD = "cccccccc-0000-4000-8000-000000000003";
await db.query(`insert into auth.users (id, email) values ($1,$2)`, [THIRD, "third@test.invalid"]);
await db.exec(`set role authenticated`);
await db.query(`select set_config('app.test_uid', $1, false)`, [THIRD]);

await expectError(() => db.query(CALL, [[]]), "22023", "empty open-days array is rejected");
await expectError(() => db.query(CALL, [[9]]), "22023", "out-of-range day_of_week is rejected");

// Spelled out rather than string-substituted into CALL: the whole point is the
// opens_at/closes_at pair, so it should be readable at a glance which is which.
const BAD_TIMES = `
  select public.create_venue_from_onboarding(
    'Backwards Hours'::text,
    'arcade'::public.venue_type,
    'Dana Cole'::text,
    'frontdesk@thevault.test'::text,
    'Main Floor'::text,
    9000::integer, 6::integer, 60::integer,
    $1::smallint[],
    '23:00'::time,   -- opens
    '11:00'::time,   -- closes, earlier than opens
    null::text, null::text, 'America/Toronto'::text, 8::integer
  ) as id`;
await expectError(() => db.query(BAD_TIMES, [OPEN_DAYS]), "22023", "closing time before opening time is rejected");

// A typo'd doorbell address is the worst failure this wizard can produce,
// because it does not look like a failure: onboarding succeeds, pings send
// successfully, and they arrive nowhere. Rejected at the RPC so the owner is
// still on the screen where they can fix it.
function callWithEmail(email) {
  return `
    select public.create_venue_from_onboarding(
      'Typo Room'::text,
      'arcade'::public.venue_type,
      'Dana Cole'::text,
      ${email}::text,
      'Main Floor'::text,
      9000::integer, 6::integer, 60::integer,
      $1::smallint[],
      '11:00'::time, '23:00'::time,
      null::text, null::text, 'America/Toronto'::text, 8::integer
    ) as id`;
}
await expectError(
  () => db.query(callWithEmail(`'frontdesk_at_thevault.test'`), [OPEN_DAYS]),
  "22023",
  "an address with no @ is rejected",
);
await expectError(
  () => db.query(callWithEmail(`'frontdesk@thevault'`), [OPEN_DAYS]),
  "22023",
  "an address with no dot in the domain is rejected",
);
await expectError(
  () => db.query(callWithEmail(`'   '`), [OPEN_DAYS]),
  "22023",
  "a blank address is rejected rather than falling back to the owner login",
);
await expectError(
  () => db.query(callWithEmail(`null`), [OPEN_DAYS]),
  "22023",
  "a null address is rejected",
);

await db.exec(`reset role`);
const { rows: afterCounts } = await db.query(
  `select (select count(*) from public.venues) as v,
          (select count(*) from public.offerings) as o,
          (select count(*) from public.availability_hours) as a`,
);
check(
  "a rejected submit leaves no partial venue behind",
  beforeCounts[0].v === afterCounts[0].v &&
    beforeCounts[0].o === afterCounts[0].o &&
    beforeCounts[0].a === afterCounts[0].a,
  `before ${JSON.stringify(beforeCounts[0])} after ${JSON.stringify(afterCounts[0])}`,
);

// --- Function hardening attributes --------------------------------------------
const { rows: fn } = await db.query(`
  select p.prosecdef, p.proconfig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'create_venue_from_onboarding'
`);
check("function is security definer", fn[0]?.prosecdef === true);
check(
  "function pins search_path = public",
  (fn[0]?.proconfig ?? []).includes("search_path=public"),
  JSON.stringify(fn[0]?.proconfig),
);
// 20260804000000 shipped a second overload by using CREATE OR REPLACE with a
// changed signature. PostgREST then resolves by named arguments and picks one,
// so the bug shows up as the wrong function running, not as an error.
check(
  "exactly one create_venue_from_onboarding exists, no overload",
  fn.length === 1,
  `${fn.length} found`,
);

// --- An owner may set the delivery address, not its trust state ---------------
// doorbell_email is useless without the column grant: the RLS policy passes and
// the UPDATE still fails. doorbell_verified must stay ungrantable, or a venue
// can mark its own untested address as proven.
await db.exec(`set role authenticated`);
await db.query(`select set_config('app.test_uid', $1, false)`, [OWNER]);

await db.query(`update public.venues set doorbell_email = $1 where id = $2`, [
  "newdesk@thevault.test",
  venueId,
]);
await db.exec(`reset role`);
const { rows: afterEmail } = await db.query(
  `select doorbell_email from public.venues where id = $1`,
  [venueId],
);
check(
  "owner can update their own doorbell_email",
  afterEmail[0]?.doorbell_email === "newdesk@thevault.test",
);

await db.exec(`set role authenticated`);
await db.query(`select set_config('app.test_uid', $1, false)`, [OWNER]);
await expectError(
  () => db.query(`update public.venues set doorbell_verified = true where id = $1`, [venueId]),
  "42501",
  "owner cannot mark their own doorbell verified",
);
await db.exec(`reset role`);

// Cross-venue: RLS filters rather than raising, so the tell is zero rows
// affected and an unchanged value, not an error. Asserting only "it threw"
// would pass for a policy that does nothing.
const OTHER_VENUE = "dddddddd-0000-4000-8000-000000000009";
await db.query(
  `insert into public.venues (id, owner_user_id, name, venue_type, contact_name, doorbell_email)
   values ($1, $2, 'Rival Rooms', 'arcade', 'Sam Reed', 'desk@rival.test')`,
  [OTHER_VENUE, OTHER],
);

await db.exec(`set role authenticated`);
await db.query(`select set_config('app.test_uid', $1, false)`, [OWNER]);
const hijack = await db.query(
  `update public.venues set doorbell_email = $1 where id = $2`,
  ["hijack@elsewhere.test", OTHER_VENUE],
);
await db.exec(`reset role`);
check(
  "redirecting another venue's doorbell updates zero rows",
  (hijack.affectedRows ?? 0) === 0,
  `affectedRows=${hijack.affectedRows}`,
);
const { rows: rival } = await db.query(
  `select doorbell_email from public.venues where id = $1`,
  [OTHER_VENUE],
);
check(
  "the other venue's doorbell address is untouched",
  rival[0]?.doorbell_email === "desk@rival.test",
  rival[0]?.doorbell_email,
);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
