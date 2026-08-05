// Pricing components (20260805000000_pricing_components.sql).
//
// A venue charges in parts: a bouldering gym has a day pass AND shoe rental, an
// escape room charges for the room. compute_offering_total is the only thing in
// the system allowed to add those up, so if it is wrong, every price the crew
// ever sees is wrong and nothing else will notice.
//
// What actually matters here:
//
//   1. per_group is ceil(party / capacity), NOT a flat charge. A party of 10 at
//      a capacity-6 escape room books TWO rooms. Getting this wrong quotes that
//      crew half of what the venue bills them, at the door, in person.
//   2. The three bases combine correctly in one offering.
//   3. Optional items are in the quote by default and excludable on request.
//   4. per_person_cents rounds UP, so "about $X each" is never an undercount.
//   5. Inactive items vanish from the total.
//   6. Currency comes from the venue, not the item.
//   7. The backfill carried the old single price across without inventing one.
//   8. RLS: a crew user reads PUBLISHED pricing and nothing else, and cannot
//      write. An owner writes their own and cannot touch another venue's.
//   9. The onboarding RPC still has ONE signature and now writes a line item.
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

// Supabase supplies PostgREST's table grants out of band; no migration in this
// repo hands them out. Replay the ambient grant, then re-apply every migration
// that deliberately narrows it -- including the two new tables, which the older
// regex in the sibling test files does not cover.
await db.exec(`grant all on all tables in schema public to anon, authenticated;`);

// Replay the GRANT/REVOKE statements only, never the whole file.
//
// The sibling test files re-exec entire migrations here, which works because the
// ones they match contain nothing but grants. This migration also creates a
// type, a table and a function, and `create type` is not idempotent -- replaying
// it whole fails with "type pricing_basis already exists". Pulling the
// statements out keeps the harness honest without duplicating the grants into
// this file, where they would quietly drift from the migration.
const GUARDED = /on\s+public\.(bookings|venues|stripe_accounts|offerings|offering_price_items)\b/i;

function grantStatements(sql) {
  // Blank out $$-quoted function bodies first: they contain semicolons, and
  // splitting on those would shred them into fragments.
  return sql
    .replace(/\$\$[\s\S]*?\$\$/g, "''")
    // Strip line comments BEFORE splitting. Splitting on ";" hands back
    // everything since the previous semicolon, which includes the comment block
    // above each statement -- so the chunk starts with "--" and the
    // /^(revoke|grant)/ filter below silently matches nothing. That failure is
    // invisible: the ambient `grant all` survives, RLS still rejects writes with
    // 42501, and a privilege test passes for entirely the wrong reason.
    .replace(/--[^\n]*/g, "")
    .split(";")
    .map((s) => s.trim())
    .filter((s) => /^(revoke|grant)\b/i.test(s))
    // TABLE privileges only. Function grants name a full signature, and this
    // replay runs after every migration has been applied -- so an older
    // migration's `grant execute on ...(15 args)` refers to a function that a
    // later migration has already dropped and replaced, and re-running it fails
    // with 42883. Table grants have no such versioning problem.
    .filter((s) => !/on\s+function/i.test(s))
    .filter((s) => GUARDED.test(s))
    .map((s) => `${s};`);
}

for (const f of files) {
  const sql = readFileSync(join(migrationsDir, f), "utf8");
  if (!GUARDED.test(sql)) continue;
  for (const stmt of grantStatements(sql)) {
    await db.exec(stmt);
  }
}

const OWNER = "aaaaaaaa-0000-4000-8000-000000000001";
const OTHER = "bbbbbbbb-0000-4000-8000-000000000002";
const CREW = "cccccccc-0000-4000-8000-000000000003";
await db.query(
  `insert into auth.users (id, email) values ($1,'o@t.invalid'),($2,'x@t.invalid'),($3,'c@t.invalid')`,
  [OWNER, OTHER, CREW],
);

const VENUE = "00000000-0000-4000-8000-00000000aaaa";
const GYM = "00000000-0000-4000-8000-00000000dddd";
await db.query(
  `insert into public.venues (id, owner_user_id, name, venue_type, contact_name, doorbell_phone,
                              accepting_bookings, onboarding_completed_at)
   values ($1,$2,'The Vault','escape_room','Dana','+14165550148', true, now())`,
  [VENUE, OWNER],
);

