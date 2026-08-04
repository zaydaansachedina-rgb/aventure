// Per-offering pricing mode (20260804000000_offering_pricing_mode.sql).
//
// Venues do not agree on what a price means. A climbing gym charges per head; an
// escape room charges for the room regardless of whether four or eight people
// show up. The schema previously encoded only the second reading
// (group_price_cents) and the onboarding copy had to spell it out: "What a whole
// group pays for this, not per person." Telling an escape room to divide its room
// price by six is how you get a venue that quietly prices itself wrong.
//
// So price_cents means whatever pricing_mode says it means. The failures that
// matter here are not "does the column exist":
//
//   1. Does an existing row keep its old meaning? (Every seeded and live row was
//      written as a GROUP price. A default of per_person would silently divide
//      every venue's revenue by its party size.)
//   2. Does the RPC actually persist a per_person choice, or drop it?
//   3. Is an invalid mode rejected rather than coerced?
//   4. Is there EXACTLY ONE create_venue_from_onboarding afterwards? This is the
//      trap. The function gained a parameter, and `create or replace function`
//      does not replace a function whose signature changed -- Postgres treats it
//      as a new overload and leaves the old one callable. submitOnboarding.ts
//      would then bind to whichever Postgres resolves first, which is a coin flip
//      between "writes the mode" and "silently ignores it".
//   5. Does price_cents > 0 survive the rename? (Constraints follow a renamed
//      column, but only if you rename rather than drop-and-add.)
//   6. Is group_price_cents actually gone? Guards a half-applied migration.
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

const files = readdirSync(migrationsDir).filter((f) => f.endsWith(".sql")).sort();
for (const f of files) {
  await db.exec(readFileSync(join(migrationsDir, f), "utf8"));
}
console.log(`applied ${files.length} migrations`);

await db.exec(`grant all on all tables in schema public to anon, authenticated;`);
for (const f of files) {
  const sql = readFileSync(join(migrationsDir, f), "utf8");
  if (/revoke\s+(update|select)[\s\S]*on\s+public\.(bookings|venues|stripe_accounts)/i.test(sql)) {
    await db.exec(sql);
  }
}

const OWNER = "aaaaaaaa-0000-4000-8000-000000000001";
const OTHER = "bbbbbbbb-0000-4000-8000-000000000002";
await db.query(`insert into auth.users (id, email) values ($1,$2),($3,$4)`, [
  OWNER, "owner@test.invalid", OTHER, "other@test.invalid",
]);

// --- 6. The old column is gone, the new one is here --------------------------
const { rows: cols } = await db.query(`
  select column_name from information_schema.columns
   where table_schema = 'public' and table_name = 'offerings'
     and column_name in ('group_price_cents', 'price_cents', 'pricing_mode')
   order by column_name
`);
const colNames = cols.map((c) => c.column_name);
check(
  "group_price_cents is gone (migration fully applied, not half)",
  !colNames.includes("group_price_cents"),
  JSON.stringify(colNames),
);
check("price_cents and pricing_mode both exist",
  colNames.includes("price_cents") && colNames.includes("pricing_mode"),
  JSON.stringify(colNames));

// --- 4. THE TRAP: exactly one create_venue_from_onboarding -------------------
// A signature change turns `create or replace` into an overload. Two functions
// means submitOnboarding.ts binds to whichever Postgres picks.
const { rows: fns } = await db.query(`
  select p.oid::regprocedure::text as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'create_venue_from_onboarding'
   order by 1
`);
check(
  "exactly one create_venue_from_onboarding exists (no stale overload)",
  fns.length === 1,
  `found ${fns.length}: ${fns.map((f) => f.sig).join(" | ")}`,
);

// --- 1. An existing row keeps its GROUP meaning ------------------------------
// Written the way a pre-migration row was: no mode supplied.
const VENUE_A = "00000000-0000-4000-8000-00000000aaaa";
await db.query(
  `insert into public.venues (id, owner_user_id, name, venue_type, contact_name, doorbell_phone)
   values ($1, $2, 'Legacy Rooms', 'escape_room', 'Dana Cole', '+14165550148')`,
  [VENUE_A, OWNER],
);
await db.query(
  `insert into public.offerings (venue_id, name, price_cents, capacity, duration_minutes)
   values ($1, 'Pre-migration Room', 9000, 6, 60)`,
  [VENUE_A],
);
const { rows: legacy } = await db.query(
  `select pricing_mode from public.offerings where venue_id = $1`,
  [VENUE_A],
);
check(
  "a row written without a mode defaults to per_group (old rows keep their meaning)",
  legacy[0]?.pricing_mode === "per_group",
  `got ${legacy[0]?.pricing_mode}`,
);

// --- 5. price_cents > 0 still enforced after the rename ----------------------
await expectError(
  () =>
    db.query(
      `insert into public.offerings (venue_id, name, price_cents, capacity, duration_minutes)
       values ($1, 'Free Room', 0, 6, 60)`,
      [VENUE_A],
    ),
  "23514",
  "price_cents > 0 survived the rename",
);

// --- 2. The RPC persists a per_person choice ---------------------------------
const CALL = `
  select public.create_venue_from_onboarding(
    'The Wall'::text,
    'bouldering_gym'::public.venue_type,
    'Sam Reed'::text,
    '+14165550199'::text,
    'Group Climb Session'::text,
    2500::integer,
    10::integer,
    120::integer,
    array[0,2,4]::smallint[],
    '11:00'::time,
    '23:00'::time,
    null::text,
    '55 Mill St, Toronto'::text,
    'America/Toronto'::text,
    8::integer,
    $1::public.pricing_mode
  ) as id`;

await db.exec(`set role authenticated`);
await db.query(`select set_config('app.test_uid', $1, false)`, [OTHER]);
const { rows: created } = await db.query(CALL, ["per_person"]);
await db.exec(`reset role`);

const { rows: offering } = await db.query(
  `select price_cents, pricing_mode from public.offerings where venue_id = $1`,
  [created[0]?.id],
);
check(
  "RPC persists pricing_mode = per_person (not dropped on the floor)",
  offering[0]?.pricing_mode === "per_person",
  `got ${offering[0]?.pricing_mode}`,
);
check("RPC persists price_cents", offering[0]?.price_cents === 2500);

// --- 3. An invalid mode is rejected, not coerced -----------------------------
const THIRD = "cccccccc-0000-4000-8000-000000000003";
await db.query(`insert into auth.users (id, email) values ($1,$2)`, [THIRD, "third@test.invalid"]);
await db.exec(`set role authenticated`);
await db.query(`select set_config('app.test_uid', $1, false)`, [THIRD]);
await expectError(
  () => db.query(CALL, ["per_head"]),
  "22P02",
  "an invalid pricing_mode is rejected by the enum",
);
await db.exec(`reset role`);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