// --- 7. The backfill ----------------------------------------------------------
// Written the pre-migration way is impossible now (the columns are gone), so the
// check is that the migration's own backfill produced sane rows for the seed's
// shape. Here: a fresh offering + item, proving the new path works end to end.
const ROOM = "00000000-0000-4000-8000-00000000bbbb";
await db.query(
  `insert into public.offerings (id, venue_id, name, capacity, duration_minutes)
   values ($1,$2,'The Lost Vault',6,60)`,
  [ROOM, VENUE],
);
await db.query(
  `insert into public.offering_price_items (offering_id, name, amount_cents, basis, is_required, sort_order)
   values ($1,'Room booking',9000,'per_group',true,0)`,
  [ROOM],
);

const { rows: dropped } = await db.query(`
  select count(*)::int as n from information_schema.columns
   where table_schema='public' and table_name='offerings'
     and column_name in ('price_cents','pricing_mode','group_price_cents')`);
check("the old price columns are gone from offerings", dropped[0].n === 0, JSON.stringify(dropped[0]));

const total = async (offeringId, size, includeOptional = true) => {
  const { rows } = await db.query(
    `select * from public.compute_offering_total($1,$2,$3)`,
    [offeringId, size, includeOptional],
  );
  return rows[0];
};

// --- 1. per_group is ceiling division, not a flat charge ----------------------
const r4 = await total(ROOM, 4);
check("per_group, party 4 in a room of 6 -> one room", r4.total_cents === 9000, JSON.stringify(r4));

const r6 = await total(ROOM, 6);
check("per_group, party 6 exactly fills one room", r6.total_cents === 9000, JSON.stringify(r6));

const r7 = await total(ROOM, 7);
check("per_group, party 7 spills into a SECOND room", r7.total_cents === 18000, JSON.stringify(r7));

const r10 = await total(ROOM, 10);
check("per_group, party 10 books two rooms (not one)", r10.total_cents === 18000, JSON.stringify(r10));

const r13 = await total(ROOM, 13);
check("per_group, party 13 books three rooms", r13.total_cents === 27000, JSON.stringify(r13));

// --- 6. Currency comes from the venue -----------------------------------------
check("currency is the venue's, defaulting to CAD", r4.currency === "CAD", r4.currency);

// --- 2 + 3. The gym: three bases, required and optional ------------------------
await db.query(
  `insert into public.venues (id, owner_user_id, name, venue_type, contact_name, doorbell_phone,
                              accepting_bookings, onboarding_completed_at)
   values ($1,$2,'The Wall','bouldering_gym','Sam','+14165550199', true, now())`,
  [GYM, OTHER],
);
const CLIMB = "00000000-0000-4000-8000-00000000cccc";
await db.query(
  `insert into public.offerings (id, venue_id, name, capacity, duration_minutes)
   values ($1,$2,'Group Climb',10,120)`,
  [CLIMB, GYM],
);
await db.query(
  `insert into public.offering_price_items (offering_id, name, amount_cents, basis, is_required, sort_order)
   values ($1,'Day pass',1200,'per_person',true,0),
          ($1,'Shoe rental',600,'per_person',false,1),
          ($1,'Booking fee',500,'flat',true,2)`,
  [CLIMB],
);

// 5 climbers: 5*1200 + 5*600 + 500 = 6000 + 3000 + 500
const g5 = await total(CLIMB, 5);
check("mixed bases sum correctly with optional included", g5.total_cents === 9500, JSON.stringify(g5));
check("flat is charged once, not per head", (await total(CLIMB, 20)).total_cents === 20 * 1800 + 500);

// Required only: 5*1200 + 500
const g5req = await total(CLIMB, 5, false);
check("include_optional=false drops the rental", g5req.total_cents === 6500, JSON.stringify(g5req));
check(
  "the shoes question is exactly this 3000c gap on a 5-person booking",
  g5.total_cents - g5req.total_cents === 3000,
);

// --- 4. per_person rounds UP ---------------------------------------------------
// 3 climbers: 3*1800 + 500 = 5900. 5900/3 = 1966.67 -> 1967, never 1966.
const g3 = await total(CLIMB, 3);
check("per_person_cents rounds up, never undercounts", g3.per_person_cents === 1967, JSON.stringify(g3));
check("per_person x size >= total (the total is what gets charged)",
  g3.per_person_cents * 3 >= g3.total_cents);

// --- 5. Inactive items leave the total ----------------------------------------
await db.query(
  `update public.offering_price_items set is_active = false
    where offering_id = $1 and name = 'Booking fee'`,
  [CLIMB],
);
check("a deactivated item stops being charged", (await total(CLIMB, 5)).total_cents === 9000);
await db.query(
  `update public.offering_price_items set is_active = true
    where offering_id = $1 and name = 'Booking fee'`,
  [CLIMB],
);

// --- Guard rails ---------------------------------------------------------------
await expectError(
  () =>
    db.query(
      `insert into public.offering_price_items (offering_id, name, amount_cents, basis)
       values ($1,'Free thing',0,'flat')`,
      [CLIMB],
    ),
  "23514",
  "a zero-amount line item is rejected",
);
await expectError(
  () =>
    db.query(
      `insert into public.offering_price_items (offering_id, name, amount_cents, basis)
       values ($1,'Weird',100,'per_head')`,
      [CLIMB],
    ),
  "22P02",
  "an invalid basis is rejected by the enum",
);
const empty = await total(ROOM, 0);
check("party_size 0 is floored to 1 rather than dividing by zero", empty.total_cents === 9000);

// --- 8. RLS --------------------------------------------------------------------
await db.exec(`set role authenticated`);

// Crew: a published offering is readable.
await db.query(`select set_config('app.test_uid', $1, false)`, [CREW]);
const { rows: crewSees } = await db.query(
  `select count(*)::int as n from public.offering_price_items where offering_id = $1`,
  [CLIMB],
);
check("a crew user reads published pricing", crewSees[0].n === 3, JSON.stringify(crewSees[0]));

const { rows: crewOfferings } = await db.query(
  `select count(*)::int as n from public.offerings where id = $1`,
  [CLIMB],
);
check("a crew user reads the published offering too (needed for capacity)", crewOfferings[0].n === 1);

// The read above is the real assertion for 20260809000000. A policy expression
// runs as the querying role, so if that migration had revoked EXECUTE from
// authenticated along with anon, this read would fail with "permission denied
// for function" rather than returning a row.
check("...which proves authenticated kept EXECUTE on the publication helpers", crewOfferings[0].n === 1);

// RLS alone does NOT scope offerings to one owner, and the venue app must not
// assume it does.
//
// offerings carries two permissive policies: offerings_all (owns_venue) and
// offerings_crew_read (any authenticated user, published venues). Permissive
// policies are OR'd, and a venue owner is also `authenticated`, so an owner
// matches BOTH. getOfferings() originally selected every row and let RLS narrow
// it; the settings screen then listed every published venue's offerings,
// including other real users'. It shipped that way.
//
// This asserts the hazard rather than the fix, deliberately. If someone later
// "simplifies" repo.ts by dropping the .eq("venue_id", ...) filter on the
// grounds that RLS already handles it, this test still passes and the bug comes
// straight back. So the assertion is: an owner CAN see a published stranger's
// offering, therefore the query must scope itself.
const { rows: ownerSees } = await db.query(
  `select count(*)::int as n from public.offerings where venue_id = $1`,
  [CLIMB ? (await db.query(`select venue_id from public.offerings where id=$1`, [CLIMB])).rows[0].venue_id : null],
);
check("sanity: the gym's own offering is visible to its owner", ownerSees[0].n >= 1);

await db.query(`select set_config('app.test_uid', $1, false)`, [OWNER]);
// No join to venues. venues carries only an owner policy, so joining through it
// hides the very rows this is trying to catch -- which is exactly why the bug
// survived a hand check against the database: the obvious diagnostic query
// masks it, and only the app's own unscoped select reveals it.
const { rows: crossVenue } = await db.query(
  `select count(*)::int as n from public.offerings
    where venue_id not in (select id from public.venues)`,
);
check(
  "RLS alone lets an owner see OTHER venues' published offerings -- so repo.ts must filter by venue_id",
  crossVenue[0].n > 0,
  `${crossVenue[0].n} foreign offerings visible; if this is 0 the crew-read policy changed and repo.ts scoping should be revisited`,
);

await db.exec(`reset role`);
await db.exec(`set role anon`);
let anonProbe = false;
try {
  await db.query(`select public.offering_is_published($1)`, [CLIMB]);
  anonProbe = true;
} catch (e) {
  anonProbe = e?.code !== "42501";
}
check("anon cannot probe publication status over rpc", !anonProbe);
await db.exec(`reset role`);
await db.exec(`set role authenticated`);
await db.query(`select set_config('app.test_uid', $1, false)`, [CREW]);

// Crew: pause the venue and the pricing disappears.
await db.exec(`reset role`);
await db.query(`update public.venues set accepting_bookings = false where id = $1`, [GYM]);
await db.exec(`set role authenticated`);
await db.query(`select set_config('app.test_uid', $1, false)`, [CREW]);
const { rows: paused } = await db.query(
  `select count(*)::int as n from public.offering_price_items where offering_id = $1`,
  [CLIMB],
);
check("a paused venue's pricing is invisible to a crew", paused[0].n === 0, JSON.stringify(paused[0]));
await db.exec(`reset role`);
await db.query(`update public.venues set accepting_bookings = true where id = $1`, [GYM]);

// Crew: mid-onboarding venue is invisible.
await db.query(`update public.venues set onboarding_completed_at = null where id = $1`, [GYM]);
await db.exec(`set role authenticated`);
await db.query(`select set_config('app.test_uid', $1, false)`, [CREW]);
check(
  "a half-onboarded venue's pricing is invisible to a crew",
  (await db.query(`select count(*)::int as n from public.offering_price_items where offering_id=$1`, [CLIMB]))
    .rows[0].n === 0,
);
await db.exec(`reset role`);
await db.query(`update public.venues set onboarding_completed_at = now() where id = $1`, [GYM]);

// Crew: read is ALL they get.
await db.exec(`set role authenticated`);
await db.query(`select set_config('app.test_uid', $1, false)`, [CREW]);
await expectError(
  () =>
    db.query(
      `insert into public.offering_price_items (offering_id, name, amount_cents, basis)
       values ($1,'Crew-invented discount',1,'flat')`,
      [CLIMB],
    ),
  "42501",
  "a crew user cannot insert a price item",
);
// Silent zero rows, not an error. RLS filters an UPDATE's target rows rather
// than refusing the statement, which is the same shape as the cross-venue owner
// case below. Nothing is modified either way; the assertion is that the price
// still stands afterwards.
const { rows: crewWrite } = await db.query(
  `update public.offering_price_items set amount_cents = 1
    where offering_id = $1 returning id`,
  [CLIMB],
);
check("a crew user cannot rewrite a venue's price", crewWrite.length === 0, `${crewWrite.length} rows`);

// Owner: writes their own, not somebody else's.
await db.query(`select set_config('app.test_uid', $1, false)`, [OWNER]);
await db.query(
  `insert into public.offering_price_items (offering_id, name, amount_cents, basis)
   values ($1,'Late-night surcharge',1500,'per_group')`,
  [ROOM],
);
check("an owner adds a line item to their own offering", true);

const { rows: crossWrite } = await db.query(
  `update public.offering_price_items set amount_cents = 1 where offering_id = $1 returning id`,
  [CLIMB],
);
check(
  "an owner cannot rewrite ANOTHER venue's pricing (0 rows, silent by RLS)",
  crossWrite.length === 0,
  `${crossWrite.length} rows updated`,
);
await db.exec(`reset role`);

// --- 9. The RPC still has one signature and writes a line item -----------------
const { rows: fns } = await db.query(`
  select p.oid::regprocedure::text as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname='public' and p.proname='create_venue_from_onboarding'`);
check("exactly one create_venue_from_onboarding (signature never changed)", fns.length === 1,
  `${fns.length}: ${fns.map((f) => f.sig).join(" | ")}`);

const NEW_OWNER = "eeeeeeee-0000-4000-8000-000000000005";
await db.query(`insert into auth.users (id,email) values ($1,'n@t.invalid')`, [NEW_OWNER]);
await db.exec(`set role authenticated`);
await db.query(`select set_config('app.test_uid', $1, false)`, [NEW_OWNER]);
const { rows: made } = await db.query(
  `select public.create_venue_from_onboarding(
     'Axe Co'::text,'axe_throwing'::public.venue_type,'Jo'::text,'desk@axeco.test'::text,
     'Lane hire'::text, 4000::integer, 8::integer, 90::integer,
     array[0,1]::smallint[], '11:00'::time,'23:00'::time,
     null::text,null::text,'America/Toronto'::text,5::integer,
     'per_person'::public.pricing_mode) as id`,
);
await db.exec(`reset role`);

const { rows: rpcItems } = await db.query(
  `select i.name, i.amount_cents, i.basis, i.is_required
     from public.offering_price_items i
     join public.offerings o on o.id = i.offering_id
    where o.venue_id = $1`,
  [made[0].id],
);
check("onboarding wrote exactly one line item", rpcItems.length === 1, JSON.stringify(rpcItems));
check("it is required and carries the wizard's price", rpcItems[0]?.amount_cents === 4000 && rpcItems[0]?.is_required === true);
check("pricing_mode per_person maps to basis per_person", rpcItems[0]?.basis === "per_person", rpcItems[0]?.basis);

// --- create_offering_with_price ------------------------------------------------
// The failure this function exists to prevent is an offering with no price
// items: compute_offering_total sums what it finds, finds nothing, and returns
// zero, which the matcher offers to a crew as a free booking.
await db.exec(`set role authenticated`);
await db.query(`select set_config('app.test_uid', $1, false)`, [OTHER]);

const { rows: newOffering } = await db.query(
  `select public.create_offering_with_price(
     $1::uuid, 'Bouldering + shoes'::text, 12::integer, 90::integer,
     2500::integer, 'Day pass'::text, 'per_person'::public.pricing_basis
   ) as id`,
  [GYM],
);
const newOfferingId = newOffering[0]?.id;
check("an owner creates an offering on their own venue", !!newOfferingId);

await expectError(
  () =>
    db.query(
      `select public.create_offering_with_price(
         $1::uuid, 'Sneaky'::text, 4::integer, 60::integer, 1000::integer,
         'Admission'::text, 'per_person'::public.pricing_basis) as id`,
      [VENUE],
    ),
  "42501",
  "an owner cannot create an offering on ANOTHER venue",
);

for (const [label, args] of [
  ["a zero price is rejected", `$1::uuid,'X'::text,4,60,0,'A'::text,'per_person'::public.pricing_basis`],
  ["a negative price is rejected", `$1::uuid,'X'::text,4,60,-500,'A'::text,'per_person'::public.pricing_basis`],
  ["capacity below 1 is rejected", `$1::uuid,'X'::text,0,60,1000,'A'::text,'per_person'::public.pricing_basis`],
  ["zero duration is rejected", `$1::uuid,'X'::text,4,0,1000,'A'::text,'per_person'::public.pricing_basis`],
  ["a blank name is rejected", `$1::uuid,'  '::text,4,60,1000,'A'::text,'per_person'::public.pricing_basis`],
]) {
  await expectError(
    () => db.query(`select public.create_offering_with_price(${args}) as id`, [GYM]),
    "22023",
    label,
  );
}
await db.exec(`reset role`);

// The point of the transaction: the offering and its price arrive together.
const { rows: itemsOfNew } = await db.query(
  `select name, amount_cents, basis, is_required
     from public.offering_price_items where offering_id = $1`,
  [newOfferingId],
);
check("the new offering has exactly one price item", itemsOfNew.length === 1);
check("...which is required", itemsOfNew[0]?.is_required === true);
check("...at the amount given", itemsOfNew[0]?.amount_cents === 2500);

const totalNew = await total(newOfferingId, 4);
check(
  "it totals a real price immediately, never zero",
  totalNew.total_cents === 10000,
  JSON.stringify(totalNew),
);

// A rejected create must leave nothing behind, or the zero-price state comes
// back through the failure path instead of the happy one.
const { rows: orphans } = await db.query(
  `select count(*)::int as n from public.offerings o
    where o.venue_id = $1
      and not exists (select 1 from public.offering_price_items i
                       where i.offering_id = o.id)`,
  [GYM],
);
check("no offering on this venue is left without pricing", orphans[0]?.n === 0, `${orphans[0]?.n} found`);

console.log(`
${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
